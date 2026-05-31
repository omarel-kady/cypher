from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import get_current_user
from app.models.program import Program, Program_Reward_Config
from app.models.user import User, UserType, Staff, TriageRole
from app.models.report import Vulnerability_Report, Bug, ReportStatus, BugStatus, Severity
from app.models.triage import Triage, Similar_Bug, TriageDecision, TriageReviewStatus, CypherAIVerification, AIVerificationStatus
from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.utils.search import fuzzy_filter_items
from app.models.user import Researcher as ResearcherModel
from app.models.org import Organization_Member
from app.services import triage_service, ai_vpn_tester
from app.services.bounty_payout import prepare_report_bounty_invoice
import logging

_log = logging.getLogger(__name__)

router = APIRouter(prefix="/triage", tags=["Triage"])


# ── Request schemas ──────────────────────────────────────────────────────────

class TriageReviewRequest(BaseModel):
    action: TriageDecision
    comment: Optional[str] = None
    triage_team_id: Optional[str] = None


class SetSeverityRequest(BaseModel):
    final_severity: Severity
    final_cvss_score: float
    bug_id: str


class BugReviewRequest(BaseModel):
    action: TriageDecision
    final_severity: Optional[Severity] = None
    final_cvss_score: Optional[float] = None
    final_bounty_amount: Optional[float] = None
    comment: Optional[str] = None


class AssignReportRequest(BaseModel):
    staff_id: str


class DeployAiVerifyRequest(BaseModel):
    bug_id: str


class SendMessageRequest(BaseModel):
    content: str


from app.models.user import TriagePermission

# ── Guards ───────────────────────────────────────────────────────────────────

def _require_triage_or_admin(user: User):
    if user.user_type not in [UserType.STAFF, UserType.ADMIN]:
        raise HTTPException(403, "Triage staff or admin only")


def _require_admin(user: User):
    if user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Admin only")


def _require_write_permission(user: User, db: Session):
    if user.user_type == UserType.ADMIN:
        return
    if user.user_type != UserType.STAFF:
        raise HTTPException(403, "Triage staff or admin only")
    staff = db.query(Staff).filter(Staff.user_id == user.user_id).first()
    if not staff:
        raise HTTPException(403, "Staff profile not found")
    if staff.role == TriageRole.LEADER:
        return
    if staff.permission_level not in [TriagePermission.WRITE, TriagePermission.FULL_CONTROL]:
        raise HTTPException(403, "Action requires WRITE permission")


def _require_leader_or_admin(user: User, db: Session):
    if user.user_type == UserType.ADMIN:
        return
    if user.user_type != UserType.STAFF:
        raise HTTPException(403, "Triage staff or admin only")
    staff = db.query(Staff).filter(Staff.user_id == user.user_id).first()
    if not staff or staff.role != TriageRole.LEADER:
        raise HTTPException(403, "Leader or Admin only")


# ── Helpers ──────────────────────────────────────────────────────────────────

def _notify_report_status(db: Session, report: "Vulnerability_Report", new_status: str):
    try:
        from app.tasks.email_tasks import send_report_status_notification

        researcher = db.query(ResearcherModel).filter(
            ResearcherModel.researcher_id == report.researcher_id
        ).first()
        if researcher:
            researcher_user = db.query(User).filter(User.user_id == researcher.user_id).first()
            if researcher_user:
                send_report_status_notification.delay(
                    email=researcher_user.email,
                    report_title=report.title,
                    new_status=new_status,
                    report_id=bin_to_uuid(report.report_id),
                )

        from app.models.program import Program
        program = db.query(Program).filter(Program.program_id == report.program_id).first()
        if program:
            owner_member = db.query(Organization_Member).filter(
                Organization_Member.organization_id == program.organization_id,
                Organization_Member.is_owner == True,
                Organization_Member.is_active == True,
            ).first()
            if owner_member:
                org_owner = db.query(User).filter(User.user_id == owner_member.user_id).first()
                if org_owner:
                    send_report_status_notification.delay(
                        email=org_owner.email,
                        report_title=report.title,
                        new_status=new_status,
                        report_id=bin_to_uuid(report.report_id),
                    )
    except Exception as e:
        _log.warning("Failed to dispatch report status notifications: %s", e)


def _reward_bounds_for_severity(config: Program_Reward_Config | None, severity: Severity | None) -> tuple[float, float]:
    if severity == Severity.NONE:
        return 0.0, 0.0
    if not config or severity is None:
        return 0.0, float("inf")
    mapping = {
        Severity.LOW: (config.low_bounty_min, config.low_bounty_max),
        Severity.MEDIUM: (config.medium_bounty_min, config.medium_bounty_max),
        Severity.HIGH: (config.high_bounty_min, config.high_bounty_max),
        Severity.CRITICAL: (config.critical_bounty_min, config.critical_bounty_max),
    }
    low, high = mapping.get(severity, (0, 0))
    return float(low or 0), float(high or 0)


def _staff_display(db: Session, staff_id) -> dict | None:
    if not staff_id:
        return None
    staff = db.query(Staff).filter(Staff.staff_id == staff_id).first()
    if not staff:
        return None
    user = db.query(User).filter(User.user_id == staff.user_id).first()
    return {
        "staff_id": bin_to_uuid(staff.staff_id),
        "full_name": user.full_name if user else "Unknown",
        "username": user.username if user else "",
    }


def _bug_review_status_counts(bugs: list[Bug]) -> dict:
    completed_statuses = {BugStatus.CONFIRMED, BugStatus.WONT_FIX, BugStatus.DUPLICATE, BugStatus.FIXED}
    reviewed = sum(1 for bug in bugs if bug.status in completed_statuses)
    return {
        "reviewed": reviewed,
        "total": len(bugs),
        "remaining": max(len(bugs) - reviewed, 0),
        "complete": bool(bugs) and reviewed == len(bugs),
    }


def _bug_status_for_decision(action: TriageDecision) -> BugStatus:
    if action == TriageDecision.ACCEPTED:
        return BugStatus.CONFIRMED
    if action == TriageDecision.DUPLICATE:
        return BugStatus.DUPLICATE
    return BugStatus.WONT_FIX


