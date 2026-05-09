"""
Multi-dimensional researcher reputation scoring system.

Formula:
    Final Score = (Base × Difficulty × First-Blood × Streak) × Accuracy × Trust − Penalties

Components stored on the Researcher model:
    reputation_score       — overall floating-point score (shown on leaderboard)
    accuracy_rate          — % of accepted vs total submitted (computed)
    streak_days            — consecutive days with a submission
    total_earnings         — existing field (unchanged)

All mutations happen inside Celery tasks — never block the request thread.
"""

import logging
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

# ── Scoring constants ─────────────────────────────────────────────────────────

SEVERITY_BASE: dict[str, float] = {
    "CRITICAL": 200.0,
    "HIGH":     100.0,
    "MEDIUM":    50.0,
    "LOW":       20.0,
    "NONE":       5.0,
}

DIFFICULTY_MULTIPLIER: dict[str, float] = {
    "CRITICAL": 3.0,
    "HIGH":     2.0,
    "MEDIUM":   1.5,
    "LOW":      1.0,
    "NONE":     1.0,
}

FIRST_BLOOD_BONUS = 1.5          # +50 % for first finder on a program
STREAK_BONUS_PER_WEEK = 0.05     # +5 % per active week (capped at +30 %)
MAX_STREAK_BONUS = 1.30
KYC_VERIFIED_MULTIPLIER = 1.2    # +20 % for KYC-verified researchers

PENALTY_DUPLICATE = -10.0
PENALTY_INVALID   = -20.0
PENALTY_SPAM      = -50.0        # multiple rejected in short window

DECAY_RATE_PER_MONTH = 0.02      # -2 % per month of inactivity

# Anti-abuse: diminishing returns on repeated same-severity bugs per researcher per program
# nth bug of same severity within a program gets: base_points * DR_FACTOR^(n-1), floor at DR_FLOOR
DR_FACTOR = 0.85
DR_FLOOR  = 0.30   # never below 30 % of base

# Minimum severity that earns points (NONE severity = informational, no score)
MIN_SCORING_SEVERITY = {"LOW", "MEDIUM", "HIGH", "CRITICAL"}


# ── Helpers ───────────────────────────────────────────────────────────────────

def _get_researcher(db: Session, researcher_id):
    from app.models.user import Researcher
    from app.utils.uuid_helpers import uuid_to_bin
    if isinstance(researcher_id, str):
        researcher_id = uuid_to_bin(researcher_id)
    return db.query(Researcher).filter(Researcher.researcher_id == researcher_id).first()


def _is_first_blood(db: Session, program_id, severity: str) -> bool:
    """Return True if no other ACCEPTED bug of same or higher severity exists in this program."""
    from app.models.report import Bug, BugStatus, Vulnerability_Report
    from app.models.user import Researcher
    severity_order = ["NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"]
    idx = severity_order.index(severity) if severity in severity_order else 0
    higher = severity_order[idx:]
    count = (
        db.query(Bug)
        .join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id)
        .filter(
            Vulnerability_Report.program_id == program_id,
            Bug.status == BugStatus.CONFIRMED,
            Bug.final_severity.in_(higher),
        )
        .count()
    )
    return count == 0


def _streak_multiplier(streak_weeks: int) -> float:
    bonus = 1.0 + min(streak_weeks * STREAK_BONUS_PER_WEEK, MAX_STREAK_BONUS - 1.0)
    return bonus


def _accuracy_multiplier(accepted: int, total: int) -> float:
    if total == 0:
        return 1.0
    rate = accepted / total
    # Smooth curve: 0 % → 0.5×, 80 % → 1.2×, 100 % → 1.4×
    if rate >= 0.8:
        return 1.2 + (rate - 0.8) * 1.0
    return max(0.5, rate * 1.5)


def _diminishing_returns(db: Session, researcher_id, program_id, severity: str) -> float:
    """
    Return a DR multiplier (0.30–1.0) based on how many same-severity bugs this
    researcher has already had CONFIRMED in this program.
    nth confirmed bug → DR_FACTOR^(n-1), capped at DR_FLOOR.
    """
    from app.models.report import Bug, BugStatus, Vulnerability_Report
    count = (
        db.query(Bug)
        .join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id)
        .filter(
            Vulnerability_Report.researcher_id == researcher_id,
            Vulnerability_Report.program_id == program_id,
            Bug.status == BugStatus.CONFIRMED,
            Bug.final_severity == severity,
        )
        .count()
    )
    return max(DR_FLOOR, DR_FACTOR ** count)


# ── Core scoring functions ────────────────────────────────────────────────────

