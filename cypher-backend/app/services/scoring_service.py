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


# ── Core scoring functions ────────────────────────────────────────────────────

def calculate_bug_points(
    severity: str,
    is_first_blood: bool,
    accuracy_multiplier: float,
    streak_weeks: int,
    kyc_verified: bool,
) -> float:
    """Return the points awarded for a single accepted bug."""
    base = SEVERITY_BASE.get(severity, 20.0)
    difficulty = DIFFICULTY_MULTIPLIER.get(severity, 1.0)
    first_blood = FIRST_BLOOD_BONUS if is_first_blood else 1.0
    streak = _streak_multiplier(streak_weeks)
    trust = KYC_VERIFIED_MULTIPLIER if kyc_verified else 1.0

    points = base * difficulty * first_blood * streak * accuracy_multiplier * trust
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
            Vulnerability_Report.status.in_([ReportStatus.ACCEPTED, ReportStatus.REJECTED]),
        ).count()
        accepted_reports = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.researcher_id == researcher.researcher_id,
            Vulnerability_Report.status == ReportStatus.ACCEPTED,
        ).count()

        acc_mult = _accuracy_multiplier(accepted_reports, total_reports)

        # Streak (weeks with at least one accepted submission)
        streak_weeks = getattr(researcher, "streak_weeks", 0) or 0

        # First blood check
        first_blood = _is_first_blood(db, report.program_id, bug.final_severity or "NONE")

        severity = (bug.final_severity or bug.reported_severity or "NONE").upper()
        if severity not in SEVERITY_BASE:
            severity = "NONE"

        points = calculate_bug_points(
            severity=severity,
            is_first_blood=first_blood,
            accuracy_multiplier=acc_mult,
            streak_weeks=streak_weeks,
            kyc_verified=kyc_ok,
        )

        researcher.reputation_score = float(researcher.reputation_score or 0) + points
        db.commit()
        logger.info(
            "[SCORE] +%.2f pts to researcher %s (severity=%s, first_blood=%s)",
            points, bin_to_uuid(researcher.researcher_id), severity, first_blood,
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
        researcher = db.query(Researcher).filter(
            Researcher.researcher_id == uuid_to_bin(researcher_id)
            if isinstance(researcher_id, str) else researcher_id
        ).first()
        if researcher:
            researcher.reputation_score = max(
                0.0, float(researcher.reputation_score or 0) + delta
            )
            db.commit()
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


def get_leaderboard(db: Session, limit: int = 50) -> list[dict]:
    """Return top researchers ordered by reputation_score descending."""
    from app.models.user import Researcher, User
    from app.utils.uuid_helpers import bin_to_uuid

    rows = (
        db.query(Researcher, User)
        .join(User, Researcher.user_id == User.user_id)
        .filter(User.is_active == True, User.deleted_at == None)
        .order_by(Researcher.reputation_score.desc())
        .limit(limit)
        .all()
    )
    result = []
    for rank, (r, u) in enumerate(rows, start=1):
        result.append({
            "rank":              rank,
            "researcher_id":     str(bin_to_uuid(r.researcher_id)),
            "username":          u.username,
            "full_name":         u.full_name,
            "reputation_score":  round(float(r.reputation_score or 0), 2),
            "country":           r.country,
            "profile_pic_url":   r.profile_pic_url,
            "total_earnings":    str(r.total_earnings or 0),
            "streak_weeks":      getattr(r, "streak_weeks", 0) or 0,
        })
    return result
