from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType
from app.models.verification import Verification_Document, VerificationStatus
from app.models.meta import Audit_Log, Abuse_Score
from app.models.report import Vulnerability_Report, ReportStatus, Bug
from app.models.review import Dispute, DisputeStatus, Review
from app.models.triage import Triage
from app.utils.search import fuzzy_filter_items
from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid, generate_uuid_bin
from sqlalchemy import func, cast, Date, String

router = APIRouter(prefix="/admin", tags=["Admin"])


def _require_admin(user: User):
    if user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Admin only")


class DocumentDecisionRequest(BaseModel):
    approved: bool
    admin_feedback: Optional[str] = None


@router.get("/stats")
def admin_stats(
    organization_id: Optional[str] = Query(None),
    researcher_id: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.user import User as UserModel, Researcher
    from app.models.org import Organization
    from app.models.program import Program
    from app.models.finance import Invoice, InvoiceStatus
    from app.models.kyc import KYCVerificationReport, KYCStatus

    now = datetime.now(timezone.utc)
    seven_days_ago = now - timedelta(days=7)
    fourteen_days_ago = now - timedelta(days=14)

    # Build base report query with optional org/researcher filters
    report_q = db.query(Vulnerability_Report)
    if organization_id:
        report_q = report_q.join(Program, Vulnerability_Report.program_id == Program.program_id).filter(
            Program.organization_id == uuid_to_bin(organization_id)
        )
    if researcher_id:
        report_q = report_q.filter(Vulnerability_Report.researcher_id == uuid_to_bin(researcher_id))

    total_users = db.query(UserModel).filter(UserModel.deleted_at == None).count()

    if researcher_id:
        target_user = db.query(UserModel).filter(
            UserModel.user_id == uuid_to_bin(researcher_id),
            UserModel.user_type == UserType.RESEARCHER,
            UserModel.deleted_at == None,
        ).first()
        total_researchers = 1 if target_user else 0
    else:
        total_researchers = db.query(UserModel).filter(
            UserModel.user_type == UserType.RESEARCHER, UserModel.deleted_at == None
        ).count()
        if organization_id:
            # Count distinct researchers who submitted to this org's programs
            total_researchers = (
                db.query(Vulnerability_Report.researcher_id)
                .join(Program, Vulnerability_Report.program_id == Program.program_id)
                .filter(Program.organization_id == uuid_to_bin(organization_id))
                .distinct()
                .count()
            )

    total_orgs = db.query(UserModel).filter(
        UserModel.user_type == UserType.ORG_MEMBER, UserModel.deleted_at == None
    ).count()
    total_staff = db.query(UserModel).filter(
        UserModel.user_type == UserType.STAFF, UserModel.deleted_at == None
    ).count()

    prog_q = db.query(Program)
    if organization_id:
        prog_q = prog_q.filter(Program.organization_id == uuid_to_bin(organization_id))
    active_programs = prog_q.filter(Program.status == "PUBLISHED").count()
    total_programs = prog_q.count()

    total_reports = report_q.count()
    reports_in_triage = report_q.filter(
        Vulnerability_Report.status.in_([ReportStatus.SUBMITTED, ReportStatus.IN_REVIEW, ReportStatus.NEEDS_INFO])
    ).count()

    # Reports by status
    from sqlalchemy import func as _func
    status_rows = (
        report_q.with_entities(Vulnerability_Report.status, _func.count().label("cnt"))
        .group_by(Vulnerability_Report.status)
        .all()
    )
    reports_by_status = {str(row.status): row.cnt for row in status_rows}

    # Bugs by severity (through reports)
    from app.models.report import Bug as BugModel
    bug_q = db.query(BugModel).join(Vulnerability_Report, BugModel.report_id == Vulnerability_Report.report_id)
    if organization_id:
        bug_q = bug_q.join(Program, Vulnerability_Report.program_id == Program.program_id).filter(
            Program.organization_id == uuid_to_bin(organization_id)
        )
    if researcher_id:
        bug_q = bug_q.filter(Vulnerability_Report.researcher_id == uuid_to_bin(researcher_id))
    total_bugs = bug_q.count()
    severity_rows = (
        bug_q.with_entities(BugModel.final_severity, _func.count().label("cnt"))
        .filter(BugModel.final_severity != None)
        .group_by(BugModel.final_severity)
        .all()
    )
    bugs_by_severity = {str(row.final_severity): row.cnt for row in severity_rows}

    pending_verifications = db.query(Verification_Document).filter(
        Verification_Document.verification_status == VerificationStatus.PENDING
    ).count()
    high_abuse = db.query(Abuse_Score).filter(Abuse_Score.score > 70).count()
    if researcher_id:
        user_abuse = db.query(Abuse_Score).filter(Abuse_Score.user_id == uuid_to_bin(researcher_id)).first()
        high_abuse = 1 if (user_abuse and user_abuse.score > 70) else 0
    pending_disputes_count = db.query(Dispute).filter(Dispute.status == DisputeStatus.PENDING).count()

    inv_q = db.query(func.sum(Invoice.total_bounty_amount)).filter(Invoice.status == InvoiceStatus.PAID)
    if organization_id:
        inv_q = inv_q.filter(Invoice.organization_id == uuid_to_bin(organization_id))
    if researcher_id:
        inv_q = inv_q.filter(Invoice.researcher_id == uuid_to_bin(researcher_id))
    total_bounties_paid = inv_q.scalar() or 0

    banned_users_count = db.query(UserModel).filter(
        UserModel.is_active == False,
        UserModel.deleted_at == None,
    ).count()
    new_users_last_7_days = db.query(UserModel).filter(
        UserModel.created_at >= seven_days_ago,
        UserModel.deleted_at == None,
    ).count()
    new_users_prev_7_days = db.query(UserModel).filter(
        UserModel.created_at >= fourteen_days_ago,
        UserModel.created_at < seven_days_ago,
        UserModel.deleted_at == None,
    ).count()

    pending_kyc_count = db.query(KYCVerificationReport).filter(
        KYCVerificationReport.overall_status == KYCStatus.PENDING_ADMIN_REVIEW
    ).count()

    return {
        "total_users": total_users,
        "total_researchers": total_researchers,
        "total_orgs": total_orgs,
        "total_staff": total_staff,
        "active_programs": active_programs,
        "total_programs": total_programs,
        "total_reports": total_reports,
        "reports_in_triage": reports_in_triage,
        "reports_by_status": reports_by_status,
        "total_bugs": total_bugs,
        "bugs_by_severity": bugs_by_severity,
        "pending_verifications": pending_verifications,
        "high_abuse_users": high_abuse,
        "pending_disputes_count": pending_disputes_count,
        "total_bounties_paid": float(total_bounties_paid),
        "banned_users_count": banned_users_count,
        "new_users_last_7_days": new_users_last_7_days,
        "new_users_prev_7_days": new_users_prev_7_days,
        "pending_kyc_count": pending_kyc_count,
    }


@router.get("/documents")
def list_pending_documents(
    status: Optional[str] = Query(None),
    organization_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)

    query = db.query(Verification_Document)
    if status:
        try:
            query = query.filter(Verification_Document.verification_status == VerificationStatus(status))
        except ValueError:
            raise HTTPException(400, f"Invalid status: {status}")
    else:
        query = query.filter(Verification_Document.verification_status == VerificationStatus.PENDING)

    if organization_id:
        from app.models.org import Organization_Member
        query = query.join(
            Organization_Member,
            Verification_Document.user_id == Organization_Member.user_id
        ).filter(
            Organization_Member.organization_id == uuid_to_bin(organization_id),
            Organization_Member.is_active == True
        )

    total = query.count()
    docs = query.order_by(Verification_Document.submitted_at.asc()).offset((page - 1) * page_size).limit(page_size).all()

    items = []
    for d in docs:
        from app.models.org import Organization, Organization_Member
        org_member = db.query(Organization_Member).filter(
            Organization_Member.user_id == d.user_id,
            Organization_Member.is_active == True
        ).first()
        org_info = None
        if org_member:
            org = db.query(Organization).filter(Organization.organization_id == org_member.organization_id).first()
            if org:
                org_info = {
                    "organization_id": bin_to_uuid(org.organization_id),
                    "name": org.name
                }
        items.append({
            "document_id": bin_to_uuid(d.document_id),
            "user_id": bin_to_uuid(d.user_id),
            "document_type": d.document_type,
            "submitted_at": d.submitted_at,
            "file_path": d.file_path,
            "user_description": d.user_description,
            "ai_analysis_score": d.ai_analysis_score,
            "ai_analysis_feedback": d.ai_analysis_feedback,
            "organization": org_info,
        })

    return {
        "items": items,
        "total": total, "page": page, "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.patch("/documents/{document_id}")
def review_document(
    document_id: str,
    body: DocumentDecisionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)

    doc = db.query(Verification_Document).filter(
        Verification_Document.document_id == uuid_to_bin(document_id)
    ).first()
    if not doc:
        raise HTTPException(404, "Document not found")

    doc.verification_status = VerificationStatus.APPROVED if body.approved else VerificationStatus.REJECTED
    doc.admin_feedback = body.admin_feedback
    doc.verified_at = datetime.now(timezone.utc)
    doc.verified_by_user_id = current_user.user_id

    # Auto-verify organization if approved, or reject if rejected
    from app.models.org import Organization, Organization_Member, OrgVerifiedStatus
    org_member = db.query(Organization_Member).filter(
        Organization_Member.user_id == doc.user_id,
        Organization_Member.is_active == True
    ).first()
    if org_member:
        org = db.query(Organization).filter(Organization.organization_id == org_member.organization_id).first()
        if org:
            org.verified_status = OrgVerifiedStatus.VERIFIED if body.approved else OrgVerifiedStatus.REJECTED
            org.updated_at = datetime.now(timezone.utc)

    db.commit()
    return {"message": "Document reviewed"}


@router.get("/users")
def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user_type: Optional[UserType] = None,
    search: Optional[str] = Query(None, max_length=100),
    status: Optional[str] = Query(None),  # "active" | "banned"
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)

    query = db.query(User).filter(User.deleted_at == None)
    if user_type:
        query = query.filter(User.user_type == user_type)
    if search:
        like = f"%{search}%"
        query = query.filter(
            (User.email.ilike(like))
            | (User.username.ilike(like))
            | (User.full_name.ilike(like))
            | (cast(User.user_type, String).ilike(like))
        )
    if status == "active":
        query = query.filter(User.is_active == True)
    elif status == "banned":
        query = query.filter(User.is_active == False)

    query = query.order_by(User.created_at.desc())
    if search:
        matched_users = fuzzy_filter_items(
            query.all(),
            search,
            lambda user: [user.email, user.username, user.full_name, user.user_type],
        )
        total = len(matched_users)
        users = matched_users[(page - 1) * page_size: page * page_size]
    else:
        total = query.count()
        users = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [
            {
                "user_id": bin_to_uuid(u.user_id),
                "email": u.email,
                "username": u.username,
                "full_name": u.full_name,
                "user_type": u.user_type,
                "is_active": u.is_active,
                "is_verified": u.is_verified,
                "phone_verified": u.phone_verified,
                "mfa_enabled": u.mfa_enabled,
                "abuse_score": u.abuse_score,
                "created_at": u.created_at,
                "last_login": u.last_login,
            }
            for u in users
        ],
        "total": total, "page": page, "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


class UserStatusRequest(BaseModel):
    is_active: bool
    reason: Optional[str] = None


@router.patch("/users/{user_id}/status")
def set_user_status(
    user_id: str,
    body: UserStatusRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.utils.audit import log_event

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id),
        User.deleted_at == None,
    ).first()
    if not target:
        raise HTTPException(404, "User not found")
    if target.user_id == current_user.user_id:
        raise HTTPException(400, "Cannot change your own status")

    old_status = target.is_active
    target.is_active = body.is_active
    db.commit()

    action = "USER_ACTIVATED" if body.is_active else "USER_BANNED"
    log_event(db, current_user.user_id, action, "user", target.user_id,
              old_payload={"is_active": old_status},
              new_payload={"is_active": body.is_active, "reason": body.reason})

    return {"message": "User status updated", "is_active": target.is_active}


