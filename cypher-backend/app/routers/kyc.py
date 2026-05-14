"""
KYC API router — handles user submission and admin review of KYC verifications.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.kyc import KYCVerificationReport, KYCStatus
from app.models.user import User, UserType
from app.schemas.kyc import (
    KYCVerificationCreate,
    KYCVerificationResponse,
    KYCStatusResponse,
    AdminKYCReviewRequest,
    AdminKYCReportDetail,
    OCRExtractedData,
    ValidationResult,
)
from app.services.kyc_service import (
    decode_and_save_images,
    create_initial_report,
    count_submissions_today,
    backfill_ai_review_fields,
)
from app.utils.audit import write_audit
from app.utils.uuid_helpers import bin_to_uuid
from app.config import settings

router = APIRouter(prefix="/kyc", tags=["KYC"])


def _require_admin(user: User):
    if user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Admin only")


def _image_url(path: Optional[str]) -> Optional[str]:
    """Convert a local file path to a /static/... URL."""
    if not path:
        return None
    # Strip the UPLOAD_DIR prefix and produce a static URL
    rel = path.replace("\\", "/")
    upload_prefix = settings.UPLOAD_DIR.replace("\\", "/")
    if rel.startswith(upload_prefix):
        rel = rel[len(upload_prefix):].lstrip("/")
    return f"/uploads/{rel}"


# ---------------------------------------------------------------------------
# User endpoints
# ---------------------------------------------------------------------------

@router.post("/verify", status_code=201, response_model=KYCVerificationResponse)
async def submit_kyc_verification(
    body: KYCVerificationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Submit ID front, ID back, and selfie images for KYC verification.
    Images must be base64-encoded (data URL or raw base64 accepted).
    Max 5 MB per image after client-side compression.
    Rate limited to KYC_MAX_SUBMISSIONS_PER_DAY submissions per day.
    """
    user_id = bin_to_uuid(current_user.user_id)

    # Check for an existing APPROVED report — no point re-submitting
    approved_report = (
        db.query(KYCVerificationReport)
        .filter(
            KYCVerificationReport.user_id == current_user.user_id,
            KYCVerificationReport.overall_status == KYCStatus.APPROVED,
        )
        .first()
    )
    if approved_report:
        raise HTTPException(400, "Your identity is already verified.")

    # Rate limit check
    today_count = count_submissions_today(db, current_user.user_id)
    if today_count >= settings.KYC_MAX_SUBMISSIONS_PER_DAY:
        raise HTTPException(
            429,
            f"Daily KYC submission limit reached ({settings.KYC_MAX_SUBMISSIONS_PER_DAY}/day). "
            "Please try again tomorrow.",
        )

    # Check for existing PROCESSING or PENDING_ADMIN_REVIEW report
    active_report = (
        db.query(KYCVerificationReport)
        .filter(
            KYCVerificationReport.user_id == current_user.user_id,
            KYCVerificationReport.overall_status.in_(
                [KYCStatus.PROCESSING, KYCStatus.PENDING_ADMIN_REVIEW]
            ),
        )
        .first()
    )
    if active_report:
        raise HTTPException(
            409,
            "You already have a KYC verification in progress. "
            "Please wait for the admin to review your current submission.",
        )

    # Save all images to disk (stored under email folder for easy identification)
    selfie_path, id_front_path, id_back_path = decode_and_save_images(
        user_id=user_id,
        user_email=current_user.email or "unknown",
        selfie_b64=body.selfie_b64,
        id_front_b64=body.id_front_b64,
        id_back_b64=body.id_back_b64,
    )

    # Create report record
    report = create_initial_report(
        db=db,
        user_id=current_user.user_id,
        selfie_path=selfie_path,
        id_front_path=id_front_path,
        id_back_path=id_back_path,
        id_front_b64=body.id_front_b64,
        id_back_b64=body.id_back_b64,
        selfie_b64=body.selfie_b64,
    )
    report_id = bin_to_uuid(report.report_id)

    # Persist identity fields to researcher profile for cross-validation
    if body.nationality or body.id_number or body.date_of_birth or body.gender or body.full_name_on_id or body.address or body.full_name_arabic:
        from app.models.user import Researcher
        from datetime import date as _date
        researcher = db.query(Researcher).filter(
            Researcher.user_id == current_user.user_id
        ).first()
        if researcher:
            if body.nationality:
                researcher.nationality = body.nationality
            if body.id_number:
                researcher.id_number = body.id_number
            if body.date_of_birth:
                try:
                    researcher.date_of_birth = _date.fromisoformat(body.date_of_birth)
                except ValueError:
                    pass
            if body.gender:
                researcher.gender = body.gender
            if body.full_name_on_id:
                researcher.full_name_on_id = body.full_name_on_id
            if body.address:
                researcher.kyc_address = body.address
            if body.full_name_arabic:
                researcher.full_name_arabic = body.full_name_arabic
            db.flush()

    # Enqueue async processing task
    from app.tasks.kyc_tasks import process_kyc_verification
    process_kyc_verification.delay(report_id)

    write_audit(
        db,
        action="KYC_SUBMITTED",
        user_id=user_id,
        target_entity="kyc_verification_report",
        target_entity_id=report_id,
    )
    db.commit()

    return KYCVerificationResponse(
        report_id=report_id,
        status=KYCStatus.PROCESSING,
        message="KYC verification submitted. AI processing has started. "
                "You will be notified once an admin reviews your submission.",
    )