def calculate_bug_points(
    severity: str,
    is_first_blood: bool,
    accuracy_multiplier: float,
    streak_weeks: int,
    kyc_verified: bool,
    diminishing_factor: float = 1.0,
) -> float:
    """Return the points awarded for a single accepted bug."""
    if severity not in MIN_SCORING_SEVERITY:
        return 0.0  # NONE severity → informational only, no points

    base = SEVERITY_BASE.get(severity, 20.0)
    difficulty = DIFFICULTY_MULTIPLIER.get(severity, 1.0)
    first_blood = FIRST_BLOOD_BONUS if is_first_blood else 1.0
    streak = _streak_multiplier(streak_weeks)
    trust = KYC_VERIFIED_MULTIPLIER if kyc_verified else 1.0

    points = base * difficulty * first_blood * streak * accuracy_multiplier * trust * diminishing_factor
    return round(points, 2)


def award_bug_points(db: Session, bug_id, report_id, program_id) -> float:
    """
    Called when a bug is CONFIRMED/ACCEPTED.
    Computes and adds points to the researcher's reputation_score.
    Returns the points awarded (0 on error).
    """
    from app.models.report import Bug, BugStatus, Vulnerability_Report
    from app.models.user import Researcher
    from app.models.kyc import KYCVerificationReport, KYCStatus
    from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid

    try:
        bug = db.query(Bug).filter(Bug.bug_id == bug_id).first()
        report = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.report_id == report_id
        ).first()
        if not bug or not report:
            return 0.0

        researcher = db.query(Researcher).filter(
            Researcher.researcher_id == report.researcher_id
        ).first()
        if not researcher:
            return 0.0

        # KYC check
        kyc_ok = db.query(KYCVerificationReport).filter(
            KYCVerificationReport.user_id == researcher.user_id,
            KYCVerificationReport.overall_status == KYCStatus.APPROVED,
        ).first() is not None

        # Acceptance stats for this researcher
        from app.models.report import ReportStatus
        total_reports = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.researcher_id == researcher.researcher_id,
            Vulnerability_Report.status.in_([ReportStatus.ACCEPTED, ReportStatus.RESOLVED, ReportStatus.REJECTED]),
        ).count()
        accepted_reports = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.researcher_id == researcher.researcher_id,
            Vulnerability_Report.status.in_([ReportStatus.ACCEPTED, ReportStatus.RESOLVED]),
        ).count()

        acc_mult = _accuracy_multiplier(accepted_reports, total_reports)

        # Streak (weeks with at least one accepted submission)
        streak_weeks = getattr(researcher, "streak_weeks", 0) or 0

        severity = (bug.final_severity or bug.reported_severity or "NONE").upper()
        if severity not in SEVERITY_BASE:
            severity = "NONE"

        # Guard: NONE severity = informational, earns nothing
        if severity not in MIN_SCORING_SEVERITY:
            logger.info("[SCORE] Bug %s severity NONE — no points awarded", bin_to_uuid(bug.bug_id))
            return 0.0

        # First blood check
        first_blood = _is_first_blood(db, report.program_id, severity)

        # Anti-abuse: diminishing returns for repeated same-severity bugs in this program
        dr_factor = _diminishing_returns(db, researcher.researcher_id, report.program_id, severity)

        points = calculate_bug_points(
            severity=severity,
            is_first_blood=first_blood,
            accuracy_multiplier=acc_mult,
            streak_weeks=streak_weeks,
            kyc_verified=kyc_ok,
            diminishing_factor=dr_factor,
        )

        researcher.reputation_score = float(researcher.reputation_score or 0) + points
        db.commit()

        # Append to immutable score ledger for audit + reversibility
        from app.services.score_ledger import append_score_event
        append_score_event(
            researcher_id=str(bin_to_uuid(researcher.researcher_id)),
            points=points,
            reason=f"BUG_ACCEPTED:{severity}",
            bug_id=str(bin_to_uuid(bug_id)) if not isinstance(bug_id, str) else bug_id,
        )

        logger.info(
            "[SCORE] +%.2f pts to researcher %s (severity=%s, first_blood=%s, dr=%.2f)",
            points, bin_to_uuid(researcher.researcher_id), severity, first_blood, dr_factor,
        )
        return points

    except Exception as exc:
        logger.exception("[SCORE] award_bug_points failed: %s", exc)
        return 0.0


def apply_penalty(db: Session, researcher_id, reason: str = "DUPLICATE") -> float:
    """Deduct penalty points for bad submissions."""
    from app.models.user import Researcher
    from app.utils.uuid_helpers import uuid_to_bin

    penalties = {
        "DUPLICATE": PENALTY_DUPLICATE,
        "INVALID":   PENALTY_INVALID,
        "SPAM":      PENALTY_SPAM,
    }
    delta = penalties.get(reason.upper(), PENALTY_INVALID)

    try:
        rid_bin = uuid_to_bin(researcher_id) if isinstance(researcher_id, str) else researcher_id
        researcher = db.query(Researcher).filter(Researcher.researcher_id == rid_bin).first()
        if researcher:
            researcher.reputation_score = max(
                0.0, float(researcher.reputation_score or 0) + delta
            )
            db.commit()
            # Ledger entry for audit trail
            from app.models.user import Researcher as _R
            from app.utils.uuid_helpers import bin_to_uuid
            from app.services.score_ledger import append_score_event
            append_score_event(
                researcher_id=researcher_id if isinstance(researcher_id, str)
                              else str(bin_to_uuid(researcher_id)),
                points=delta,
                reason=f"PENALTY:{reason}",
            )
        return delta
    except Exception as exc:
        logger.exception("[SCORE] apply_penalty failed: %s", exc)
        return 0.0