@router.get("/audit-logs")
def get_audit_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    action: Optional[str] = None,
    search: Optional[str] = None,
    user_id: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)

    query = (
        db.query(Audit_Log, User.full_name, User.email)
        .outerjoin(User, Audit_Log.user_id == User.user_id)
        .order_by(Audit_Log.timestamp.desc())
    )
    if action:
        query = query.filter(Audit_Log.action == action)
    if search:
        query = query.filter(
            Audit_Log.action.ilike(f"%{search}%")
            | Audit_Log.target_entity.ilike(f"%{search}%")
            | User.full_name.ilike(f"%{search}%")
            | User.email.ilike(f"%{search}%")
        )
    if user_id:
        query = query.filter(Audit_Log.user_id == uuid_to_bin(user_id))
    if date_from:
        query = query.filter(Audit_Log.timestamp >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.filter(Audit_Log.timestamp <= datetime.fromisoformat(date_to))

    if search:
        matched_rows = fuzzy_filter_items(
            query.all(),
            search,
            lambda row: [row[0].action, row[0].target_entity, row[1], row[2], row[0].old_payload, row[0].new_payload],
        )
        total = len(matched_rows)
        rows = matched_rows[(page - 1) * page_size: page * page_size]
    else:
        total = query.count()
        rows = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [
            {
                "log_id": bin_to_uuid(l.log_id),
                "user_id": bin_to_uuid(l.user_id) if l.user_id else None,
                "full_name": full_name,
                "email": email,
                "action": l.action,
                "target_entity": l.target_entity,
                "target_entity_id": bin_to_uuid(l.target_entity_id) if l.target_entity_id else None,
                "old_payload": l.old_payload,
                "new_payload": l.new_payload,
                "ip_address": l.ip_address,
                "timestamp": l.timestamp,
            }
            for l, full_name, email in rows
        ],
        "total": total, "page": page, "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.get("/disputes")
def list_disputes(
    status: Optional[DisputeStatus] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)

    query = db.query(Dispute)
    if status:
        query = query.filter(Dispute.status == status)

    total = query.count()
    disputes = query.offset((page - 1) * page_size).limit(page_size).all()

    items = []
    for d in disputes:
        review_detail = None
        if d.review_id:
            review = db.query(Review).filter(Review.review_id == d.review_id).first()
            if review:
                review_detail = {
                    "rating": review.rating,
                    "comment": review.comment,
                    "reviewer_user_id": bin_to_uuid(review.reviewer_user_id),
                }

        report_detail = None
        if d.report_id:
            report = db.query(Vulnerability_Report).filter(
                Vulnerability_Report.report_id == d.report_id
            ).first()
            if report:
                triage = db.query(Triage).join(
                    Bug, Triage.bug_id == Bug.bug_id
                ).filter(Bug.report_id == report.report_id).first()
                report_detail = {
                    "title": report.title,
                    "overview": report.overview,
                    "status": report.status,
                    "rejection_reason": d.reason,
                    "ai_cvss": triage.ai_cvss if triage else None,
                    "ai_summary": triage.ai_summary if triage else None,
                }

        items.append({
            "dispute_id": bin_to_uuid(d.dispute_id),
            "created_by_user_id": bin_to_uuid(d.created_by_user_id),
            "report_id": bin_to_uuid(d.report_id) if d.report_id else None,
            "review_id": bin_to_uuid(d.review_id) if d.review_id else None,
            "reason": d.reason,
            "status": d.status,
            "admin_verdict": d.admin_verdict,
            "created_at": d.created_at,
            "review_detail": review_detail,
            "report_detail": report_detail,
        })

    return {
        "items": items,
        "total": total, "page": page, "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.get("/analytics")
def admin_analytics(
    period: int = Query(30, ge=7, le=365),
    organization_id: Optional[str] = Query(None),
    researcher_id: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.program import Program
    from app.models.finance import Invoice, InvoiceStatus, Ledger_Entry
    from app.models.withdrawal import Withdrawal, WithdrawalStatus

    since = datetime.now(timezone.utc) - timedelta(days=period)

    # Base report query with filters
    report_base = db.query(Vulnerability_Report)
    if organization_id:
        report_base = report_base.join(Program, Vulnerability_Report.program_id == Program.program_id).filter(
            Program.organization_id == uuid_to_bin(organization_id)
        )
    if researcher_id:
        report_base = report_base.filter(Vulnerability_Report.researcher_id == uuid_to_bin(researcher_id))

    # Base bug query with filters
    bug_base = db.query(Bug).join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id)
    if organization_id:
        bug_base = bug_base.join(Program, Vulnerability_Report.program_id == Program.program_id).filter(
            Program.organization_id == uuid_to_bin(organization_id)
        )
    if researcher_id:
        bug_base = bug_base.filter(Vulnerability_Report.researcher_id == uuid_to_bin(researcher_id))

    # Base invoice query with filters
    inv_base = db.query(Invoice).filter(Invoice.status == InvoiceStatus.PAID)
    if organization_id:
        inv_base = inv_base.filter(Invoice.organization_id == uuid_to_bin(organization_id))
    if researcher_id:
        inv_base = inv_base.filter(Invoice.researcher_id == uuid_to_bin(researcher_id))

    # ── Time-series: reports submitted ──────────────────────────────────
    reports_over_time = (
        report_base.with_entities(
            cast(Vulnerability_Report.created_at, Date).label("date"),
            func.count().label("count"),
        )
        .filter(Vulnerability_Report.created_at >= since)
        .group_by(cast(Vulnerability_Report.created_at, Date))
        .order_by(cast(Vulnerability_Report.created_at, Date))
        .all()
    )

    # ── Bug severity distribution ─────────────────────────────────────
    severity_dist = (
        bug_base.with_entities(
            Bug.final_severity.label("severity"),
            func.count().label("count"),
        )
        .filter(Bug.final_severity != None)
        .group_by(Bug.final_severity)
        .all()
    )

    # ── Time-series: user registrations ──────────────────────────────
    user_reg_trend = (
        db.query(
            cast(User.created_at, Date).label("date"),
            func.count().label("count"),
        )
        .filter(User.created_at >= since, User.deleted_at == None)
        .group_by(cast(User.created_at, Date))
        .order_by(cast(User.created_at, Date))
        .all()
    )

    # ── Time-series: bounty payouts ───────────────────────────────────
    bounty_trend = (
        inv_base.with_entities(
            cast(Invoice.issued_at, Date).label("date"),
            func.sum(Invoice.total_bounty_amount).label("amount"),
        )
        .filter(Invoice.issued_at >= since)
        .group_by(cast(Invoice.issued_at, Date))
        .order_by(cast(Invoice.issued_at, Date))
        .all()
    )

    # ── User type distribution ────────────────────────────────────────
    user_type_dist = (
        db.query(User.user_type.label("user_type"), func.count().label("count"))
        .filter(User.deleted_at == None)
        .group_by(User.user_type)
        .all()
    )

    # ── Program status distribution ───────────────────────────────────
    prog_q = db.query(Program)
    if organization_id:
        prog_q = prog_q.filter(Program.organization_id == uuid_to_bin(organization_id))
    prog_status_dist = (
        prog_q.with_entities(Program.status.label("status"), func.count().label("count"))
        .group_by(Program.status)
        .all()
    )

    # ── Active users with their latest audit action ───────────────────
    latest_log_sub = (
        db.query(
            Audit_Log.user_id,
            func.max(Audit_Log.timestamp).label("latest_ts"),
        )
        .group_by(Audit_Log.user_id)
        .subquery()
    )
    active_users_q_base = (
        db.query(User, Audit_Log.action, Audit_Log.timestamp)
        .outerjoin(latest_log_sub, latest_log_sub.c.user_id == User.user_id)
        .outerjoin(
            Audit_Log,
            (Audit_Log.user_id == User.user_id)
            & (Audit_Log.timestamp == latest_log_sub.c.latest_ts),
        )
        .filter(User.last_login >= since, User.deleted_at == None)
    )
    if researcher_id:
        active_users_q_base = active_users_q_base.filter(User.user_id == uuid_to_bin(researcher_id))
    active_users_q = active_users_q_base.order_by(User.last_login.desc()).limit(50).all()

    # ── Financial summary ─────────────────────────────────────────────
    total_paid = inv_base.with_entities(func.sum(Invoice.total_bounty_amount)).scalar() or 0
    from app.models.finance import Bounty_Payout
    platform_fees_q = db.query(func.sum(Bounty_Payout.platform_fee))
    if organization_id:
        platform_fees_q = platform_fees_q.join(Bug, Bounty_Payout.bug_id == Bug.bug_id).join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id).join(Program, Vulnerability_Report.program_id == Program.program_id).filter(
            Program.organization_id == uuid_to_bin(organization_id)
        )
    if researcher_id:
        platform_fees_q = platform_fees_q.join(Bug, Bounty_Payout.bug_id == Bug.bug_id).join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id).filter(
            Vulnerability_Report.researcher_id == uuid_to_bin(researcher_id)
        )
    platform_fees = platform_fees_q.scalar() or 0
    pending_w = (
        db.query(func.count())
        .select_from(Withdrawal)
        .filter(Withdrawal.status == WithdrawalStatus.PENDING)
        .scalar() or 0
    )

    # Calculate site income trend (platform fees collected per day)
    from app.models.finance import Bounty_Payout
    from app.models.user import User as UserModel, Researcher

    income_trend_q = (
        db.query(
            cast(Bounty_Payout.created_at, Date).label("date"),
            func.sum(Bounty_Payout.platform_fee).label("amount"),
        )
        .filter(Bounty_Payout.created_at >= since)
    )
    if organization_id:
        income_trend_q = income_trend_q.join(Bug, Bounty_Payout.bug_id == Bug.bug_id).join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id).join(Program, Vulnerability_Report.program_id == Program.program_id).filter(
            Program.organization_id == uuid_to_bin(organization_id)
        )
    if researcher_id:
        income_trend_q = income_trend_q.join(Bug, Bounty_Payout.bug_id == Bug.bug_id).join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id).filter(
            Vulnerability_Report.researcher_id == uuid_to_bin(researcher_id)
        )
    income_trend_data = (
        income_trend_q.group_by(cast(Bounty_Payout.created_at, Date))
        .order_by(cast(Bounty_Payout.created_at, Date))
        .all()
    )

    # Get recent bounty payouts with platform fee detail
    payout_q = (
        db.query(
            Bounty_Payout,
            Bug.final_severity,
            Vulnerability_Report.title.label("report_title"),
            UserModel.full_name.label("researcher_name")
        )
        .join(Bug, Bounty_Payout.bug_id == Bug.bug_id)
        .join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id)
        .join(Researcher, Bounty_Payout.researcher_id == Researcher.researcher_id)
        .join(UserModel, Researcher.user_id == UserModel.user_id)
    )
    if organization_id:
        payout_q = payout_q.join(Program, Vulnerability_Report.program_id == Program.program_id).filter(
            Program.organization_id == uuid_to_bin(organization_id)
        )
    if researcher_id:
        payout_q = payout_q.filter(Vulnerability_Report.researcher_id == uuid_to_bin(researcher_id))

    recent_payouts = payout_q.order_by(Bounty_Payout.created_at.desc()).limit(15).all()

    return {
        "reports_over_time": [
            {"date": str(r.date), "count": r.count} for r in reports_over_time
        ],
        "bug_severity_distribution": [
            {"severity": str(r.severity), "count": r.count} for r in severity_dist
        ],
        "user_registration_trend": [
            {"date": str(r.date), "count": r.count} for r in user_reg_trend
        ],
        "bounty_trend": [
            {"date": str(r.date), "amount": float(r.amount or 0)} for r in bounty_trend
        ],
        "income_trend": [
            {"date": str(r.date), "amount": float(r.amount or 0)} for r in income_trend_data
        ],
        "recent_payouts": [
            {
                "payout_id": bin_to_uuid(p.Bounty_Payout.payout_id),
                "report_title": p.report_title,
                "researcher_name": p.researcher_name,
                "researcher_amount": float(p.Bounty_Payout.researcher_amount),
                "platform_fee": float(p.Bounty_Payout.platform_fee),
                "currency": p.Bounty_Payout.currency,
                "severity": str(p.final_severity).split('.').pop().upper() if p.final_severity else 'NONE',
                "created_at": p.Bounty_Payout.created_at,
            }
            for p in recent_payouts
        ],
        "user_type_distribution": [
            {"user_type": str(r.user_type), "count": r.count} for r in user_type_dist
        ],
        "program_status_distribution": [
            {"status": str(r.status), "count": r.count} for r in prog_status_dist
        ],
        "active_users": [
            {
                "user_id": bin_to_uuid(u.user_id),
                "full_name": u.full_name,
                "email": u.email,
                "user_type": str(u.user_type),
                "last_login": u.last_login,
                "last_action": action,
                "last_action_at": ts,
                "abuse_score": u.abuse_score,
                "is_active": u.is_active,
            }
            for u, action, ts in active_users_q
        ],
        "financial_summary": {
            "total_bounties_paid": float(total_paid),
            "platform_fees_collected": float(platform_fees),
            "pending_withdrawals_count": pending_w,
        },
        "triage_performance": _get_triage_performance(db, since, organization_id, researcher_id),
        "kyc_analytics": _get_kyc_analytics(db),
        "program_health": _get_program_health(db, organization_id),
    }