# ── Queue ────────────────────────────────────────────────────────────────────

@router.get("/queue")
def get_triage_queue(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    my_queue: bool = Query(False, description="Show only reports assigned to me"),
    team_queue: bool = Query(False, description="Show reports assigned to my team"),
    team_id: Optional[str] = Query(None, description="Filter by specific team (Admin/Leader only)"),
    status_filter: Optional[str] = Query(None),
    search: Optional[str] = Query(None, description="Search by report name, researcher name or email"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_triage_or_admin(current_user)

    query = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.status.in_([ReportStatus.SUBMITTED, ReportStatus.IN_REVIEW, ReportStatus.NEEDS_INFO])
    )

    if my_queue and current_user.user_type == UserType.STAFF:
        staff = db.query(Staff).filter(Staff.user_id == current_user.user_id).first()
        if staff:
            query = query.filter(Vulnerability_Report.assigned_staff_id == staff.staff_id)

    # Team Queue Logic
    if (team_queue or team_id) and current_user.user_type in [UserType.STAFF, UserType.ADMIN]:
        target_team_bin = None
        if team_id:
            target_team_bin = uuid_to_bin(team_id)
        elif team_queue:
            staff = db.query(Staff).filter(Staff.user_id == current_user.user_id).first()
            if staff and staff.team_id:
                target_team_bin = staff.team_id
            else:
                # If they have no team, cleanly return an empty list
                query = query.filter(Vulnerability_Report.report_id == None)
        
        if target_team_bin:
            query = query.join(Staff, Vulnerability_Report.assigned_staff_id == Staff.staff_id)
            query = query.filter(Staff.team_id == target_team_bin)

    if status_filter and status_filter != "ALL":
        try:
            query = query.filter(Vulnerability_Report.status == ReportStatus(status_filter))
        except ValueError:
            pass

    if search:
        query = query.join(ResearcherModel, Vulnerability_Report.researcher_id == ResearcherModel.researcher_id)
        query = query.join(User, ResearcherModel.user_id == User.user_id)
        
        # Token-split generous candidate SQL matching
        words = [w.strip() for w in search.split() if w.strip()]
        if words:
            conditions = []
            for word in words:
                conditions.append(Vulnerability_Report.title.ilike(f"%{word}%"))
                conditions.append(User.full_name.ilike(f"%{word}%"))
                conditions.append(User.email.ilike(f"%{word}%"))
                conditions.append(User.username.ilike(f"%{word}%"))
            query = query.filter(or_(*conditions))

    ordered_query = query.order_by(Vulnerability_Report.submitted_at.asc())
    if search:
        all_reports = ordered_query.all()
        # Single-query pre-fetching to completely resolve N+1 overhead
        res_ids = {r.researcher_id for r in all_reports}
        res_details = {}
        if res_ids:
            res_data = db.query(
                ResearcherModel.researcher_id,
                User.full_name,
                User.email,
                User.username
            ).join(User, ResearcherModel.user_id == User.user_id)\
             .filter(ResearcherModel.researcher_id.in_(res_ids))\
             .all()
            res_details = {
                r_id: (f_name or "", email or "", u_name or "")
                for r_id, f_name, email, u_name in res_data
            }
        
        # O(1) in-memory lookup inside fuzzy_filter_items
        matched_reports = fuzzy_filter_items(
            all_reports,
            search,
            lambda report: [
                report.title or "",
                report.status.value if report.status else "",
                res_details.get(report.researcher_id, ("", "", ""))[0],
                res_details.get(report.researcher_id, ("", "", ""))[1],
                res_details.get(report.researcher_id, ("", "", ""))[2],
            ],
        )
        total = len(matched_reports)
        reports = matched_reports[(page - 1) * page_size: page * page_size]
    else:
        total = ordered_query.count()
        reports = ordered_query.offset((page - 1) * page_size).limit(page_size).all()

    # ── Optimized Pre-fetching to eliminate N+1 query overhead ──────────────────
    researcher_ids = {r.researcher_id for r in reports}
    researcher_map = {}
    if researcher_ids:
        researchers = db.query(ResearcherModel.researcher_id, User.full_name)\
            .join(User, ResearcherModel.user_id == User.user_id)\
            .filter(ResearcherModel.researcher_id.in_(researcher_ids))\
            .all()
        researcher_map = {res_id: full_name for res_id, full_name in researchers}

    staff_ids = {r.assigned_staff_id for r in reports if r.assigned_staff_id}
    staff_map = {}
    if staff_ids:
        staff_members = db.query(Staff.staff_id, User.full_name, User.username)\
            .join(User, Staff.user_id == User.user_id)\
            .filter(Staff.staff_id.in_(staff_ids))\
            .all()
        staff_map = {
            s_id: {
                "staff_id": bin_to_uuid(s_id),
                "full_name": full_name or "Unknown",
                "username": username or "",
            }
            for s_id, full_name, username in staff_members
        }

    report_ids = {r.report_id for r in reports}
    bugs_by_report = {}
    ai_flags_by_bug = {}

    if report_ids:
        all_bugs = db.query(Bug).filter(Bug.report_id.in_(report_ids)).all()
        for bug in all_bugs:
            if bug.report_id not in bugs_by_report:
                bugs_by_report[bug.report_id] = []
            bugs_by_report[bug.report_id].append(bug)

        bug_ids = {b.bug_id for b in all_bugs}
        if bug_ids:
            all_triages = db.query(Triage.bug_id, Triage.ai_similarity)\
                .filter(Triage.bug_id.in_(bug_ids))\
                .all()
            for b_id, sim in all_triages:
                if sim and sim > 0.8:
                    ai_flags_by_bug[b_id] = sim

    result = []
    for r in reports:
        bugs = bugs_by_report.get(r.report_id, [])
        review_progress = _bug_review_status_counts(bugs)
        ai_flags = []
        for bug in bugs:
            if bug.bug_id in ai_flags_by_bug:
                ai_flags.append({
                    "bug_id": bin_to_uuid(bug.bug_id),
                    "ai_similarity": ai_flags_by_bug[bug.bug_id]
                })

        claimed_severity = bugs[0].reported_severity.value if bugs and bugs[0].reported_severity else None
        result.append({
            "report_id": bin_to_uuid(r.report_id),
            "title": r.title,
            "status": r.status,
            "submitted_at": r.submitted_at,
            "created_at": r.submitted_at,
            "total_bugs": r.total_bugs_submitted or len(bugs),
            "reviewed_bugs": review_progress["reviewed"],
            "remaining_bugs": review_progress["remaining"],
            "review_complete": review_progress["complete"],
            "claimed_severity": claimed_severity,
            "ai_flags": ai_flags,
            "quality_score_overall": getattr(r, "quality_score_overall", None),
            "assigned_to": staff_map.get(r.assigned_staff_id, None),
            "submitted_by": researcher_map.get(r.researcher_id, "Unknown"),
        })

    return {"items": result, "total": total, "page": page, "page_size": page_size,
            "pages": (total + page_size - 1) // page_size}


@router.get("/finished-reports")
def get_finished_reports(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search by report name, researcher name or email"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_triage_or_admin(current_user)

    query = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.status.in_([ReportStatus.ACCEPTED, ReportStatus.REJECTED, ReportStatus.RESOLVED])
    )

    if current_user.user_type == UserType.STAFF:
        staff = db.query(Staff).filter(Staff.user_id == current_user.user_id).first()
        if not staff:
            return {"items": [], "total": 0, "page": page, "page_size": page_size, "pages": 0}
        
        if staff.role == TriageRole.LEADER:
            if staff.team_id:
                # Query all staff_ids in the leader's team
                team_staff_ids = db.query(Staff.staff_id).filter(Staff.team_id == staff.team_id).all()
                team_staff_ids = [s[0] for s in team_staff_ids]
                query = query.filter(Vulnerability_Report.assigned_staff_id.in_(team_staff_ids))
            else:
                # No team, see only themselves
                query = query.filter(Vulnerability_Report.assigned_staff_id == staff.staff_id)
        else:
            # Member: only see themselves
            query = query.filter(Vulnerability_Report.assigned_staff_id == staff.staff_id)

    if search:
        query = query.join(ResearcherModel, Vulnerability_Report.researcher_id == ResearcherModel.researcher_id)
        query = query.join(User, ResearcherModel.user_id == User.user_id)
        
        words = [w.strip() for w in search.split() if w.strip()]
        if words:
            conditions = []
            for word in words:
                conditions.append(Vulnerability_Report.title.ilike(f"%{word}%"))
                conditions.append(User.full_name.ilike(f"%{word}%"))
                conditions.append(User.email.ilike(f"%{word}%"))
                conditions.append(User.username.ilike(f"%{word}%"))
            query = query.filter(or_(*conditions))

    ordered_query = query.order_by(Vulnerability_Report.submitted_at.desc())
    
    if search:
        all_reports = ordered_query.all()
        res_ids = {r.researcher_id for r in all_reports}
        res_details = {}
        if res_ids:
            res_data = db.query(
                ResearcherModel.researcher_id,
                User.full_name,
                User.email,
                User.username
            ).join(User, ResearcherModel.user_id == User.user_id)\
             .filter(ResearcherModel.researcher_id.in_(res_ids))\
             .all()
            res_details = {
                r_id: (f_name or "", email or "", u_name or "")
                for r_id, f_name, email, u_name in res_data
            }
        
        matched_reports = fuzzy_filter_items(
            all_reports,
            search,
            lambda report: [
                report.title or "",
                report.status.value if report.status else "",
                res_details.get(report.researcher_id, ("", "", ""))[0],
                res_details.get(report.researcher_id, ("", "", ""))[1],
                res_details.get(report.researcher_id, ("", "", ""))[2],
            ],
        )
        total = len(matched_reports)
        reports = matched_reports[(page - 1) * page_size: page * page_size]
    else:
        total = ordered_query.count()
        reports = ordered_query.offset((page - 1) * page_size).limit(page_size).all()

    # Pre-fetching to eliminate N+1 query overhead
    researcher_ids = {r.researcher_id for r in reports}
    researcher_map = {}
    if researcher_ids:
        researchers = db.query(ResearcherModel.researcher_id, User.full_name)\
            .join(User, ResearcherModel.user_id == User.user_id)\
            .filter(ResearcherModel.researcher_id.in_(researcher_ids))\
            .all()
        researcher_map = {res_id: full_name for res_id, full_name in researchers}

    staff_ids = {r.assigned_staff_id for r in reports if r.assigned_staff_id}
    staff_map = {}
    if staff_ids:
        staff_members = db.query(Staff.staff_id, User.full_name, User.username)\
            .join(User, Staff.user_id == User.user_id)\
            .filter(Staff.staff_id.in_(staff_ids))\
            .all()
        staff_map = {
            s_id: {
                "staff_id": bin_to_uuid(s_id),
                "full_name": full_name or "Unknown",
                "username": username or "",
            }
            for s_id, full_name, username in staff_members
        }

    report_ids = {r.report_id for r in reports}
    bugs_by_report = {}
    if report_ids:
        all_bugs = db.query(Bug).filter(Bug.report_id.in_(report_ids)).all()
        for bug in all_bugs:
            if bug.report_id not in bugs_by_report:
                bugs_by_report[bug.report_id] = []
            bugs_by_report[bug.report_id].append(bug)

    result = []
    for r in reports:
        bugs = bugs_by_report.get(r.report_id, [])
        review_progress = _bug_review_status_counts(bugs)
        claimed_severity = bugs[0].reported_severity.value if bugs and bugs[0].reported_severity else None
        result.append({
            "report_id": bin_to_uuid(r.report_id),
            "title": r.title,
            "status": r.status,
            "submitted_at": r.submitted_at,
            "created_at": r.submitted_at,
            "total_bugs": r.total_bugs_submitted or len(bugs),
            "reviewed_bugs": review_progress["reviewed"],
            "remaining_bugs": review_progress["remaining"],
            "review_complete": review_progress["complete"],
            "claimed_severity": claimed_severity,
            "quality_score_overall": getattr(r, "quality_score_overall", None),
            "assigned_to": staff_map.get(r.assigned_staff_id, None),
            "submitted_by": researcher_map.get(r.researcher_id, "Unknown"),
        })

    return {"items": result, "total": total, "page": page, "page_size": page_size,
            "pages": (total + page_size - 1) // page_size}


# ── Review ───────────────────────────────────────────────────────────────────

@router.post("/{report_id}/bugs/{bug_id}/review")
def review_bug(
    report_id: str,
    bug_id: str,
    body: BugReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_write_permission(current_user, db)

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    if report.status in [ReportStatus.ACCEPTED, ReportStatus.REJECTED, ReportStatus.RESOLVED]:
        raise HTTPException(409, f"Report is already finalized: {report.status.value}")

    bug = db.query(Bug).filter(
        Bug.bug_id == uuid_to_bin(bug_id),
        Bug.report_id == report.report_id,
    ).first()
    if not bug:
        raise HTTPException(404, "Bug not found for this report")

    if body.final_cvss_score is not None and (body.final_cvss_score < 0.0 or body.final_cvss_score > 10.0):
        raise HTTPException(400, "CVSS score must be between 0.0 and 10.0")

    if body.action == TriageDecision.ACCEPTED:
        if body.final_severity is None:
            raise HTTPException(400, "final_severity is required for accepted bugs")
        if body.final_bounty_amount is None:
            raise HTTPException(400, "final_bounty_amount is required for accepted bugs")
        program = db.query(Program).filter(Program.program_id == report.program_id).first()
        reward_config = (
            db.query(Program_Reward_Config)
            .filter(Program_Reward_Config.program_id == program.program_id)
            .first()
            if program
            else None
        )
        low, high = _reward_bounds_for_severity(reward_config, body.final_severity)
        if body.final_severity == Severity.NONE and float(body.final_bounty_amount) != 0.0:
            raise HTTPException(400, "NONE severity bugs must have a zero bounty")
        if body.final_severity != Severity.NONE and not (low <= float(body.final_bounty_amount) <= high):
            raise HTTPException(400, f"Bounty amount must be between {low:.2f} and {high:.2f} for {body.final_severity.value}")

    if body.action == TriageDecision.NEEDS_INFO:
        bug.status = BugStatus.IN_REVIEW
        report.status = ReportStatus.NEEDS_INFO
    else:
        bug.status = _bug_status_for_decision(body.action)
        if report.status == ReportStatus.SUBMITTED:
            report.status = ReportStatus.IN_REVIEW

    if body.final_severity is not None:
        bug.final_severity = body.final_severity
    if body.final_cvss_score is not None:
        bug.final_cvss_score = str(body.final_cvss_score)
    if body.final_bounty_amount is not None:
        bug.final_bounty_amount = body.final_bounty_amount
    if body.action != TriageDecision.NEEDS_INFO:
        bug.finalized_at = datetime.now(timezone.utc)

    triage = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
    if not triage:
        triage = Triage(bug_id=bug.bug_id)
        db.add(triage)
    triage.triage_decision = body.action
    triage.triage_comment = body.comment
    triage.review_status = TriageReviewStatus.PENDING if body.action == TriageDecision.NEEDS_INFO else TriageReviewStatus.COMPLETED
    triage.reviewed_at = datetime.now(timezone.utc)
    report.updated_at = datetime.now(timezone.utc)

    db.commit()

    write_audit(
        db,
        action=f"BUG_TRIAGE_{body.action.value}",
        user_id=bin_to_uuid(current_user.user_id),
        target_entity="bug",
        target_entity_id=bug_id,
        new_payload={
            "report_id": report_id,
            "action": body.action,
            "final_severity": body.final_severity,
            "final_cvss_score": body.final_cvss_score,
            "final_bounty_amount": body.final_bounty_amount,
            "comment": body.comment,
        },
    )
    db.commit()

    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
    return {
        "message": f"Bug {body.action.value.lower()}",
        "bug_id": bug_id,
        "bug_status": bug.status.value,
        "report_status": report.status.value,
        "review_progress": _bug_review_status_counts(bugs),
    }


@router.post("/{report_id}/review")
def review_report(
    report_id: str,
    body: TriageReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_leader_or_admin(current_user, db)

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    terminal_statuses = [ReportStatus.ACCEPTED, ReportStatus.REJECTED, ReportStatus.RESOLVED]
    if report.status in terminal_statuses:
        raise HTTPException(409, f"Report is already in terminal status: {report.status.value}")

    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
    progress = _bug_review_status_counts(bugs)

    if body.action != TriageDecision.NEEDS_INFO and not progress["complete"]:
        raise HTTPException(
            409,
            f"Review every bug before finalizing this report ({progress['reviewed']}/{progress['total']} complete)",
        )

    confirmed_count = sum(1 for bug in bugs if bug.status == BugStatus.CONFIRMED)
    duplicate_count = sum(1 for bug in bugs if bug.status == BugStatus.DUPLICATE)

    if body.action == TriageDecision.ACCEPTED:
        if confirmed_count == 0:
            raise HTTPException(409, "Cannot accept a report with no confirmed bugs")
        report.status = ReportStatus.ACCEPTED
    elif body.action == TriageDecision.REJECTED:
        if confirmed_count > 0:
            raise HTTPException(409, "Cannot reject a report that has confirmed bugs")
        report.status = ReportStatus.REJECTED
    elif body.action == TriageDecision.NEEDS_INFO:
        report.status = ReportStatus.NEEDS_INFO
    elif body.action == TriageDecision.DUPLICATE:
        if duplicate_count != len(bugs):
            raise HTTPException(409, "Mark each bug as duplicate before finalizing the report as duplicate")
        report.status = ReportStatus.REJECTED

    report.updated_at = datetime.now(timezone.utc)

    payout_result = None
    if body.action == TriageDecision.ACCEPTED:
        payout_result = prepare_report_bounty_invoice(db, report)

    # Release load when report reaches terminal status
    if report.status in [ReportStatus.REJECTED, ReportStatus.RESOLVED]:
        triage_service.release_report_load(db, report)

    for bug in bugs:
        t = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
        if t:
            t.review_status = TriageReviewStatus.COMPLETED
            t.reviewed_at = datetime.now(timezone.utc)

    db.commit()

    _notify_report_status(db, report, report.status.value)

    write_audit(db, action=f"TRIAGE_{body.action.value}", user_id=bin_to_uuid(current_user.user_id),
                target_entity="vulnerability_report", target_entity_id=report_id,
                new_payload={
                    "action": body.action,
                    "comment": body.comment,
                    "automatic_payout": {
                        "total_researcher_payout": str(payout_result.total_researcher_payout),
                        "created_payout_count": payout_result.created_payout_count,
                        "invoice_id": bin_to_uuid(payout_result.invoice.invoice_id) if payout_result.invoice else None,
                    } if payout_result else None,
                })
    db.commit()

    # Enqueue scoring task asynchronously
    from app.config import settings as _cfg
    if body.action == TriageDecision.ACCEPTED:
        from app.tasks.ai_tasks import award_bug_points_task
        accepted_bugs = db.query(Bug).filter(
            Bug.report_id == report.report_id, Bug.status == BugStatus.CONFIRMED
        ).all()
        for bug in accepted_bugs:
            award_bug_points_task.delay(
                str(bin_to_uuid(bug.bug_id)),
                str(bin_to_uuid(report.report_id)),
                str(bin_to_uuid(report.program_id)),
                _cfg.DATABASE_URL,
            )
    elif body.action in (TriageDecision.REJECTED, TriageDecision.DUPLICATE):
        from app.tasks.ai_tasks import apply_penalty_task
        from app.models.user import Researcher as _Researcher
        researcher = db.query(_Researcher).filter(
            _Researcher.researcher_id == report.researcher_id
        ).first()
        if researcher:
            reason = "DUPLICATE" if body.action == TriageDecision.DUPLICATE else "INVALID"
            event_id = f"penalty:{report_id}:{reason}"
            apply_penalty_task.delay(
                str(bin_to_uuid(researcher.researcher_id)),
                reason,
                event_id,
                _cfg.DATABASE_URL,
            )

    response = {"message": f"Report {body.action.value.lower()}", "report_status": report.status.value}
    if payout_result:
        response["invoice_preview"] = {
            "total_researcher_payout": str(payout_result.total_researcher_payout),
            "created_payout_count": payout_result.created_payout_count,
            "invoice_id": bin_to_uuid(payout_result.invoice.invoice_id) if payout_result.invoice else None,
        }
    return response


# ── Severity ─────────────────────────────────────────────────────────────────

@router.post("/{report_id}/set-severity")
def set_severity(
    report_id: str,
    body: SetSeverityRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_write_permission(current_user, db)

    if body.final_cvss_score < 0.0 or body.final_cvss_score > 10.0:
        raise HTTPException(400, "CVSS score must be between 0.0 and 10.0")

    bug = db.query(Bug).filter(Bug.bug_id == uuid_to_bin(body.bug_id)).first()
    if not bug:
        raise HTTPException(404, "Bug not found")

    bug.final_severity = body.final_severity
    bug.final_cvss_score = str(body.final_cvss_score)
    bug.finalized_at = datetime.now(timezone.utc)
    db.commit()

    if bug.final_severity and not getattr(bug, 'contributed_to_training', False):
        try:
            from app.tasks.finance_tasks import append_to_ml_training
            from app.config import settings
            append_to_ml_training.apply_async(
                args=[bin_to_uuid(bug.bug_id), settings.DATABASE_URL],
                queue="ml_ops",
            )
        except Exception as e:
            _log.warning(f"[B4] Failed to queue ML training for bug {bin_to_uuid(bug.bug_id)}: {e}")

    return {"message": "Severity and CVSS score set"}


# ── Similar bugs ──────────────────────────────────────────────────────────────

@router.get("/{report_id}/similar")
def get_similar_bugs(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_triage_or_admin(current_user)

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
    result = []
    for bug in bugs:
        t = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
        if t:
            similar = db.query(Similar_Bug).filter(Similar_Bug.triage_id == t.triage_id).all()
            similar_list = []
            for s in similar:
                sim_bug = db.query(Bug).filter(Bug.bug_id == s.similar_bug_id).first()
                similar_list.append({
                    "similar_bug_id": bin_to_uuid(s.similar_bug_id),
                    "score": s.similarity_score,
                    "bug_title": sim_bug.bug_title if sim_bug else "Unknown Bug",
                    "report_id": bin_to_uuid(sim_bug.report_id) if sim_bug and sim_bug.report_id else None
                })
            result.append({
                "bug_id": bin_to_uuid(bug.bug_id),
                "bug_title": bug.bug_title,
                "ml_engine": {
                    "severity": t.ml_severity,
                    "confidence": t.ml_confidence,
                    "reasoning": t.ml_reasoning,
                },
                "nim_engine": {
                    "severity": t.nim_severity,
                    "cvss": t.nim_cvss,
                    "reasoning": t.nim_reasoning,
                },
                "consensus_engine": {
                    "source": t.consensus_source,
                    "severity": t.ai_severity,
                    "cvss": t.ai_cvss,
                    "summary": t.ai_summary,
                },
                "ai_similarity": t.ai_similarity,
                "similar_bugs": similar_list,
            })
    return result


# ── AI Verification ───────────────────────────────────────────────────────────

@router.get("/bugs/{bug_id}/ai-verification")
def get_ai_verification_for_bug(
    bug_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_triage_or_admin(current_user)
    from app.services.cypher_ai_service import get_verification_for_bug
    record = get_verification_for_bug(db, bug_id)
    if not record:
        raise HTTPException(404, "No AI verification found for this bug")
    return {
        "verification_id": bin_to_uuid(record.verification_id),
        "bug_id": bin_to_uuid(record.bug_id),
        "status": record.status.value,
        "result": record.result.value if record.result else None,
        "result_response_snippet": record.result_response_snippet,
        "error_message": record.error_message,
        "created_at": record.created_at.isoformat() if record.created_at else None,
        "completed_at": record.completed_at.isoformat() if record.completed_at else None,
    }


@router.post("/{report_id}/deploy-ai-verify")
def deploy_ai_verify(
    report_id: str,
    body: DeployAiVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_triage_or_admin(current_user)

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    bug = db.query(Bug).filter(Bug.bug_id == uuid_to_bin(body.bug_id)).first()
    if not bug:
        raise HTTPException(404, "Bug not found")

    if not getattr(bug, 'endpoint_url', None):
        raise HTTPException(400, "Bug has no endpoint_url — cannot deploy AI verifier")

    existing = db.query(CypherAIVerification).filter(
        CypherAIVerification.bug_id == uuid_to_bin(body.bug_id),
        CypherAIVerification.status.in_([
            AIVerificationStatus.PENDING_ADMIN_APPROVAL,
            AIVerificationStatus.APPROVED,
            AIVerificationStatus.RUNNING,
        ])
    ).first()
    if existing:
        raise HTTPException(409, "A verification is already pending or running for this bug")

    from app.services.cypher_ai_service import create_verification_request
    record = create_verification_request(db, body.bug_id, bin_to_uuid(current_user.user_id))

    write_audit(
        db, action="AI_VERIFY_REQUESTED",
        user_id=bin_to_uuid(current_user.user_id),
        target_entity="cypher_ai_verification",
        target_entity_id=bin_to_uuid(record.verification_id),
        new_payload={"bug_id": body.bug_id, "report_id": report_id},
    )
    db.commit()

    return {
        "verification_id": bin_to_uuid(record.verification_id),
        "status": record.status.value,
        "message": "AI verification request submitted — pending admin approval",
    }


@router.post("/bugs/{bug_id}/vpn-test")
def trigger_vpn_ai_test(
    bug_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_triage_or_admin(current_user)
    
    # Check if bug exists
    bug = db.query(Bug).filter(Bug.bug_id == uuid_to_bin(bug_id)).first()
    if not bug:
        raise HTTPException(404, "Bug not found")
        
    result = ai_vpn_tester.run_vpn_ai_analysis(db, bug_id)
    
    if not result["success"]:
        raise HTTPException(400, result["error"])
        
    # Write audit log
    write_audit(
        db, action="AI_VPN_TEST_TRIGGERED",
        user_id=bin_to_uuid(current_user.user_id),
        target_entity="bug",
        target_entity_id=bug_id,
        new_payload=result,
    )
    db.commit()
    
    return result


# ── Team management ───────────────────────────────────────────────────────────

@router.get("/team/members")
def get_team_members(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all triage staff with their current load and stats."""
    _require_triage_or_admin(current_user)
    if current_user.user_type == UserType.ADMIN:
        return triage_service.get_team_stats(db)
        
    staff = db.query(Staff).filter(Staff.user_id == current_user.user_id).first()
    if not staff:
        return []
        
    if staff.role == TriageRole.LEADER:
        if staff.team_id:
            return triage_service.get_team_stats(db, team_id=staff.team_id)
        else:
            return triage_service.get_team_stats(db, user_id=current_user.user_id)
    else:
        return triage_service.get_team_stats(db, user_id=current_user.user_id)


@router.patch("/reports/{report_id}/assign")
def assign_report(
    report_id: str,
    body: AssignReportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Manually (re)assign a report to a specific triage staff member."""
    leader_staff = None
    if current_user.user_type != UserType.ADMIN:
        leader_staff = _require_leader_or_admin(current_user, db)

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    if leader_staff:
        target_staff = db.query(Staff).filter(Staff.staff_id == uuid_to_bin(body.staff_id)).first()
        if not target_staff:
            raise HTTPException(404, "Target staff member not found")
        if target_staff.team_id != leader_staff.team_id:
            raise HTTPException(403, "You can only reassign reports to members of your own team")

    try:
        new_staff = triage_service.reassign_report(db, report, body.staff_id)
    except ValueError as e:
        raise HTTPException(404, str(e))

    db.commit()

    write_audit(db, action="REPORT_REASSIGNED",
                user_id=bin_to_uuid(current_user.user_id),
                target_entity="vulnerability_report", target_entity_id=report_id,
                new_payload={"new_staff_id": body.staff_id})
    db.commit()

    user = db.query(User).filter(User.user_id == new_staff.user_id).first()
    return {
        "message": "Report reassigned",
        "assigned_to": {
            "staff_id": bin_to_uuid(new_staff.staff_id),
            "full_name": user.full_name if user else "",
        },
    }


@router.get("/dashboard-stats")
def get_triage_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return platform-wide triage stats. Requires STAFF or ADMIN."""
    _require_triage_or_admin(current_user)
    from app.models.triage import Triage, TriageReviewStatus
    from datetime import timedelta

    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = now - timedelta(days=7)

    # Queue depth: reports pending triage
    queue_depth = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.status.in_([ReportStatus.SUBMITTED, ReportStatus.IN_REVIEW])
    ).count()

    # Average resolution hours: from submitted_at to triage decision (reviewed_at on triage record)
    completed_triages = (
        db.query(Triage)
        .filter(Triage.review_status == TriageReviewStatus.COMPLETED, Triage.reviewed_at != None)
        .all()
    )
    avg_resolution_hours = 0.0
    if completed_triages:
        valid_durations = []
        for t in completed_triages:
            if t.created_at and t.reviewed_at:
                diff_s = (t.reviewed_at - t.created_at).total_seconds()
                if diff_s >= 0:
                    valid_durations.append(diff_s)
        if valid_durations:
            avg_resolution_hours = round(sum(valid_durations) / len(valid_durations) / 3600, 2)

    # Resolved today / this week
    resolved_today = (
        db.query(Triage)
        .filter(
            Triage.review_status == TriageReviewStatus.COMPLETED,
            Triage.reviewed_at >= today_start,
        )
        .count()
    )
    resolved_this_week = (
        db.query(Triage)
        .filter(
            Triage.review_status == TriageReviewStatus.COMPLETED,
            Triage.reviewed_at >= week_start,
        )
        .count()
    )

    # Open reports by severity (from the highest-severity bug in each open report)
    from app.models.report import Severity
    open_report_ids = (
        db.query(Vulnerability_Report.report_id)
        .filter(
            Vulnerability_Report.status.in_([ReportStatus.SUBMITTED, ReportStatus.IN_REVIEW])
        )
        .all()
    )
    open_report_ids_list = [r[0] for r in open_report_ids]

    by_severity: dict = {s.value: 0 for s in Severity}
    if open_report_ids_list:
        from app.models.report import Bug
        for sev in Severity:
            count = (
                db.query(Vulnerability_Report)
                .join(Bug, Bug.report_id == Vulnerability_Report.report_id)
                .filter(
                    Vulnerability_Report.report_id.in_(open_report_ids_list),
                    Bug.reported_severity == sev,
                )
                .distinct(Vulnerability_Report.report_id)
                .count()
            )
            by_severity[sev.value] = count

    return {
        "queue_depth": queue_depth,
        "avg_resolution_hours": avg_resolution_hours,
        "resolved_today": resolved_today,
        "resolved_this_week": resolved_this_week,
        "by_severity": by_severity,
    }


@router.get("/my-stats")
def get_my_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return performance stats for the calling triage staff member."""
    _require_triage_or_admin(current_user)

    staff = db.query(Staff).filter(Staff.user_id == current_user.user_id).first()
    if not staff:
        raise HTTPException(404, "Staff record not found")

    stats = triage_service.get_my_stats(db, staff.staff_id)
    stats["full_name"] = current_user.full_name
    stats["username"] = current_user.username
    stats["staff_type"] = staff.staff_type.value
    return stats


# ── Triage ↔ Researcher Messaging ────────────────────────────────────────────

@router.get("/{report_id}/messages")
def get_triage_messages(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the full message thread for a report (triage/admin view)."""
    _require_triage_or_admin(current_user)
    from app.models.triage import TriageMessage

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    messages = (
        db.query(TriageMessage)
        .filter(TriageMessage.report_id == uuid_to_bin(report_id))
        .order_by(TriageMessage.created_at.asc())
        .all()
    )

    # Mark researcher replies as read since triage is viewing
    unread = [m for m in messages if not m.is_from_triage and not m.is_read]
    for m in unread:
        m.is_read = True
    if unread:
        db.commit()

    result = []
    for m in messages:
        sender = db.query(User).filter(User.user_id == m.sender_id).first()
        result.append({
            "message_id":     bin_to_uuid(m.message_id),
            "sender_id":      bin_to_uuid(m.sender_id),
            "sender_name":    sender.full_name if sender else "Unknown",
            "content":        m.content,
            "is_from_triage": m.is_from_triage,
            "is_read":        m.is_read,
            "created_at":     m.created_at.isoformat() if m.created_at else None,
        })
    return result


@router.post("/{report_id}/messages", status_code=201)
def send_triage_message(
    report_id: str,
    body: SendMessageRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Triage staff sends a message to the researcher on a report."""
    _require_triage_or_admin(current_user)
    from app.models.triage import TriageMessage
    from app.models.notification import Notification, NotificationType
    import re
    import json
    import redis
    from app.config import settings

    if not body.content.strip():
        raise HTTPException(400, "Message content cannot be empty")

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    msg = TriageMessage(
        report_id=report.report_id,
        sender_id=current_user.user_id,
        content=body.content.strip(),
        is_from_triage=True,
        is_read=False,
    )
    db.add(msg)
    db.flush()

    # Notify researcher in-app
    try:
        researcher = db.query(ResearcherModel).filter(
            ResearcherModel.researcher_id == report.researcher_id
        ).first()
        if researcher:
            r_user = db.query(User).filter(User.user_id == researcher.user_id).first()
            if r_user:
                db.add(Notification(
                    user_id=r_user.user_id,
                    title=f"New message on your report",
                    message=f"{current_user.full_name} sent you a message on '{report.title[:50]}'.",
                    notification_type=NotificationType.MESSAGE,
                ))
    except Exception as e:
        _log.warning("Failed to create researcher notification: %s", e)

    # @mention parsing
    try:
        mentions = set(re.findall(r"@([a-zA-Z0-9_.-]+)", body.content))
        for m_username in mentions:
            m_user = db.query(User).filter(User.username == m_username).first()
            if m_user and m_user.user_id != current_user.user_id:
                db.add(Notification(
                    user_id=m_user.user_id,
                    title="You were mentioned",
                    message=f"{current_user.username} mentioned you in report '{report.title[:30]}'.",
                    notification_type=NotificationType.MESSAGE,
                ))
    except Exception as e:
        _log.warning("Failed to parse mentions: %s", e)

    db.commit()

    # Publish to Redis SSE stream via background task
    def publish_sse():
        try:
            r = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)
            payload = {
                "message_id": bin_to_uuid(msg.message_id),
                "sender_id": bin_to_uuid(msg.sender_id),
                "sender_name": current_user.full_name,
                "content": msg.content,
                "is_from_triage": msg.is_from_triage,
                "is_read": msg.is_read,
                "created_at": msg.created_at.isoformat() if msg.created_at else None,
            }
            r.publish(f"comments:{report_id}", json.dumps(payload))
            r.close()
        except Exception as e:
            _log.warning("Redis SSE publish failed: %s", e)

    background_tasks.add_task(publish_sse)

    return {
        "message_id": bin_to_uuid(msg.message_id),
        "created_at": msg.created_at.isoformat(),
        "message": "Message sent",
    }


# ── NVIDIA NIM AI endpoints ──────────────────────────────────────────────────

def _require_staff_or_admin(user: User):
    if user.user_type not in (UserType.STAFF, UserType.ADMIN):
        raise HTTPException(403, "Staff or Admin only")


@router.get("/{report_id}/ai-status")
def get_ai_job_status_endpoint(
    report_id: str,
    engine: Optional[str] = None,
    current_user: User = Depends(get_current_user),
):
    """Return the AI analysis job status for a report (QUEUED/PROCESSING/DONE/FAILED/UNKNOWN)."""
    _require_staff_or_admin(current_user)
    from app.tasks.ai_tasks import get_ai_job_status
    return get_ai_job_status(report_id, engine=engine)


@router.post("/{report_id}/re-analyze")
def re_trigger_ai_analysis(
    report_id: str,
    engine: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Manually re-trigger the AI analysis pipeline for a report."""
    _require_staff_or_admin(current_user)

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    if report.status in [ReportStatus.ACCEPTED, ReportStatus.REJECTED, ReportStatus.RESOLVED, ReportStatus.DISPUTED]:
        raise HTTPException(400, "Cannot re-trigger AI analysis on a finalized report")

    report_uuid = bin_to_uuid(report.report_id)

    from app.tasks.ai_tasks import analyze_report_ai, set_ai_job_status
    from app.config import settings

    set_ai_job_status(report_uuid, "QUEUED", engine=engine)
    analyze_report_ai.delay(report_uuid, settings.DATABASE_URL, engine=engine)

    # On full retrigger (no specific engine), also recalculate quality score
    if not engine:
        try:
            from app.routers.reports import _compute_and_save_quality_score
            _compute_and_save_quality_score(db, report)
        except Exception as e:
            _log.warning("Quality score recalculation failed for report %s: %s", report_uuid, e)

    write_audit(db, action=f"AI_REANALYSIS_TRIGGERED_{engine.upper()}" if engine else "AI_REANALYSIS_TRIGGERED",
                user_id=bin_to_uuid(current_user.user_id),
                target_entity="vulnerability_report", target_entity_id=report_uuid)
    db.commit()

    return {"message": f"AI analysis re-triggered for {engine or 'all'}", "status": "QUEUED"}


@router.get("/{report_id}/executive-summary")
def get_executive_summary(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate a CISO-level executive summary for the entire report using NIM distill model."""
    _require_staff_or_admin(current_user)

    from app.services.ai_cache import cache_get, cache_set, is_rate_limited
    from app.utils.uuid_helpers import bin_to_uuid as _b2u

    user_id = str(_b2u(current_user.user_id))
    if is_rate_limited(user_id):
        raise HTTPException(429, "AI rate limit exceeded — try again in an hour")

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    # Version key: cache auto-invalidates when report is updated
    version = str(report.updated_at or report.submitted_at or "v1")
    cached = cache_get("distill-llama-8b", report_id, version=version)
    if cached:
        return {"summary": cached, "cached": True}

    bugs = db.query(Bug).filter(Bug.report_id == uuid_to_bin(report_id)).all()
    bugs_summary = "; ".join(
        f"{b.bug_type or 'Unknown'} ({b.reported_severity or 'N/A'}): {(b.bug_description or '')[:120]}"
        for b in bugs
    ) or "No bugs submitted."

    from app.services.nvidia_nim_service import generate_executive_summary
    summary = generate_executive_summary(
        report_title=report.title or "Untitled Report",
        bugs_summary=bugs_summary,
    )
    cache_set("distill-llama-8b", report_id, value=summary, version=version)
    return {"summary": summary, "cached": False}


@router.get("/bugs/{bug_id}/remediation")
def get_remediation(
    bug_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate step-by-step remediation suggestions for a single bug using NIM llama-405b."""
    _require_staff_or_admin(current_user)

    from app.services.ai_cache import cache_get, cache_set, is_rate_limited
    from app.utils.uuid_helpers import bin_to_uuid as _b2u

    user_id = str(_b2u(current_user.user_id))
    if is_rate_limited(user_id):
        raise HTTPException(429, "AI rate limit exceeded — try again in an hour")

    bug = db.query(Bug).filter(Bug.bug_id == uuid_to_bin(bug_id)).first()
    if not bug:
        raise HTTPException(404, "Bug not found")

    # Version key: cache invalidates when bug description changes
    version = str(getattr(bug, "updated_at", bug.bug_id))
    cached = cache_get("llama-405b-remediation", bug_id, version=version)
    if cached:
        return {"remediation": cached, "cached": True}

    from app.services.nvidia_nim_service import suggest_remediation
    remediation = suggest_remediation(
        bug_type=bug.bug_type or "Unknown",
        description=bug.bug_description or "",
        cwe=getattr(bug, "cwe_type", None),
    )
    cache_set("llama-405b-remediation", bug_id, value=remediation, version=version)
    return {"remediation": remediation, "cached": False}


# ── B4: Internal Notes & Escalation ──────────────────────────────────────────

class InternalNoteRequest(BaseModel):
    note_text: str


class EscalateRequest(BaseModel):
    reason: str


@router.post("/{report_id}/notes", status_code=201)
def add_internal_note(
    report_id: str,
    body: InternalNoteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a staff-only internal note to a report."""
    _require_triage_or_admin(current_user)
    from app.models.triage import TriageNote
    from app.utils.uuid_helpers import generate_uuid_bin
    from datetime import datetime, timezone

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    note = TriageNote(
        note_id=generate_uuid_bin(),
        report_id=report.report_id,
        staff_user_id=current_user.user_id,
        note_text=body.note_text,
        created_at=datetime.now(timezone.utc),
    )
    db.add(note)
    db.commit()

    return {
        "note_id": bin_to_uuid(note.note_id),
        "note_text": note.note_text,
        "author": current_user.username,
        "created_at": note.created_at.isoformat(),
    }


@router.get("/{report_id}/notes")
def list_internal_notes(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List staff-only internal notes for a report."""
    _require_triage_or_admin(current_user)
    from app.models.triage import TriageNote

    notes = (
        db.query(TriageNote)
        .filter(TriageNote.report_id == uuid_to_bin(report_id))
        .order_by(TriageNote.created_at.asc())
        .all()
    )
    result = []
    for n in notes:
        author_user = db.query(User).filter(User.user_id == n.staff_user_id).first()
        result.append({
            "note_id": bin_to_uuid(n.note_id),
            "note_text": n.note_text,
            "author": author_user.username if author_user else "Unknown",
            "created_at": n.created_at.isoformat() if n.created_at else None,
        })
    return result


@router.post("/{report_id}/escalate")
def escalate_report(
    report_id: str,
    body: EscalateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Mark a report for senior review by adding an escalation note."""
    _require_triage_or_admin(current_user)
    from app.models.triage import TriageNote
    from app.utils.uuid_helpers import generate_uuid_bin
    from datetime import datetime, timezone

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    note = TriageNote(
        note_id=generate_uuid_bin(),
        report_id=report.report_id,
        staff_user_id=current_user.user_id,
        note_text=f"[ESCALATED] {body.reason}",
        created_at=datetime.now(timezone.utc),
    )
    db.add(note)
    db.commit()
    return {"message": "Report escalated for senior review"}
