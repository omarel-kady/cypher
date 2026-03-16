from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType
from app.models.review import Review, Dispute, ReviewType, DisputeStatus, AdminVerdict
from app.models.report import Vulnerability_Report
from app.models.admin import Admin as AdminModel
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit

router = APIRouter(tags=["Reviews & Disputes"])


class CreateReviewRequest(BaseModel):
    report_id: str
    rating: int
    comment: Optional[str] = None
    review_type: ReviewType


class CreateDisputeRequest(BaseModel):
    reason: str


class ResolveDisputeRequest(BaseModel):
    admin_verdict: AdminVerdict
    resolution_note: Optional[str] = None


@router.post("/reviews", status_code=201)
def create_review(
    body: CreateReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.rating < 1 or body.rating > 5:
        raise HTTPException(400, "Rating must be between 1 and 5")

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(body.report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    review = Review(
        review_id=generate_uuid_bin(),
        report_id=report.report_id,
        reviewer_user_id=current_user.user_id,
        rating=body.rating,
        comment=body.comment,
        review_type=body.review_type,
    )
    db.add(review)
    db.commit()

    # Queue reputation recalculation
    try:
        from app.tasks.finance_tasks import recalculate_reputation
        from app.config import settings
        recalculate_reputation.delay(body.report_id, "researcher", settings.DATABASE_URL)
    except Exception:
        pass

    return {"message": "Review submitted", "review_id": bin_to_uuid(review.review_id)}


@router.get("/reviews/{target_id}")
def get_reviews(
    target_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Review).filter(
        Review.report_id == uuid_to_bin(target_id)
    ).order_by(Review.created_at.desc())

    total = query.count()
    reviews = query.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [
            {
                "review_id": bin_to_uuid(r.review_id),
                "rating": r.rating,
                "comment": r.comment,
                "review_type": r.review_type,
                "created_at": r.created_at,
                "is_disputed": r.is_disputed,
            }
            for r in reviews
        ],
        "total": total, "page": page, "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.post("/reviews/{review_id}/dispute", status_code=201)
def dispute_review(
    review_id: str,
    body: CreateDisputeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    review = db.query(Review).filter(Review.review_id == uuid_to_bin(review_id)).first()
    if not review:
        raise HTTPException(404, "Review not found")
    if review.is_disputed:
        raise HTTPException(400, "Review is already disputed")

    review.is_disputed = True
    dispute = Dispute(
        dispute_id=generate_uuid_bin(),
        created_by_user_id=current_user.user_id,
        report_id=review.report_id,
        review_id=review.review_id,
        reason=body.reason,
        status=DisputeStatus.PENDING,
    )
    db.add(dispute)
    db.commit()
    return {"message": "Dispute submitted", "dispute_id": bin_to_uuid(dispute.dispute_id)}


@router.patch("/disputes/{dispute_id}/resolve")
def resolve_dispute(
    dispute_id: str,
    body: ResolveDisputeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Admin only")

    dispute = db.query(Dispute).filter(Dispute.dispute_id == uuid_to_bin(dispute_id)).first()
    if not dispute:
        raise HTTPException(404, "Dispute not found")

    admin = db.query(AdminModel).filter(AdminModel.user_id == current_user.user_id).first()

    dispute.admin_verdict = body.admin_verdict
    dispute.resolution_note = body.resolution_note
    dispute.status = DisputeStatus.RESOLVED
    dispute.resolved_at = datetime.now(timezone.utc)
    if admin:
        dispute.resolved_by_admin_id = admin.admin_id

    forced_payout = 0.0

    if body.admin_verdict == AdminVerdict.RESOLVED_RESEARCHER:
        # Mark any linked review as resolved
        if dispute.review_id:
            review = db.query(Review).filter(Review.review_id == dispute.review_id).first()
            if review:
                review.dispute_resolved = True

        # If this is a vulnerability report dispute, force payment to researcher
        if dispute.report_id:
            from app.models.report import ReportStatus
            from app.models.finance import Invoice, InvoiceStatus, Payment, PaymentStatus
            from app.models.user import Researcher as ResearcherModel
            from app.routers.payments import _execute_bounty_payout

            report = db.query(Vulnerability_Report).filter(
                Vulnerability_Report.report_id == dispute.report_id
            ).first()
            if report:
                report.status = ReportStatus.RESOLVED

                # Find SENT invoice or skip if already PAID
                invoice = db.query(Invoice).filter(
                    Invoice.report_id == report.report_id
                ).first()
                if invoice and invoice.status != InvoiceStatus.PAID:
                    # Mark payment as completed
                    payment = db.query(Payment).filter(
                        Payment.invoice_id == invoice.invoice_id
                    ).first()
                    if payment:
                        payment.status = PaymentStatus.COMPLETED

                    researcher = db.query(ResearcherModel).filter(
                        ResearcherModel.researcher_id == report.researcher_id
                    ).first()
                    if researcher:
                        forced_payout = _execute_bounty_payout(db, report, invoice, researcher)

    elif body.admin_verdict == AdminVerdict.RESOLVED_ORGANIZATION:
        # If this is a report dispute, mark report as rejected
        if dispute.report_id:
            from app.models.report import ReportStatus
            report = db.query(Vulnerability_Report).filter(
                Vulnerability_Report.report_id == dispute.report_id
            ).first()
            if report:
                report.status = ReportStatus.REJECTED

    db.commit()
    write_audit(db, action="DISPUTE_RESOLVED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="dispute", target_entity_id=dispute_id,
                new_payload={"verdict": body.admin_verdict, "forced_payout": str(forced_payout)})
    db.commit()
    return {"message": "Dispute resolved", "forced_payout": forced_payout}