# ── Analytics helpers ──────────────────────────────────────────────────────

def _get_triage_performance(db: Session, since, organization_id=None, researcher_id=None):
    from app.models.triage import Triage, TriageDecision, TriageReviewStatus
    from app.models.program import Program

    triage_q = db.query(Triage).join(Bug, Triage.bug_id == Bug.bug_id).join(
        Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id
    )
    if organization_id:
        triage_q = triage_q.join(Program, Vulnerability_Report.program_id == Program.program_id).filter(
            Program.organization_id == uuid_to_bin(organization_id)
        )
    if researcher_id:
        triage_q = triage_q.filter(Vulnerability_Report.researcher_id == uuid_to_bin(researcher_id))

    completed = triage_q.filter(Triage.review_status == TriageReviewStatus.COMPLETED).all()
    pending_q = triage_q.filter(Triage.review_status == TriageReviewStatus.PENDING).count()
    since_naive = since.replace(tzinfo=None) if since.tzinfo else since
    resolved = [t for t in completed if t.reviewed_at and t.created_at and t.reviewed_at >= since_naive]
    avg_hours = 0.0
    if resolved:
        total_s = sum((t.reviewed_at - t.created_at).total_seconds() for t in resolved)
        avg_hours = round(total_s / len(resolved) / 3600, 2)
    accepted = [t for t in completed if t.triage_decision == TriageDecision.ACCEPTED]
    acceptance_rate = round(len(accepted) / len(completed) * 100, 1) if completed else 0.0
    return {
        "avg_resolution_hours": avg_hours,
        "acceptance_rate": acceptance_rate,
        "ai_accuracy_rate": 0.0,
        "pending_queue_size": pending_q,
        "resolved_last_period": len(resolved),
    }