def apply_decay(db: Session):
    """
    Monthly decay: reduce reputation of researchers inactive > 30 days by DECAY_RATE_PER_MONTH.
    Called via a scheduled Celery beat task.
    """
    from app.models.user import Researcher
    from app.models.report import Vulnerability_Report

    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    researchers = db.query(Researcher).all()
    updated = 0
    for r in researchers:
        last_report = (
            db.query(Vulnerability_Report)
            .filter(Vulnerability_Report.researcher_id == r.researcher_id)
            .order_by(Vulnerability_Report.submitted_at.desc())
            .first()
        )
        is_inactive = (
            not last_report
            or (last_report.submitted_at and last_report.submitted_at < cutoff)
        )
        if is_inactive and (r.reputation_score or 0) > 0:
            r.reputation_score = max(0.0, float(r.reputation_score) * (1 - DECAY_RATE_PER_MONTH))
            updated += 1
    db.commit()
    logger.info("[SCORE] Decay applied to %d inactive researchers", updated)
    return updated


def _badge_tier(score: float) -> str:
    if score >= 75:
        return "Platinum"
    if score >= 50:
        return "Gold"
    if score >= 25:
        return "Silver"
    return "Bronze"


def _earnings_range(total_earnings) -> str:
    try:
        amount = float(total_earnings or 0)
    except (TypeError, ValueError):
        amount = 0.0
    if amount < 25000:
        return "0-25k EGP"
    if amount < 100000:
        return "25k-100k EGP"
    if amount < 500000:
        return "100k-500k EGP"
    return "500k+ EGP"


def get_leaderboard(db: Session, limit: int = 50, offset: int = 0, period: str = "all_time") -> dict:
    """
    Return paginated leaderboard ordered by reputation_score descending.
    Absolute rank is based on position across all researchers (not just this page).

    period: "monthly" (last 30 days), "quarterly" (last 90 days), "all_time" (no filter)
    """
    from app.models.user import Researcher, User
    from app.models.report import Vulnerability_Report, ReportStatus
    from app.utils.uuid_helpers import bin_to_uuid
    from sqlalchemy import func

    # Determine period cutoff
    now = datetime.now(timezone.utc)
    if period == "monthly":
        cutoff = now - timedelta(days=30)
    elif period == "quarterly":
        cutoff = now - timedelta(days=90)
    else:
        cutoff = None

    base_query = (
        db.query(Researcher, User)
        .join(User, Researcher.user_id == User.user_id)
        .filter(User.is_active == True, User.deleted_at == None)
    )

    if cutoff is not None:
        # Only include researchers who submitted at least one report in the period
        active_researcher_ids = (
            db.query(Vulnerability_Report.researcher_id)
            .filter(Vulnerability_Report.submitted_at >= cutoff)
            .distinct()
            .subquery()
        )
        base_query = base_query.filter(
            Researcher.researcher_id.in_(active_researcher_ids)
        )

    total = base_query.count()
    rows = (
        base_query
        .order_by(Researcher.reputation_score.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    result = []
    for idx, (r, u) in enumerate(rows):
        # Count accepted reports for this researcher
        accepted_reports = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.researcher_id == r.researcher_id,
            Vulnerability_Report.status.in_([ReportStatus.ACCEPTED, ReportStatus.RESOLVED]),
        )
        if cutoff is not None:
            accepted_reports = accepted_reports.filter(
                Vulnerability_Report.submitted_at >= cutoff
            )
        reports_accepted = accepted_reports.count()

        score = round(float(r.reputation_score or 0), 2)
        result.append({
            "rank":              offset + idx + 1,   # absolute rank across all pages
            "researcher_id":     str(bin_to_uuid(r.researcher_id)),
            "username":          u.username,
            "full_name":         u.full_name,
            "reputation_score":  score,
            "badge_tier":        _badge_tier(score),
            "country":           r.country,
            "profile_pic_url":   r.profile_pic_url,
            "total_earnings":    str(r.total_earnings or 0),
            "earnings_range":    _earnings_range(r.total_earnings),
            "streak_weeks":      getattr(r, "streak_weeks", 0) or 0,
            "reports_accepted":  reports_accepted,
        })
    return {"leaderboard": result, "total": total, "offset": offset, "limit": limit, "period": period}
