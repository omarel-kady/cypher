from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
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
from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid
from sqlalchemy import func, cast, Date

router = APIRouter(prefix="/admin", tags=["Admin"])


def _require_admin(user: User):
    if user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Admin only")


class DocumentDecisionRequest(BaseModel):
    approved: bool
    admin_feedback: Optional[str] = None


@router.get("/stats")
def admin_stats(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_admin(current_user)
    from app.models.user import User as UserModel
    from app.models.program import Program
    from app.models.finance import Invoice, InvoiceStatus

    total_users = db.query(UserModel).filter(UserModel.deleted_at == None).count()
    active_programs = db.query(Program).filter(Program.status == "PUBLISHED").count()
    total_reports = db.query(Vulnerability_Report).count()
    reports_in_triage = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.status.in_([ReportStatus.SUBMITTED, ReportStatus.IN_REVIEW, ReportStatus.NEEDS_INFO])
    ).count()
    pending_verifications = db.query(Verification_Document).filter(
        Verification_Document.verification_status == VerificationStatus.PENDING
    ).count()
    high_abuse = db.query(Abuse_Score).filter(Abuse_Score.score > 70).count()
    open_disputes = db.query(Dispute).filter(Dispute.status == DisputeStatus.PENDING).count()
    total_bounties_paid = db.query(func.sum(Invoice.total_bounty_amount)).filter(
        Invoice.status == InvoiceStatus.PAID
    ).scalar() or 0

    return {
        "total_users": total_users,
        "active_programs": active_programs,
        "total_reports": total_reports,
        "reports_in_triage": reports_in_triage,
        "pending_verifications": pending_verifications,
        "high_abuse_users": high_abuse,
        "open_disputes": open_disputes,
        "total_bounties_paid": float(total_bounties_paid),
    }


@router.get("/documents")
def list_pending_documents(
    status: Optional[str] = Query(None),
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

    total = query.count()
    docs = query.order_by(Verification_Document.submitted_at.asc()).offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [
            {
                "document_id": bin_to_uuid(d.document_id),
                "user_id": bin_to_uuid(d.user_id),
                "document_type": d.document_type,
                "submitted_at": d.submitted_at,
                "file_path": d.file_path,
                "user_description": d.user_description,
                "ai_analysis_score": d.ai_analysis_score,
                "ai_analysis_feedback": d.ai_analysis_feedback,
            }
            for d in docs
        ],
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
            (User.email.ilike(like)) | (User.username.ilike(like)) | (User.full_name.ilike(like))
        )
    if status == "active":
        query = query.filter(User.is_active == True)
    elif status == "banned":
        query = query.filter(User.is_active == False)

    query = query.order_by(User.created_at.desc())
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
    page_size: int = Query(20, ge=1, le=100),
    action: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)

    query = db.query(Audit_Log).order_by(Audit_Log.timestamp.desc())
    if action:
        query = query.filter(Audit_Log.action == action)

    total = query.count()
    logs = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [
            {
                "log_id": bin_to_uuid(l.log_id),
                "user_id": bin_to_uuid(l.user_id) if l.user_id else None,
                "action": l.action,
                "target_entity": l.target_entity,
                "ip_address": l.ip_address,
                "timestamp": l.timestamp,
            }
            for l in logs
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
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)
    from app.models.program import Program
    from app.models.finance import Invoice, InvoiceStatus, Ledger_Entry
    from app.models.withdrawal import Withdrawal, WithdrawalStatus

    since = datetime.now(timezone.utc) - timedelta(days=period)

    # ── Time-series: reports submitted ──────────────────────────────────
    reports_over_time = (
        db.query(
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
        db.query(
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
        db.query(
            cast(Invoice.issued_at, Date).label("date"),
            func.sum(Invoice.total_bounty_amount).label("amount"),
        )
        .filter(Invoice.status == InvoiceStatus.PAID, Invoice.issued_at >= since)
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
    prog_status_dist = (
        db.query(Program.status.label("status"), func.count().label("count"))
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
    active_users_q = (
        db.query(User, Audit_Log.action, Audit_Log.timestamp)
        .outerjoin(latest_log_sub, latest_log_sub.c.user_id == User.user_id)
        .outerjoin(
            Audit_Log,
            (Audit_Log.user_id == User.user_id)
            & (Audit_Log.timestamp == latest_log_sub.c.latest_ts),
        )
        .filter(User.last_login >= since, User.deleted_at == None)
        .order_by(User.last_login.desc())
        .limit(50)
        .all()
    )

    # ── Financial summary ─────────────────────────────────────────────
    total_paid = (
        db.query(func.sum(Invoice.total_bounty_amount))
        .filter(Invoice.status == InvoiceStatus.PAID)
        .scalar() or 0
    )
    platform_fees = (
        db.query(func.sum(Ledger_Entry.amount))
        .filter(Ledger_Entry.reference_type == "PLATFORM_FEE")
        .scalar() or 0
    )
    pending_w = (
        db.query(func.count())
        .select_from(Withdrawal)
        .filter(Withdrawal.status == WithdrawalStatus.PENDING)
        .scalar() or 0
    )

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
    }