def _get_kyc_analytics(db: Session):
    from app.models.kyc import KYCVerificationReport
    from sqlalchemy import case
    rows = db.query(KYCVerificationReport).all()
    submitted = len(rows)
    approved = sum(1 for r in rows if str(r.overall_status) == "APPROVED")
    rejected = sum(1 for r in rows if str(r.overall_status) == "REJECTED")
    processing = sum(1 for r in rows if str(r.overall_status) == "PROCESSING")
    approval_rate = round(approved / submitted * 100, 1) if submitted else 0.0
    confidences = [r.face_match_confidence for r in rows if r.face_match_confidence is not None and str(r.overall_status) == "APPROVED"]
    avg_face = round(sum(confidences) / len(confidences), 3) if confidences else 0.0
    return {
        "submitted": submitted,
        "approved": approved,
        "rejected": rejected,
        "processing": processing,
        "approval_rate": approval_rate,
        "avg_face_match": avg_face,
    }


def _get_program_health(db: Session, organization_id=None):
    from app.models.program import Program, ProgramStatus
    from datetime import date, timedelta
    today = datetime.now(timezone.utc).date()
    cutoff_30d = datetime.utcnow() - timedelta(days=30)
    cutoff_7d = today + timedelta(days=7)

    prog_q = db.query(Program).filter(Program.status == ProgramStatus.PUBLISHED)
    if organization_id:
        prog_q = prog_q.filter(Program.organization_id == uuid_to_bin(organization_id))
    published = prog_q.all()

    stale = []
    for p in published:
        latest = db.query(func.max(Vulnerability_Report.created_at)).filter(
            Vulnerability_Report.program_id == p.program_id
        ).scalar()
        if latest is None or latest < cutoff_30d:
            org = db.query(
                __import__('app.models.org', fromlist=['Organization']).Organization
            ).filter_by(organization_id=p.organization_id).first()
            stale.append({
                "program_id": bin_to_uuid(p.program_id),
                "title": p.title,
                "last_activity": str(latest) if latest else None,
                "org_name": org.name if org else None,
            })

    expiring = []
    for p in published:
        if p.end_date and p.end_date <= cutoff_7d:
            expiring.append({
                "program_id": bin_to_uuid(p.program_id),
                "title": p.title,
                "end_date": str(p.end_date),
            })

    no_researchers = []
    for p in published:
        count = db.query(func.count()).select_from(Vulnerability_Report).filter(
            Vulnerability_Report.program_id == p.program_id
        ).scalar() or 0
        if count == 0:
            no_researchers.append({
                "program_id": bin_to_uuid(p.program_id),
                "title": p.title,
            })

    return {
        "stale_programs": stale,
        "expiring_soon": expiring,
        "no_researchers": no_researchers,
    }


# ── A1: Report Management ──────────────────────────────────────────────────

class ReportStatusOverrideRequest(BaseModel):
    status: str
    reason: Optional[str] = None


