from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.orm import Session
from app.models.user import Staff, User, StaffType
from app.models.report import Vulnerability_Report, ReportStatus, Bug, BugStatus
from app.models.triage import Triage, TriageReviewStatus
from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid
import logging

_log = logging.getLogger(__name__)

TERMINAL_STATUSES = {ReportStatus.ACCEPTED, ReportStatus.REJECTED, ReportStatus.RESOLVED}


def get_active_triage_staff(db: Session) -> list[Staff]:
    """Return all active TRIAGE staff ordered by current_load ascending."""
    return (
        db.query(Staff)
        .filter(Staff.staff_type == StaffType.TRIAGE, Staff.is_active == True)
        .order_by(Staff.current_load.asc())
        .all()
    )


def auto_assign_report(db: Session, report: Vulnerability_Report) -> Staff | None:
    """
    Assign report to the TRIAGE staff member with the lowest current load.
    Returns the assigned Staff row, or None if no active triage staff exist.
    """
    candidates = get_active_triage_staff(db)
    if not candidates:
        _log.warning("auto_assign_report: no active triage staff available")
        return None

    assignee = candidates[0]
    report.assigned_staff_id = assignee.staff_id
    assignee.current_load += 1
    db.flush()
    _log.info(
        "Report %s auto-assigned to staff %s (load now %d)",
        bin_to_uuid(report.report_id),
        bin_to_uuid(assignee.staff_id),
        assignee.current_load,
    )
    return assignee


def reassign_report(db: Session, report: Vulnerability_Report, new_staff_id: str) -> Staff:
    """
    Manually reassign a report to a specific staff member.
    Decrements old assignee's load and increments new assignee's load.
    """
    new_staff = db.query(Staff).filter(
        Staff.staff_id == uuid_to_bin(new_staff_id)
    ).first()
    if not new_staff:
        raise ValueError("Staff member not found")

    # Decrement old assignee load
    if report.assigned_staff_id:
        old_staff = db.query(Staff).filter(
            Staff.staff_id == report.assigned_staff_id
        ).first()
        if old_staff and old_staff.current_load > 0:
            old_staff.current_load -= 1

    report.assigned_staff_id = new_staff.staff_id
    new_staff.current_load += 1
    db.flush()
    return new_staff


def release_report_load(db: Session, report: Vulnerability_Report) -> None:
    """
    Called when a report reaches a terminal status.
    Decrements the assigned staff member's current_load and increments total_reviewed.
    """
    if not report.assigned_staff_id:
        return
    staff = db.query(Staff).filter(
        Staff.staff_id == report.assigned_staff_id
    ).first()
    if staff:
        if staff.current_load > 0:
            staff.current_load -= 1
        staff.total_reviewed += 1
        db.flush()


def reset_report_for_retriage(db: Session, report: Vulnerability_Report) -> None:
    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
    for bug in bugs:
        bug.status = BugStatus.NEW
        bug.final_severity = None
        bug.final_cvss_score = None
        bug.final_bounty_amount = None
        bug.finalized_at = None

        triage = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
        if triage:
            triage.triage_decision = None
            triage.triage_comment = None
            triage.review_status = TriageReviewStatus.PENDING
            triage.reviewed_at = None

    report.status = ReportStatus.NEEDS_INFO
    report.is_locked = False
    report.retriage_round = int(report.retriage_round or 0) + 1
    report.updated_at = datetime.now(timezone.utc)
    db.flush()