@router.get("/me/status", response_model=KYCStatusResponse)
def get_my_kyc_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the user's most recent KYC report status and public results."""
    report = (
        db.query(KYCVerificationReport)
        .filter(KYCVerificationReport.user_id == current_user.user_id)
        .order_by(KYCVerificationReport.submitted_at.desc())
        .first()
    )
    if not report:
        raise HTTPException(404, "No KYC verification found for this account.")

    if backfill_ai_review_fields(report, face_threshold=settings.KYC_FACE_MATCH_THRESHOLD):
        db.commit()

    # Parse stored JSON lists back to Pydantic models
    validation_results = None
    if report.validation_results:
        validation_results = [ValidationResult(**r) for r in report.validation_results]

    return KYCStatusResponse(
        report_id=bin_to_uuid(report.report_id),
        overall_status=report.overall_status,
        submitted_at=report.submitted_at,
        reviewed_at=report.reviewed_at,
        validation_results=validation_results,
        face_match_confidence=report.face_match_confidence,
        admin_feedback=report.admin_feedback,
        ai_summary=report.ai_summary,
        ai_notes=report.ai_notes,
        ai_confidence_score=report.ai_confidence_score,
        verification_rating=report.verification_rating,
        risk_level=report.risk_level,
        detailed_reasoning=report.detailed_reasoning,
    )


# ---------------------------------------------------------------------------
# Admin endpoints
# ---------------------------------------------------------------------------