@router.get("/reports")
def admin_list_reports(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    severity: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.user import Researcher
    from app.models.program import Program
    from app.models.triage import Triage

    query = (
        db.query(Vulnerability_Report, Researcher, Program, User)
        .join(Researcher, Vulnerability_Report.researcher_id == Researcher.researcher_id)
        .join(User, Researcher.user_id == User.user_id)
        .join(Program, Vulnerability_Report.program_id == Program.program_id)
    )
    if status:
        query = query.filter(Vulnerability_Report.status == status)
    if search:
        query = query.filter(
            Vulnerability_Report.title.ilike(f"%{search}%")
            | Program.title.ilike(f"%{search}%")
            | User.full_name.ilike(f"%{search}%")
            | User.username.ilike(f"%{search}%")
        )

    rows = query.order_by(Vulnerability_Report.created_at.desc()).all()
    if search:
        rows = fuzzy_filter_items(
            rows,
            search,
            lambda row: [
                row[0].title,
                row[2].title,
                row[3].full_name,
                row[3].username,
                row[3].email,
                row[1].expertise_area,
                [[
                    bug.bug_title,
                    bug.bug_type,
                    bug.bug_summary,
                    bug.asset_identifier,
                    bug.asset_domain,
                    bug.endpoint_url,
                ]
                for bug in db.query(Bug).filter(Bug.report_id == row[0].report_id).all()],
            ],
        )

    items = []
    for report, researcher, program, researcher_user in rows:
        bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
        if severity:
            has_sev = any(str(b.final_severity) == severity or str(b.reported_severity) == severity for b in bugs)
            if not has_sev:
                continue
        triage = db.query(Triage).join(Bug, Triage.bug_id == Bug.bug_id).filter(
            Bug.report_id == report.report_id
        ).first()
        items.append({
            "report_id": bin_to_uuid(report.report_id),
            "title": report.title,
            "status": str(report.status),
            "is_locked": report.is_locked,
            "researcher_name": researcher_user.full_name if researcher_user else (researcher_user.username if researcher_user else "Unknown"),
            "researcher_alias": researcher_user.username if researcher_user else "Unknown",
            "program_id": bin_to_uuid(program.program_id),
            "program_title": program.title,
            "total_bugs": report.total_bugs_submitted,
            "created_at": report.created_at,
            "submitted_at": report.submitted_at,
            "triage_decision": str(triage.triage_decision) if triage and triage.triage_decision else None,
        })

    total = len(items)
    items = items[(page - 1) * page_size: page * page_size]

    return {"items": items, "total": total, "page": page, "page_size": page_size,
            "pages": (total + page_size - 1) // page_size}


@router.patch("/reports/{report_id}/status")
def admin_set_report_status(
    report_id: str,
    body: ReportStatusOverrideRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.utils.audit import write_audit

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    old_status = str(report.status)
    report.status = body.status
    db.commit()

    write_audit(db, "ADMIN_REPORT_STATUS_OVERRIDE", str(bin_to_uuid(current_user.user_id)),
                "vulnerability_report", report_id,
                old_payload={"status": old_status},
                new_payload={"status": body.status, "reason": body.reason})
    db.commit()
    return {"message": "Report status updated", "status": body.status}


# ── A2: Organization Management ────────────────────────────────────────────

@router.get("/organizations")
def admin_list_organizations(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    verified_status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.org import Organization
    from app.models.program import Program

    query = db.query(Organization, User).join(User, Organization.owner_id == User.user_id)
    if verified_status:
        from app.models.org import OrgVerifiedStatus
        try:
            query = query.filter(Organization.verified_status == OrgVerifiedStatus(verified_status))
        except ValueError:
            raise HTTPException(400, f"Invalid verified_status: {verified_status}")
    if search:
        query = query.filter(
            Organization.name.ilike(f"%{search}%")
            | User.email.ilike(f"%{search}%")
            | User.full_name.ilike(f"%{search}%")
            | Organization.industry.ilike(f"%{search}%")
            | Organization.country.ilike(f"%{search}%")
        )

    ordered_rows = query.order_by(Organization.created_at.desc()).all()
    if search:
        rows = fuzzy_filter_items(
            ordered_rows,
            search,
            lambda row: [row[0].name, row[0].industry, row[0].country, row[1].email, row[1].full_name],
        )
    else:
        rows = ordered_rows

    total = len(rows)
    rows = rows[(page - 1) * page_size: page * page_size]

    items = []
    for org, owner in rows:
        prog_count = db.query(func.count()).select_from(Program).filter(
            Program.organization_id == org.organization_id
        ).scalar() or 0
        items.append({
            "org_id": bin_to_uuid(org.organization_id),
            "name": org.name,
            "verified_status": str(org.verified_status),
            "owner_email": owner.email,
            "owner_name": owner.full_name,
            "industry": org.industry,
            "country": org.country,
            "logo_url": org.logo_url,
            "program_count": prog_count,
            "created_at": org.created_at,
        })

    from app.models.org import OrgVerifiedStatus
    total_count = db.query(func.count(Organization.organization_id)).scalar() or 0
    submitted_count = db.query(func.count(Organization.organization_id)).filter(Organization.verified_status == OrgVerifiedStatus.SUBMITTED).scalar() or 0
    verified_count = db.query(func.count(Organization.organization_id)).filter(Organization.verified_status == OrgVerifiedStatus.VERIFIED).scalar() or 0

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
        "stats": {
            "total": total_count,
            "submitted": submitted_count,
            "verified": verified_count,
        }
    }


# ── A3: Financial Overview ─────────────────────────────────────────────────

class WithdrawalStatusRequest(BaseModel):
    approved: bool
    reason: Optional[str] = None


@router.get("/finance")
def admin_finance_overview(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    period: int = Query(30, ge=1, le=365),
    status: Optional[str] = None,
    organization_id: Optional[str] = Query(None),
    researcher_id: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.finance import Invoice, InvoiceStatus, Ledger_Entry, Wallet
    from app.models.withdrawal import Withdrawal, WithdrawalStatus
    from app.models.org import Organization
    from app.models.program import Program
    from app.models.user import Researcher

    since = datetime.now(timezone.utc) - timedelta(days=period)

    # Base invoice query with filters
    inv_base = db.query(Invoice).filter(Invoice.status == InvoiceStatus.PAID)
    if organization_id:
        inv_base = inv_base.filter(Invoice.organization_id == uuid_to_bin(organization_id))
    if researcher_id:
        inv_base = inv_base.filter(Invoice.researcher_id == uuid_to_bin(researcher_id))

    # Summary
    total_revenue = inv_base.with_entities(func.sum(Invoice.total_bounty_amount)).scalar() or 0
    from app.models.finance import Bounty_Payout
    from app.models.report import Bug, Vulnerability_Report
    from app.models.program import Program

    platform_fees_q = db.query(func.sum(Bounty_Payout.platform_fee))
    if organization_id:
        platform_fees_q = platform_fees_q.join(Bug, Bounty_Payout.bug_id == Bug.bug_id).join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id).join(Program, Vulnerability_Report.program_id == Program.program_id).filter(
            Program.organization_id == uuid_to_bin(organization_id)
        )
    if researcher_id:
        platform_fees_q = platform_fees_q.join(Bug, Bounty_Payout.bug_id == Bug.bug_id).join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id).filter(
            Vulnerability_Report.researcher_id == uuid_to_bin(researcher_id)
        )
    platform_fees = platform_fees_q.scalar() or 0
    pending_w_amount = db.query(func.sum(Withdrawal.amount)).filter(
        Withdrawal.status == WithdrawalStatus.PENDING
    ).scalar() or 0
    active_wallets = db.query(func.count()).select_from(Wallet).filter(
        Wallet.is_active == True
    ).scalar() or 0

    # Invoices
    inv_q = (
        db.query(Invoice, Organization, Program)
        .join(Organization, Invoice.organization_id == Organization.organization_id)
        .join(Program, Invoice.program_id == Program.program_id)
        .filter(Invoice.issued_at >= since)
    )
    if status:
        inv_q = inv_q.filter(Invoice.status == status)
    if organization_id:
        inv_q = inv_q.filter(Invoice.organization_id == uuid_to_bin(organization_id))
    if researcher_id:
        inv_q = inv_q.filter(Invoice.researcher_id == uuid_to_bin(researcher_id))
    total_inv = inv_q.count()
    invoices = inv_q.order_by(Invoice.issued_at.desc()).offset(
        (page - 1) * page_size
    ).limit(page_size).all()

    # Withdrawals
    with_q = db.query(Withdrawal)
    if status:
        with_q = with_q.filter(Withdrawal.status == status)
    total_with = with_q.count()
    withdrawals_rows = with_q.order_by(Withdrawal.created_at.desc()).offset(
        (page - 1) * page_size
    ).limit(page_size).all()

    # Top orgs by bounty
    top_orgs_q = (
        db.query(Organization.name, func.sum(Invoice.total_bounty_amount).label("total"))
        .join(Invoice, Invoice.organization_id == Organization.organization_id)
        .filter(Invoice.status == InvoiceStatus.PAID)
    )
    if researcher_id:
        top_orgs_q = top_orgs_q.filter(Invoice.researcher_id == uuid_to_bin(researcher_id))
    top_orgs = (
        top_orgs_q.group_by(Organization.organization_id, Organization.name)
        .order_by(func.sum(Invoice.total_bounty_amount).desc())
        .limit(5).all()
    )

    # Top researchers by earned
    top_res_q = (
        db.query(User.username, func.sum(Invoice.researcher_bounty_amount).label("total"))
        .join(Researcher, Researcher.user_id == User.user_id)
        .join(Invoice, Invoice.researcher_id == Researcher.researcher_id)
        .filter(Invoice.status == InvoiceStatus.PAID)
    )
    if organization_id:
        top_res_q = top_res_q.filter(Invoice.organization_id == uuid_to_bin(organization_id))
    top_researchers = (
        top_res_q.group_by(User.username)
        .order_by(func.sum(Invoice.researcher_bounty_amount).desc())
        .limit(5).all()
    )

    # Build withdrawal list with researcher info
    withdrawal_items = []
    for w in withdrawals_rows:
        wallet = db.query(Wallet).filter(Wallet.wallet_id == w.wallet_id).first()
        researcher_name = None
        if wallet and wallet.user_id:
            r_user = db.query(User).filter(User.user_id == wallet.user_id).first()
            if r_user:
                researcher_name = r_user.username
        withdrawal_items.append({
            "withdrawal_id": bin_to_uuid(w.withdrawal_id),
            "researcher_name": researcher_name,
            "amount": float(w.amount),
            "currency": w.currency,
            "status": str(w.status),
            "method": str(w.method),
            "created_at": w.created_at,
        })

    return {
        "summary": {
            "total_revenue": float(total_revenue),
            "pending_withdrawals_amount": float(pending_w_amount),
            "platform_fees": float(platform_fees),
            "active_wallets": active_wallets,
        },
        "invoices": {
            "items": [
                {
                    "invoice_id": bin_to_uuid(inv.invoice_id),
                    "org_name": org.name,
                    "program_title": prog.title,
                    "amount": float(inv.total_bounty_amount),
                    "status": str(inv.status),
                    "issued_at": inv.issued_at,
                    "paid_at": inv.paid_at,
                }
                for inv, org, prog in invoices
            ],
            "total": total_inv,
        },
        "withdrawals": {
            "items": withdrawal_items,
            "total": total_with,
        },
        "top_orgs": [{"org_name": name, "total_paid": float(total or 0)} for name, total in top_orgs],
        "top_researchers": [{"alias": alias, "total_earned": float(total or 0)} for alias, total in top_researchers],
    }


@router.patch("/withdrawals/{withdrawal_id}/status")
def admin_set_withdrawal_status(
    withdrawal_id: str,
    body: WithdrawalStatusRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.withdrawal import Withdrawal, WithdrawalStatus
    from app.utils.audit import write_audit

    w = db.query(Withdrawal).filter(
        Withdrawal.withdrawal_id == uuid_to_bin(withdrawal_id)
    ).first()
    if not w:
        raise HTTPException(404, "Withdrawal not found")
    if w.status != WithdrawalStatus.PENDING:
        raise HTTPException(400, "Only PENDING withdrawals can be actioned")

    old_status = str(w.status)
    w.status = WithdrawalStatus.COMPLETED if body.approved else WithdrawalStatus.CANCELLED
    w.processed_at = datetime.now(timezone.utc)
    db.commit()

    action = "WITHDRAWAL_APPROVED" if body.approved else "WITHDRAWAL_REJECTED"
    write_audit(db, action, str(bin_to_uuid(current_user.user_id)),
                "withdrawal", withdrawal_id,
                old_payload={"status": old_status},
                new_payload={"status": str(w.status), "reason": body.reason})
    db.commit()
    return {"message": f"Withdrawal {'approved' if body.approved else 'rejected'}", "status": str(w.status)}


# ── A8: Abuse Score Management ─────────────────────────────────────────────

class AbuseScoreRequest(BaseModel):
    delta: int
    reason: str


@router.get("/users/high-risk")
def get_high_risk_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)

    query = db.query(User).filter(
        User.abuse_score > 40, User.deleted_at == None
    ).order_by(User.abuse_score.desc())
    total = query.count()
    users = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [
            {
                "user_id": bin_to_uuid(u.user_id),
                "full_name": u.full_name,
                "email": u.email,
                "username": u.username,
                "user_type": str(u.user_type),
                "abuse_score": u.abuse_score,
                "is_active": u.is_active,
                "last_login": u.last_login,
            }
            for u in users
        ],
        "total": total, "page": page, "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.patch("/users/{user_id}/abuse-score")
def adjust_abuse_score(
    user_id: str,
    body: AbuseScoreRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.meta import Abuse_Score
    from app.utils.audit import write_audit

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id), User.deleted_at == None
    ).first()
    if not target:
        raise HTTPException(404, "User not found")

    old_score = target.abuse_score
    target.abuse_score = max(0, target.abuse_score + body.delta)

    abuse_row = db.query(Abuse_Score).filter(Abuse_Score.user_id == target.user_id).first()
    if abuse_row:
        abuse_row.score = target.abuse_score
        abuse_row.reason = body.reason
        abuse_row.updated_at = datetime.now(timezone.utc)
    else:
        db.add(Abuse_Score(
            user_id=target.user_id,
            score=target.abuse_score,
            reason=body.reason,
            updated_at=datetime.now(timezone.utc),
        ))
    db.commit()

    write_audit(db, "ABUSE_SCORE_ADJUSTED", str(bin_to_uuid(current_user.user_id)),
                "user", user_id,
                old_payload={"abuse_score": old_score},
                new_payload={"abuse_score": target.abuse_score, "delta": body.delta, "reason": body.reason})
    db.commit()
    return {"message": "Abuse score updated", "abuse_score": target.abuse_score}


# ── A5: Rate Limit / Abuse Management ────────────────────────────────────────

@router.get("/abuse-scores")
def list_abuse_scores(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    min_score: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """[Admin] Paginated list of users with abuse_score above min_score, sorted DESC."""
    _require_admin(current_user)

    query = db.query(User).filter(
        User.abuse_score > min_score,
        User.deleted_at == None,
    ).order_by(User.abuse_score.desc())

    total = query.count()
    users = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [
            {
                "user_id": bin_to_uuid(u.user_id),
                "username": u.username,
                "email": u.email,
                "abuse_score": u.abuse_score,
                "is_active": u.is_active,
                "created_at": u.created_at,
            }
            for u in users
        ],
        "total": total, "page": page, "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


class BanUserRequest(BaseModel):
    reason: str


@router.post("/users/{user_id}/ban")
def ban_user(
    user_id: str,
    body: BanUserRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """[Admin] Ban (deactivate) a user account."""
    _require_admin(current_user)
    from app.utils.audit import write_audit

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id),
        User.deleted_at == None,
    ).first()
    if not target:
        raise HTTPException(404, "User not found")
    if target.user_id == current_user.user_id:
        raise HTTPException(400, "Cannot ban yourself")

    old_status = target.is_active
    target.is_active = False
    db.commit()

    write_audit(db, "USER_BANNED", str(bin_to_uuid(current_user.user_id)),
                "user", user_id,
                old_payload={"is_active": old_status},
                new_payload={"is_active": False, "reason": body.reason})
    db.commit()
    return {"message": "User banned", "user_id": user_id, "is_active": False}


@router.post("/users/{user_id}/unban")
def unban_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """[Admin] Unban (reactivate) a user account."""
    _require_admin(current_user)
    from app.utils.audit import write_audit

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id),
        User.deleted_at == None,
    ).first()
    if not target:
        raise HTTPException(404, "User not found")

    old_status = target.is_active
    target.is_active = True
    db.commit()

    write_audit(db, "USER_UNBANNED", str(bin_to_uuid(current_user.user_id)),
                "user", user_id,
                old_payload={"is_active": old_status},
                new_payload={"is_active": True})
    db.commit()
    return {"message": "User unbanned", "user_id": user_id, "is_active": True}


