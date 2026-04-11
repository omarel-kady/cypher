from datetime import datetime, timezone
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
from sqlalchemy import func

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
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_admin(current_user)

    query = db.query(User).filter(User.deleted_at == None)
    if user_type:
        query = query.filter(User.user_type == user_type)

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
                "abuse_score": u.abuse_score,
                "created_at": u.created_at,
                "last_login": u.last_login,
            }
            for u in users
        ],
        "total": total, "page": page, "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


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