def get_team_stats(db: Session, team_id: Optional[bytes] = None, user_id: Optional[bytes] = None) -> list[dict]:
    """Return all triage staff with their load and user details, optionally filtered."""
    query = (
        db.query(Staff, User)
        .join(User, User.user_id == Staff.user_id)
    )
    if team_id is not None:
        query = query.filter(Staff.team_id == team_id)
    elif user_id is not None:
        query = query.filter(User.user_id == user_id)
    else:
        query = query.filter(Staff.staff_type == StaffType.TRIAGE)

    staff_rows = query.all()
    result = []
    for staff, user in staff_rows:
        result.append({
            "staff_id": bin_to_uuid(staff.staff_id),
            "user_id": bin_to_uuid(user.user_id),
            "full_name": user.full_name,
            "username": user.username,
            "email": user.email,
            "is_active": staff.is_active,
            "current_load": staff.current_load,
            "total_reviewed": staff.total_reviewed,
            "hire_date": staff.hire_date.isoformat() if staff.hire_date else None,
            "role": staff.role.value if staff.role else None,
            "permission_level": staff.permission_level.value if staff.permission_level else None,
            "team_id": bin_to_uuid(staff.team_id) if staff.team_id else None,
        })
    return result


def get_my_stats(db: Session, staff_id: bytes) -> dict:
    """Return performance stats for a specific staff member."""
    from app.models.report import Vulnerability_Report as VR
    from sqlalchemy import func

    staff = db.query(Staff).filter(Staff.staff_id == staff_id).first()
    if not staff:
        return {}

    total_assigned = db.query(func.count(VR.report_id)).filter(
        VR.assigned_staff_id == staff_id
    ).scalar() or 0

    resolved = db.query(func.count(VR.report_id)).filter(
        VR.assigned_staff_id == staff_id,
        VR.status.in_([ReportStatus.ACCEPTED, ReportStatus.REJECTED, ReportStatus.RESOLVED])
    ).scalar() or 0

    pending = db.query(func.count(VR.report_id)).filter(
        VR.assigned_staff_id == staff_id,
        VR.status.in_([ReportStatus.SUBMITTED, ReportStatus.IN_REVIEW, ReportStatus.NEEDS_INFO])
    ).scalar() or 0

    return {
        "current_load": staff.current_load,
        "total_reviewed": staff.total_reviewed,
        "total_assigned": total_assigned,
        "resolved": resolved,
        "pending": pending,
    }


def get_team_performance_metrics(db: Session, team_id_bin: bytes) -> dict:
    """Aggregate performance stats for all members in a specific team."""
    from app.models.report import Vulnerability_Report as VR, Bug
    from app.models.triage import Triage, TriageReviewStatus
    from sqlalchemy import func
    from datetime import datetime, timezone, timedelta

    members = db.query(Staff, User).join(User, Staff.user_id == User.user_id).filter(Staff.team_id == team_id_bin).all()
    
    member_stats = []
    total_resolved = 0
    total_pending = 0
    total_load = 0
    
    for staff, user in members:
        stats = get_my_stats(db, staff.staff_id)
        stats["full_name"] = user.full_name
        stats["staff_id"] = bin_to_uuid(staff.staff_id)
        stats["role"] = staff.role
        member_stats.append(stats)
        
        total_resolved += stats.get("resolved", 0)
        total_pending += stats.get("pending", 0)
        total_load += staff.current_load

    # Calculate average resolution time for the team (last 30 days)
    now = datetime.now(timezone.utc)
    month_ago = now - timedelta(days=30)
    
    avg_res_time = 0
    resolved_triages = db.query(Triage).join(Bug, Triage.bug_id == Bug.bug_id)\
        .join(VR, Bug.report_id == VR.report_id)\
        .join(Staff, VR.assigned_staff_id == Staff.staff_id)\
        .filter(Staff.team_id == team_id_bin, Triage.review_status == TriageReviewStatus.COMPLETED, Triage.reviewed_at >= month_ago).all()
    
    if resolved_triages:
        times = [(t.reviewed_at - t.created_at).total_seconds() for t in resolved_triages if t.created_at and t.reviewed_at]
        if times:
            avg_res_time = sum(times) / len(times) / 3600 # hours

    return {
        "team_id": bin_to_uuid(team_id_bin),
        "total_members": len(members),
        "total_resolved": total_resolved,
        "total_pending": total_pending,
        "total_load": total_load,
        "avg_resolution_hours": round(avg_res_time, 2),
        "members": member_stats
    }