class SuspendUserRequest(BaseModel):
    reason: str
    duration_hours: int = 24


@router.post("/users/{user_id}/suspend")
def suspend_user(
    user_id: str,
    body: SuspendUserRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """[Admin] Temporarily suspend a user account."""
    _require_admin(current_user)
    from datetime import datetime, timezone, timedelta
    from app.utils.audit import write_audit

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id),
        User.deleted_at == None,
    ).first()
    if not target:
        raise HTTPException(404, "User not found")
    if target.user_id == current_user.user_id:
        raise HTTPException(400, "Cannot suspend yourself")

    target.suspended_until = datetime.now(timezone.utc) + timedelta(hours=body.duration_hours)
    db.commit()

    write_audit(db, "USER_SUSPENDED", str(bin_to_uuid(current_user.user_id)),
                "user", user_id,
                new_payload={"suspended_until": target.suspended_until.isoformat(), "reason": body.reason})
    db.commit()
    return {"message": "User suspended", "user_id": user_id, "suspended_until": target.suspended_until.isoformat()}


# ── A5: Notification Center ────────────────────────────────────────────────

class NotifyRequest(BaseModel):
    target: str  # ALL, RESEARCHER, ORG_MEMBER, STAFF, SPECIFIC_USER
    subject: str
    message: str
    channel: str  # EMAIL, IN_APP
    user_email: Optional[str] = None