@router.get("/admin/queue")
def list_kyc_queue(
    status: Optional[str] = Query(None, description="Filter by status, e.g. PENDING_ADMIN_REVIEW"),
    search: Optional[str] = Query(None, description="Search by user email or full name"),
    rating_min: Optional[float] = Query(None, ge=0, le=10, description="Minimum verification rating"),
    rating_max: Optional[float] = Query(None, ge=0, le=10, description="Maximum verification rating"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List KYC verification reports for admin review with advanced filtering."""
    _require_admin(current_user)

    query = db.query(KYCVerificationReport)
    if status:
        try:
            query = query.filter(KYCVerificationReport.overall_status == KYCStatus(status))
        except ValueError:
            raise HTTPException(400, f"Invalid status: {status}")
    else:
        # Default: show items needing attention
        query = query.filter(
            KYCVerificationReport.overall_status == KYCStatus.PENDING_ADMIN_REVIEW
        )

    if rating_min is not None:
        query = query.filter(KYCVerificationReport.verification_rating >= rating_min)
    if rating_max is not None:
        query = query.filter(KYCVerificationReport.verification_rating <= rating_max)

    query = query.order_by(KYCVerificationReport.submitted_at.asc())
    
    # We need to fetch and filter by user email/name in Python because it involves a join
    reports = query.all()

    items = []
    rows_changed = False
    for r in reports:
        rows_changed = backfill_ai_review_fields(
            r,
            face_threshold=settings.KYC_FACE_MATCH_THRESHOLD,
        ) or rows_changed
        user = db.query(User).filter(User.user_id == r.user_id).first()
        fail_count = 0
        if r.validation_results:
            fail_count = sum(1 for v in r.validation_results if v.get("status") == "FAIL")

        # Search filter
        if search:
            search_lower = search.lower()
            user_email = (user.email or "").lower()
            user_name = (user.full_name or "").lower()
            if search_lower not in user_email and search_lower not in user_name:
                continue

        items.append({
            "report_id": bin_to_uuid(r.report_id),
            "user_id": bin_to_uuid(r.user_id),
            "user_email": user.email if user else None,
            "user_full_name": user.full_name if user else None,
            "overall_status": r.overall_status,
            "submitted_at": r.submitted_at,
            "face_match_confidence": r.face_match_confidence,
            "fail_count": fail_count,
            "ai_summary": r.ai_summary,
            "ai_notes": r.ai_notes,
            "ai_confidence_score": r.ai_confidence_score,
            "risk_level": r.risk_level,
            "verification_rating": r.verification_rating,
        })

    if rows_changed:
        db.commit()

    total = len(items)
    # Apply pagination after search filter
    start = (page - 1) * page_size
    end = start + page_size
    paginated_items = items[start:end]

    return {
        "items": paginated_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.get("/admin/{report_id}")
def get_kyc_report_detail(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Full KYC report detail for admin review, including image URLs and OCR data."""
    _require_admin(current_user)

    report = db.query(KYCVerificationReport).filter(
        KYCVerificationReport.report_id == report_id
    ).first()
    if not report:
        raise HTTPException(404, "KYC report not found")

    if backfill_ai_review_fields(report, face_threshold=settings.KYC_FACE_MATCH_THRESHOLD):
        db.commit()

    user = db.query(User).filter(User.user_id == report.user_id).first()

    ocr_data = None
    if report.ocr_extracted_data:
        ocr_data = OCRExtractedData(**report.ocr_extracted_data)

    validation_results = None
    if report.validation_results:
        validation_results = [ValidationResult(**v) for v in report.validation_results]

    return AdminKYCReportDetail(
        report_id=bin_to_uuid(report.report_id),
        user_id=bin_to_uuid(report.user_id),
        user_email=user.email if user else None,
        user_full_name=user.full_name if user else None,
        id_front_url=_image_url(report.id_front_path),
        id_back_url=_image_url(report.id_back_path),
        selfie_url=_image_url(report.selfie_path),
        ocr_extracted_data=ocr_data,
        face_match_confidence=report.face_match_confidence,
        validation_results=validation_results,
        ai_summary=report.ai_summary,
        ai_notes=report.ai_notes,
        ai_confidence_score=report.ai_confidence_score,
        risk_level=report.risk_level,
        verification_rating=report.verification_rating,
        detailed_reasoning=report.detailed_reasoning,
        overall_status=report.overall_status,
        submitted_at=report.submitted_at,
        reviewed_at=report.reviewed_at,
        reviewed_by_user_id=bin_to_uuid(report.reviewed_by_user_id) if report.reviewed_by_user_id else None,
        admin_feedback=report.admin_feedback,
        admin_override_reason=report.admin_override_reason,
    )


@router.patch("/admin/{report_id}/review")
def review_kyc_report(
    report_id: str,
    body: AdminKYCReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Approve or reject a KYC report. Sets user.is_verified on approval."""
    _require_admin(current_user)

    report = db.query(KYCVerificationReport).filter(
        KYCVerificationReport.report_id == report_id
    ).first()
    if not report:
        raise HTTPException(404, "KYC report not found")

    if report.overall_status not in (KYCStatus.PROCESSING, KYCStatus.PENDING_ADMIN_REVIEW):
        raise HTTPException(
            409,
            f"Report is already in final status: {report.overall_status}. Cannot re-review.",
        )

    admin_id = bin_to_uuid(current_user.user_id)

    report.overall_status = KYCStatus.APPROVED if body.approved else KYCStatus.REJECTED
    report.reviewed_at = datetime.now(timezone.utc)
    report.reviewed_by_user_id = current_user.user_id
    report.admin_feedback = body.admin_feedback
    report.admin_override_reason = body.override_reason

    # On approval, mark user as verified
    if body.approved:
        user = db.query(User).filter(User.user_id == report.user_id).first()
        if user:
            user.is_verified = True
            db.flush()

    write_audit(
        db,
        action="KYC_REVIEWED",
        user_id=admin_id,
        target_entity="kyc_verification_report",
        target_entity_id=report_id,
        new_payload={
            "approved": body.approved,
            "admin_feedback": body.admin_feedback,
            "override_reason": body.override_reason,
        },
    )
    db.commit()

    return {
        "message": f"KYC report {'approved' if body.approved else 'rejected'} successfully.",
        "report_id": report_id,
        "status": report.overall_status,
    }