@router.post("/notify")
def send_platform_notification(
    body: NotifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.tasks.email_tasks import send_platform_announcement
    from app.utils.audit import write_audit

    if body.target == "ALL":
        users = db.query(User).filter(User.is_active == True, User.deleted_at == None).all()
    elif body.target in ("RESEARCHER", "ORG_MEMBER", "STAFF"):
        users = db.query(User).filter(
            User.user_type == body.target, User.is_active == True, User.deleted_at == None
        ).all()
    elif body.target == "SPECIFIC_USER" and body.user_email:
        users = db.query(User).filter(
            User.email == body.user_email, User.deleted_at == None
        ).all()
        if not users:
            raise HTTPException(404, "User with given email not found")
    else:
        raise HTTPException(400, "Invalid target or missing user_email")

    if not users:
        raise HTTPException(400, "No valid recipients found")

    for u in users:
        send_platform_announcement.delay(
            u.email, body.subject, body.message, body.channel
        )

    write_audit(db, "ADMIN_NOTIFICATION", str(bin_to_uuid(current_user.user_id)),
                "platform", None,
                new_payload={"target": body.target, "subject": body.subject, "channel": body.channel,
                             "recipient_count": len(users)})
    db.commit()
    return {"message": f"Notification queued for {len(users)} users"}


# ── B1: Edit Permission Requests ───────────────────────────────────────────

class EditRequestReviewRequest(BaseModel):
    approved: bool
    admin_note: Optional[str] = None


@router.get("/edit-requests")
def list_edit_requests(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.triage import EditPermissionRequest, EditPermissionStatus
    from app.models.user import Researcher

    query = db.query(EditPermissionRequest, Researcher, Vulnerability_Report).join(
        Researcher, EditPermissionRequest.researcher_id == Researcher.researcher_id
    ).join(
        Vulnerability_Report, EditPermissionRequest.report_id == Vulnerability_Report.report_id
    )
    if status:
        query = query.filter(EditPermissionRequest.status == status)

    total = query.count()
    rows = query.order_by(EditPermissionRequest.created_at.desc()).offset(
        (page - 1) * page_size
    ).limit(page_size).all()

    items = []
    for req, researcher, report in rows:
        researcher_user = db.query(User).filter(User.user_id == researcher.user_id).first()
        items.append({
            "request_id": bin_to_uuid(req.request_id),
            "report_id": bin_to_uuid(req.report_id),
            "report_title": report.title,
            "researcher_name": researcher_user.full_name if researcher_user else researcher.alias,
            "researcher_alias": researcher.alias,
            "status": str(req.status),
            "reason": req.reason,
            "admin_note": req.admin_note,
            "created_at": req.created_at,
            "reviewed_at": req.reviewed_at,
        })

    return {"items": items, "total": total, "page": page, "page_size": page_size,
            "pages": (total + page_size - 1) // page_size}


@router.patch("/edit-requests/{request_id}")
def review_edit_request(
    request_id: str,
    body: EditRequestReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.triage import EditPermissionRequest, EditPermissionStatus
    from app.models.user import Researcher
    from app.utils.audit import write_audit

    req = db.query(EditPermissionRequest).filter(
        EditPermissionRequest.request_id == uuid_to_bin(request_id)
    ).first()
    if not req:
        raise HTTPException(404, "Request not found")
    if str(req.status) != "PENDING":
        raise HTTPException(400, "Request already reviewed")

    req.status = EditPermissionStatus.APPROVED if body.approved else EditPermissionStatus.REJECTED
    req.admin_note = body.admin_note
    req.reviewed_by = current_user.user_id
    req.reviewed_at = datetime.now(timezone.utc)

    if body.approved:
        report = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.report_id == req.report_id
        ).first()
        if report:
            report.is_locked = False

    db.commit()

    # Notify researcher
    researcher = db.query(Researcher).filter(
        Researcher.researcher_id == req.researcher_id
    ).first()
    if researcher:
        researcher_user = db.query(User).filter(User.user_id == researcher.user_id).first()
        if researcher_user:
            report = db.query(Vulnerability_Report).filter(
                Vulnerability_Report.report_id == req.report_id
            ).first()
            from app.tasks.email_tasks import send_edit_permission_result
            send_edit_permission_result.delay(
                researcher_user.email,
                report.title if report else "your report",
                body.approved,
                body.admin_note or "",
            )

    action = "EDIT_REQUEST_APPROVED" if body.approved else "EDIT_REQUEST_REJECTED"
    write_audit(db, action, str(bin_to_uuid(current_user.user_id)),
                "edit_permission_request", request_id,
                new_payload={"approved": body.approved, "admin_note": body.admin_note})
    db.commit()
    return {"message": f"Edit request {'approved' if body.approved else 'rejected'}"}


# ── B3: AI Verification Management ────────────────────────────────────────

class AIVerificationReviewRequest(BaseModel):
    approved: bool
    note: Optional[str] = None


@router.get("/ai-verifications")
def list_ai_verifications(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type not in [UserType.ADMIN, UserType.STAFF]:
        raise HTTPException(403, "Access denied: Staff or Admin only")
    from app.models.triage import CypherAIVerification
    from app.models.program import Program

    query = db.query(CypherAIVerification, Bug, User).join(
        Bug, CypherAIVerification.bug_id == Bug.bug_id
    ).join(User, CypherAIVerification.requested_by_staff_id == User.user_id)

    total = query.count()
    rows = query.order_by(CypherAIVerification.created_at.desc()).offset(
        (page - 1) * page_size
    ).limit(page_size).all()

    items = []
    for v, bug, staff_user in rows:
        report = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.report_id == bug.report_id
        ).first()
        program = None
        if report:
            from app.models.program import Program
            program = db.query(Program).filter(Program.program_id == report.program_id).first()
        items.append({
            "verification_id": bin_to_uuid(v.verification_id),
            "bug_id": bin_to_uuid(v.bug_id),
            "bug_title": bug.bug_title,
            "program_title": program.title if program else None,
            "staff_name": staff_user.full_name,
            "status": str(v.status),
            "result": str(v.result) if v.result else None,
            "result_response_snippet": v.result_response_snippet,
            "error_message": v.error_message,
            "created_at": v.created_at,
            "approved_at": v.approved_at,
            "completed_at": v.completed_at,
        })

    return {"items": items, "total": total, "page": page, "page_size": page_size,
            "pages": (total + page_size - 1) // page_size}


@router.patch("/ai-verifications/{verification_id}")
def review_ai_verification(
    verification_id: str,
    body: AIVerificationReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.triage import CypherAIVerification, AIVerificationStatus
    from app.utils.audit import write_audit
    from app.config import settings

    v = db.query(CypherAIVerification).filter(
        CypherAIVerification.verification_id == uuid_to_bin(verification_id)
    ).first()
    if not v:
        raise HTTPException(404, "Verification not found")
    if str(v.status) != "PENDING_ADMIN_APPROVAL":
        raise HTTPException(400, "Verification already actioned")

    if body.approved:
        v.status = AIVerificationStatus.APPROVED
        v.approved_by_admin_id = current_user.user_id
        v.approved_at = datetime.now(timezone.utc)
        db.commit()
        from app.tasks.finance_tasks import execute_cypher_ai_verification
        execute_cypher_ai_verification.delay(verification_id, settings.DATABASE_URL)
        action = "AI_VERIFY_APPROVED"
    else:
        v.status = AIVerificationStatus.REJECTED
        db.commit()
        action = "AI_VERIFY_REJECTED"

    write_audit(db, action, str(bin_to_uuid(current_user.user_id)),
                "cypher_ai_verification", verification_id,
                new_payload={"approved": body.approved, "note": body.note})
    db.commit()
    return {"message": f"AI verification {'approved' if body.approved else 'rejected'}"}


# ── Support: User Detail & Admin Actions ──────────────────────────────────

class ChangeEmailRequest(BaseModel):
    new_email: str
    reason: str


@router.get("/users/{user_id}/detail")
def get_user_detail(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id), User.deleted_at == None
    ).first()
    if not target:
        raise HTTPException(404, "User not found")

    recent_logs = (
        db.query(Audit_Log)
        .filter(Audit_Log.user_id == target.user_id)
        .order_by(Audit_Log.timestamp.desc())
        .limit(10).all()
    )

    from app.models.kyc import KYCVerificationReport
    kyc_report = db.query(KYCVerificationReport).filter(
        KYCVerificationReport.user_id == target.user_id
    ).order_by(KYCVerificationReport.submitted_at.desc()).first()
    
    kyc_status = kyc_report.overall_status.name if kyc_report else "NOT_SUBMITTED"

    return {
        "user_id": bin_to_uuid(target.user_id),
        "full_name": target.full_name,
        "email": target.email,
        "phone_number": target.phone_number,
        "username": target.username,
        "user_type": str(target.user_type),
        "is_active": target.is_active,
        "is_verified": target.is_verified,
        "phone_verified": target.phone_verified,
        "mfa_enabled": target.mfa_enabled,
        "kyc_status": kyc_status,
        "abuse_score": target.abuse_score,
        "created_at": target.created_at,
        "last_login": target.last_login,
        "recent_activity": [
            {
                "action": l.action,
                "target_entity": l.target_entity,
                "ip_address": l.ip_address,
                "timestamp": l.timestamp,
            }
            for l in recent_logs
        ],
    }


@router.post("/users/{user_id}/send-password-reset")
def admin_send_password_reset(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.utils.audit import write_audit
    import secrets

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id), User.deleted_at == None
    ).first()
    if not target:
        raise HTTPException(404, "User not found")

    token = secrets.token_urlsafe(32)
    from app.tasks.email_tasks import send_password_reset_email
    send_password_reset_email.delay(target.email, token)

    write_audit(db, "ADMIN_PASSWORD_RESET_SENT", str(bin_to_uuid(current_user.user_id)),
                "user", user_id,
                new_payload={"email": target.email})
    db.commit()
    return {"message": "Password reset email queued"}


@router.post("/users/{user_id}/verify-email")
def admin_verify_email(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.utils.audit import write_audit

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id), User.deleted_at == None
    ).first()
    if not target:
        raise HTTPException(404, "User not found")

    target.is_verified = True
    db.commit()

    write_audit(db, "ADMIN_EMAIL_MANUALLY_VERIFIED", str(bin_to_uuid(current_user.user_id)),
                "user", user_id,
                new_payload={"email": target.email, "is_verified": True})
    db.commit()
    return {"message": "Email manually verified"}


@router.patch("/users/{user_id}/email")
def admin_change_email(
    user_id: str,
    body: ChangeEmailRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.utils.audit import write_audit

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id), User.deleted_at == None
    ).first()
    if not target:
        raise HTTPException(404, "User not found")

    existing = db.query(User).filter(User.email == body.new_email).first()
    if existing:
        raise HTTPException(409, "Email already in use")

    old_email = target.email
    target.email = body.new_email
    target.is_verified = False
    db.commit()

    import secrets
    token = secrets.token_urlsafe(32)
    from app.tasks.email_tasks import send_verification_email
    send_verification_email.delay(str(bin_to_uuid(target.user_id)), body.new_email, token)

    write_audit(db, "ADMIN_EMAIL_CHANGED", str(bin_to_uuid(current_user.user_id)),
                "user", user_id,
                old_payload={"email": old_email},
                new_payload={"email": body.new_email, "reason": body.reason})
    db.commit()
    return {"message": "Email updated and verification sent"}


@router.post("/users/{user_id}/disable-mfa")
def admin_disable_mfa(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.utils.audit import write_audit

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id), User.deleted_at == None
    ).first()
    if not target:
        raise HTTPException(404, "User not found")

    target.mfa_enabled = False
    target.mfa_method = None
    target.totp_secret = None
    target.mfa_otp_attempts = 0
    target.mfa_otp_locked_until = None
    db.commit()

    write_audit(db, "ADMIN_MFA_DISABLED", str(bin_to_uuid(current_user.user_id)),
                "user", user_id,
                new_payload={"mfa_enabled": False})
    db.commit()
    return {"message": "MFA disabled"}


@router.delete("/users/{user_id}/kyc")
def admin_remove_kyc(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.kyc import KYCVerificationReport
    from app.models.user import Researcher
    from app.utils.audit import write_audit

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id), User.deleted_at == None
    ).first()
    if not target:
        raise HTTPException(404, "User not found")

    # Clear researcher KYC info
    researcher = db.query(Researcher).filter(Researcher.user_id == target.user_id).first()
    if researcher:
        researcher.date_of_birth = None
        researcher.nationality = None
        researcher.kyc_address = None
        researcher.id_number = None

    # Delete KYC reports
    db.query(KYCVerificationReport).filter(
        KYCVerificationReport.user_id == target.user_id
    ).delete()

    db.commit()

    write_audit(db, "ADMIN_KYC_REMOVED", str(bin_to_uuid(current_user.user_id)),
                "user", user_id, new_payload={})
    db.commit()
    return {"message": "KYC data removed"}


@router.delete("/users/{user_id}")
def admin_delete_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.utils.audit import write_audit

    target = db.query(User).filter(
        User.user_id == uuid_to_bin(user_id), User.deleted_at == None
    ).first()
    if not target:
        raise HTTPException(404, "User not found")

    if target.user_id == current_user.user_id:
        raise HTTPException(400, "Cannot delete yourself")

    target.deleted_at = datetime.now(timezone.utc)
    target.is_active = False
    db.commit()

    write_audit(db, "ADMIN_USER_DELETED", str(bin_to_uuid(current_user.user_id)),
                "user", user_id, new_payload={})
    db.commit()
    return {"message": "User soft-deleted"}


class HardDeleteUserRequest(BaseModel):
    confirmation: str


@router.post("/users/{user_id}/hard-delete")
def admin_hard_delete_user(
    user_id: str,
    body: HardDeleteUserRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.utils.audit import write_audit
    from app.utils.user_cleanup import hard_delete_user_data

    # 1. Enforce confirmation is "delete" (case insensitive and stripped)
    if not body.confirmation or body.confirmation.strip().lower() != "delete":
        raise HTTPException(400, "Confirmation word must be 'delete'")

    # 2. Query the user, ignoring deleted_at filter since they might be soft-deleted
    target = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
    if not target:
        raise HTTPException(404, "User not found")

    # 3. Prevent self-deletion
    if target.user_id == current_user.user_id:
        raise HTTPException(400, "Cannot delete yourself")

    # 4. Perform hard delete
    hard_delete_user_data(db, user_id)

    # 5. Log audit log
    write_audit(db, "ADMIN_USER_HARD_DELETED", str(bin_to_uuid(current_user.user_id)),
                "user", user_id, new_payload={})
    db.commit()

    return {"message": "User and all associated data permanently deleted"}


# ── Super Admin: Staff Management ──────────────────────────────────────────

from app.models.user import Admin, AdminLevel, Staff, StaffType

def _require_super_admin(user: User, db: Session):
    _require_admin(user)
    admin_record = db.query(Admin).filter(Admin.user_id == user.user_id).first()
    if not admin_record or admin_record.admin_level != AdminLevel.SUPER_ADMIN:
        raise HTTPException(403, "Super Admin only")

class CreateStaffRequest(BaseModel):
    email: str
    full_name: str
    password: str
    staff_type: StaffType

@router.get("/staff")
def admin_list_staff(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_super_admin(current_user, db)
    
    admins = db.query(Admin, User).join(User, Admin.user_id == User.user_id).all()
    staffs = db.query(Staff, User).join(User, Staff.user_id == User.user_id).all()

    admins_list = [
        {
            "admin_id": bin_to_uuid(a.admin_id),
            "user_id": bin_to_uuid(u.user_id),
            "full_name": u.full_name,
            "email": u.email,
            "admin_level": str(a.admin_level)
        } for a, u in admins
    ]

    staff_list = [
        {
            "staff_id": bin_to_uuid(s.staff_id),
            "user_id": bin_to_uuid(u.user_id),
            "full_name": u.full_name,
            "email": u.email,
            "staff_type": str(s.staff_type),
            "is_active": s.is_active
        } for s, u in staffs
    ]

    return {"admins": admins_list, "staff": staff_list}


@router.post("/staff")
def admin_create_staff(
    body: CreateStaffRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_super_admin(current_user, db)
    from app.utils.security import hash_password
    from app.utils.audit import write_audit
    from app.services.auth_service import generate_email_verify_token
    from app.routers.auth import _trigger_email_task
    
    existing = db.query(User).filter(User.email == body.email).first()
    if existing:
        raise HTTPException(409, "User email already in use")

    new_user = User(
        user_id=generate_uuid_bin(),
        email=body.email,
        password_hash=hash_password(body.password),
        full_name=body.full_name,
        username=body.email.split('@')[0] + "_" + str(datetime.now().timestamp()).split('.')[1],
        is_active=False,
        is_verified=False,
        user_type=UserType.STAFF
    )
    db.add(new_user)
    db.flush()

    new_staff = Staff(
        staff_id=generate_uuid_bin(),
        user_id=new_user.user_id,
        staff_type=body.staff_type,
        hire_date=datetime.now(timezone.utc)
    )
    db.add(new_staff)
    db.commit()

    user_uuid = bin_to_uuid(new_user.user_id)
    token = generate_email_verify_token(user_uuid)
    background_tasks.add_task(
        _trigger_email_task, "send_verification_email",
        user_id=user_uuid, email=body.email, token=token,
    )

    write_audit(db, "SUPER_ADMIN_CREATED_STAFF", str(bin_to_uuid(current_user.user_id)),
                "user", user_uuid,
                new_payload={"email": body.email, "staff_type": body.staff_type})
    db.commit()

    return {"message": "Staff member created. Activation email sent.", "user_id": user_uuid}


# ── Super Admin: Platform AI Controls ────────────────────────────────────────

_REDIS_NIM_KEY = "platform:nim_enabled"


def _get_redis():
    import redis as _redis
    from app.config import get_settings
    return _redis.from_url(get_settings().REDIS_URL, decode_responses=True)


@router.get("/platform/ai-status")
def get_ai_status(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return current NIM AI enabled/disabled status. Super Admin only."""
    _require_super_admin(current_user, db)
    from app.config import get_settings
    settings = get_settings()
    try:
        r = _get_redis()
        val = r.get(_REDIS_NIM_KEY)
        if val is not None:
            enabled = val != "0"
        else:
            enabled = settings.NVIDIA_NIM_ENABLED
    except Exception:
        enabled = settings.NVIDIA_NIM_ENABLED
    return {
        "nim_enabled": enabled,
        "api_key_configured": bool(settings.NVIDIA_API_KEY.strip()),
    }


@router.post("/platform/ai-status")
def set_ai_status(
    body: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Enable or disable NVIDIA NIM AI analysis platform-wide. Super Admin only."""
    _require_super_admin(current_user, db)
    enabled = bool(body.get("nim_enabled", True))
    try:
        r = _get_redis()
        r.set(_REDIS_NIM_KEY, "1" if enabled else "0")
    except Exception as exc:
        raise HTTPException(503, f"Redis unavailable: {exc}")

    from app.utils.audit import write_audit
    write_audit(
        db,
        "SUPER_ADMIN_AI_TOGGLE",
        str(bin_to_uuid(current_user.user_id)),
        "platform",
        "nim_enabled",
        new_payload={"nim_enabled": enabled},
    )
    db.commit()
    return {"message": f"NIM AI {'enabled' if enabled else 'disabled'}", "nim_enabled": enabled}


_NIM_FEATURE_KEYS = {
    "triage":      "platform:nim:triage",
    "remediation": "platform:nim:remediation",
    "summary":     "platform:nim:summary",
    "docs":        "platform:nim:docs",
}


@router.get("/platform/ai-features")
def get_ai_features(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return per-feature NIM toggle states. Super Admin only."""
    _require_super_admin(current_user, db)
    try:
        r = _get_redis()
        result = {}
        for feature, key in _NIM_FEATURE_KEYS.items():
            val = r.get(key)
            # None means never set → default on
            result[feature] = val != "0"
        return {"features": result}
    except Exception as exc:
        raise HTTPException(503, f"Redis unavailable: {exc}")


@router.post("/platform/ai-features")
def set_ai_feature(
    body: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Enable or disable a specific NIM feature. Super Admin only.
    Body: { "feature": "triage"|"remediation"|"summary"|"docs", "enabled": bool }
    """
    _require_super_admin(current_user, db)
    feature = body.get("feature", "")
    if feature not in _NIM_FEATURE_KEYS:
        raise HTTPException(400, f"Invalid feature. Choose from: {list(_NIM_FEATURE_KEYS)}")
    enabled = bool(body.get("enabled", True))
    try:
        r = _get_redis()
        r.set(_NIM_FEATURE_KEYS[feature], "1" if enabled else "0")
    except Exception as exc:
        raise HTTPException(503, f"Redis unavailable: {exc}")

    from app.utils.audit import write_audit
    write_audit(db, "SUPER_ADMIN_AI_FEATURE_TOGGLE",
                str(bin_to_uuid(current_user.user_id)), "platform", feature,
                new_payload={"feature": feature, "enabled": enabled})
    db.commit()
    return {"message": f"NIM '{feature}' {'enabled' if enabled else 'disabled'}", "enabled": enabled}


@router.get("/platform/ai-metrics")
def get_ai_metrics(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return NIM AI call metrics (latency, cache hit rate, cost). Super Admin only."""
    _require_super_admin(current_user, db)
    from app.services.ai_cache import get_metrics
    metrics = get_metrics()
    # Also return DLQ size
    try:
        r = _get_redis()
        dlq_size = r.llen("dlq:scoring")
    except Exception:
        dlq_size = -1
    metrics["dlq_size"] = dlq_size
    return metrics



# ── Rate Limits & Benchmarks ─────────────────────────────────────────────────

@router.get('/rate-limits')
def get_rate_limits(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """[Admin] List users with highest abuse scores as rate-limit proxy."""
    _require_admin(current_user)
    from app.models.meta import Abuse_Score
    query = db.query(Abuse_Score, User).join(User, Abuse_Score.user_id == User.user_id).filter(
        Abuse_Score.score > 0
    ).order_by(Abuse_Score.score.desc())
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return {
        'items': [
            {
                'user_id': str(bin_to_uuid(u.user_id)),
                'username': u.username,
                'email': u.email,
                'abuse_score': ab.score,
                'last_updated': ab.last_updated.isoformat() if ab.last_updated else None,
            }
            for ab, u in items
        ],
        'total': total, 'page': page, 'page_size': page_size,
    }


@router.get('/benchmarks')
def get_all_benchmarks(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """[Admin] List latest benchmark scores for all organizations."""
    _require_admin(current_user)
    from app.models.org import Organization
    from app.models.benchmark import OrgBenchmark
    query = db.query(OrgBenchmark, Organization).join(
        Organization, OrgBenchmark.organization_id == Organization.organization_id
    ).order_by(OrgBenchmark.overall_score.desc())
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return {
        'items': [
            {
                'org_id': str(bin_to_uuid(org.organization_id)),
                'org_name': org.name,
                'grade': bm.grade,
                'overall_score': bm.overall_score,
                'mttr_score': bm.mttr_score,
                'computed_at': bm.computed_at.isoformat() if bm.computed_at else None,
            }
            for bm, org in items
        ],
        'total': total, 'page': page, 'page_size': page_size,
    }
