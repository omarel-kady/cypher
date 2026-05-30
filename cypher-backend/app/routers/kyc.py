"""
KYC API router — handles user submission and admin review of KYC verifications.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

import base64
import mimetypes
import os

from fastapi import APIRouter, Depends, HTTPException, Query, Response, BackgroundTasks
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.kyc import KYCVerificationReport, KYCStatus
from app.models.user import User, UserType, Researcher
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
)
from app.utils.search import fuzzy_filter_items
from app.utils.audit import write_audit
from app.utils.uuid_helpers import bin_to_uuid
from app.config import settings
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/kyc", tags=["KYC"])


def _require_admin(user: User):
    if user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Admin only")


def _image_url(path: Optional[str]) -> Optional[str]:
    """Convert a local file path to a /static/... URL."""
    if not path:
        return None
    rel = path.replace("\\", "/")
    upload_prefix = settings.UPLOAD_DIR.replace("\\", "/")
    # Strip the UPLOAD_DIR prefix (relative paths)
    if rel.startswith(upload_prefix):
        rel = rel[len(upload_prefix):].lstrip("/")
    else:
        # Defensive: handle absolute paths or edge cases by looking
        # for the uploads segment, otherwise use as-is.
        idx = rel.find("/uploads/")
        if idx != -1:
            rel = rel[idx + len("/uploads/"):]
        else:
            rel = rel.lstrip("/")
    return f"{settings.UPLOAD_BASE_URL}/{rel}"


def _admin_report_image_url(report_id: str, image_kind: str) -> str:
    return f"/kyc/admin/{report_id}/image/{image_kind}"


def _decode_image_b64(value: Optional[str]) -> Optional[bytes]:
    if not value:
        return None
    raw_b64 = value.split(",", 1)[1] if "," in value else value
    return base64.b64decode(raw_b64)


def _read_report_image_from_disk(path: Optional[str]) -> Optional[bytes]:
    if not path:
        return None
    normalized = path.replace("\\", os.sep).replace("/", os.sep)
    candidates = [normalized]
    if not os.path.isabs(normalized):
        candidates.append(os.path.join(settings.UPLOAD_DIR, normalized))
    for candidate in candidates:
        if os.path.exists(candidate) and os.path.isfile(candidate):
            with open(candidate, "rb") as f:
                return f.read()
    return None


def _image_media_type(path: Optional[str]) -> str:
    media_type, _ = mimetypes.guess_type(path or "")
    return media_type or "image/jpeg"


# ---------------------------------------------------------------------------
# User endpoints
# ---------------------------------------------------------------------------

@router.post("/verify", status_code=201, response_model=KYCVerificationResponse)
async def submit_kyc_verification(
    body: KYCVerificationCreate,
    background_tasks: BackgroundTasks,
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
        browser_liveness_score=body.liveness_score,
    )
    report_id = bin_to_uuid(report.report_id)

    # Persist identity fields to researcher profile for cross-validation
    if body.nationality or body.id_number or body.date_of_birth or body.gender or body.full_name_on_id or body.address or body.city or body.full_name_arabic:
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
            if body.city:
                researcher.kyc_city = body.city
            if body.full_name_arabic:
                researcher.full_name_arabic = body.full_name_arabic
            db.flush()

    write_audit(
        db,
        action="KYC_SUBMITTED",
        user_id=current_user.user_id,
        target_entity="kyc_verification_report",
        target_entity_id=report_id,
    )
    db.commit()

    # Enqueue async processing task
    from app.tasks.kyc_tasks import process_kyc_verification
    from app.utils.tasks import enqueue_task_safely
    enqueue_task_safely(
        process_kyc_verification,
        report_id,
        background_tasks=background_tasks
    )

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
    risk_level: Optional[str] = Query(None, description="Filter by KYC risk level"),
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
        # Default: show items needing attention (including those still processing
        # so admins can see submissions that haven't finished AI analysis yet)
        query = query.filter(
            KYCVerificationReport.overall_status.in_(
                [KYCStatus.PENDING_ADMIN_REVIEW, KYCStatus.PROCESSING]
            )
        )
    if risk_level:
        query = query.filter(KYCVerificationReport.risk_level == risk_level)


    query = query.order_by(KYCVerificationReport.submitted_at.asc())

    reports = query.all()
    if search:
        user_lookup = {
            report.user_id: db.query(User).filter(User.user_id == report.user_id).first()
            for report in reports
        }
        reports = fuzzy_filter_items(
            reports,
            search,
            lambda report: [
                user_lookup.get(report.user_id).email if user_lookup.get(report.user_id) else None,
                user_lookup.get(report.user_id).full_name if user_lookup.get(report.user_id) else None,
                user_lookup.get(report.user_id).username if user_lookup.get(report.user_id) else None,
                report.ai_summary,
                report.risk_level,
            ],
        )
    else:
        user_lookup = {}

    items = []
    for r in reports:
        user = user_lookup.get(r.user_id) or db.query(User).filter(User.user_id == r.user_id).first()
        fail_count = 0
        if r.validation_results:
            fail_count = sum(1 for v in r.validation_results if v.get("status") == "FAIL")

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
        })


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


    user = db.query(User).filter(User.user_id == report.user_id).first()
    researcher = db.query(Researcher).filter(Researcher.user_id == report.user_id).first()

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
        nationality=researcher.nationality if researcher else None,
        gender=researcher.gender if researcher else None,
        id_front_url=_admin_report_image_url(report_id, "id_front"),
        id_back_url=_admin_report_image_url(report_id, "id_back"),
        selfie_url=_admin_report_image_url(report_id, "selfie"),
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


@router.get("/admin/{report_id}/image/{image_kind}")
def get_kyc_report_image(
    report_id: str,
    image_kind: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Serve a KYC report image to admins without exposing generic upload paths."""
    _require_admin(current_user)

    image_fields = {
        "selfie": ("selfie_b64", "selfie_path"),
        "id_front": ("id_front_b64", "id_front_path"),
        "id_back": ("id_back_b64", "id_back_path"),
    }
    if image_kind not in image_fields:
        raise HTTPException(404, "KYC image not found")

    report = db.query(KYCVerificationReport).filter(
        KYCVerificationReport.report_id == report_id
    ).first()
    if not report:
        raise HTTPException(404, "KYC report not found")

    b64_field, path_field = image_fields[image_kind]
    path = getattr(report, path_field)

    try:
        image_bytes = _decode_image_b64(getattr(report, b64_field))
    except Exception:
        logger.warning("[KYC Admin] Invalid base64 image for report %s field %s", report_id, b64_field)
        image_bytes = None

    if image_bytes is None:
        try:
            image_bytes = _read_report_image_from_disk(path)
        except Exception as exc:
            logger.warning("[KYC Admin] Failed reading image from disk for report %s: %s", report_id, exc)

    if not image_bytes:
        raise HTTPException(404, "KYC image not found")

    return Response(content=image_bytes, media_type=_image_media_type(path))


@router.post("/admin/{report_id}/review")
def review_kyc_report_post(
    report_id: str,
    body: AdminKYCReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """POST alias for review — some proxies block PATCH."""
    return _review_kyc_report_core(report_id, body, current_user, db)


@router.patch("/admin/{report_id}/review")
def review_kyc_report(
    report_id: str,
    body: AdminKYCReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Approve or reject a KYC report. Sets user.is_verified on approval."""
    return _review_kyc_report_core(report_id, body, current_user, db)


@router.post("/admin/bulk-review")
def bulk_review_kyc_reports(
    report_ids: list[str],
    body: AdminKYCReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Bulk approve or reject multiple KYC reports at once."""
    _require_admin(current_user)

    results = {"approved": [], "rejected": [], "failed": []}
    for report_id in report_ids:
        try:
            result = _review_kyc_report_core(report_id, body, current_user, db)
            if body.approved:
                results["approved"].append(report_id)
            else:
                results["rejected"].append(report_id)
        except HTTPException as exc:
            results["failed"].append({"report_id": report_id, "error": exc.detail})
        except Exception as exc:
            results["failed"].append({"report_id": report_id, "error": str(exc)})

    return {
        "message": f"Bulk review complete. Approved: {len(results['approved'])}, Rejected: {len(results['rejected'])}, Failed: {len(results['failed'])}",
        "results": results,
    }


@router.get("/admin/export")
def export_kyc_reports(
    status: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export all KYC reports as CSV for admin analysis."""
    _require_admin(current_user)

    import csv
    import io
    from fastapi.responses import StreamingResponse

    query = db.query(KYCVerificationReport)
    if status:
        try:
            query = query.filter(KYCVerificationReport.overall_status == KYCStatus(status))
        except ValueError:
            raise HTTPException(400, f"Invalid status: {status}")

    reports = query.order_by(KYCVerificationReport.submitted_at.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Report ID", "User Email", "User Name", "Status", "Submitted At",
        "Reviewed At", "Face Match %", "AI Summary", "AI Confidence",
        "Risk Level", "Rating", "Fail Count"
    ])

    for r in reports:
        user = db.query(User).filter(User.user_id == r.user_id).first()
        fail_count = 0
        if r.validation_results:
            fail_count = sum(1 for v in r.validation_results if v.get("status") == "FAIL")

        writer.writerow([
            bin_to_uuid(r.report_id),
            user.email if user else "",
            user.full_name if user else "",
            r.overall_status.value,
            r.submitted_at.isoformat() if r.submitted_at else "",
            r.reviewed_at.isoformat() if r.reviewed_at else "",
            r.face_match_confidence or 0,
            r.ai_summary or "",
            r.ai_confidence_score or 0,
            r.risk_level or "",
            r.verification_rating or 0,
            fail_count,
        ])

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=kyc_reports.csv"}
    )


@router.get("/health/ai")
def kyc_ai_health_check():
    """Check if the KYC AI pipeline (NVIDIA NIM + Face models) is operational."""
    from app.config import settings
    from app.services.face_service import _init

    health = {"status": "ok", "services": {}}

    # NVIDIA NIM
    if settings.NVIDIA_API_KEY and settings.NVIDIA_NIM_ENABLED:
        health["services"]["nvidia_nim"] = {"status": "configured", "model": "meta/llama-3.2-11b-vision-instruct"}
    else:
        health["services"]["nvidia_nim"] = {"status": "not_configured", "message": "NVIDIA_API_KEY missing or NIM disabled"}

    # Face models
    try:
        face_ready = _init()
        if face_ready:
            health["services"]["face_recognition"] = {"status": "ready", "models": ["YuNet", "SFace"]}
        else:
            health["services"]["face_recognition"] = {"status": "not_ready", "message": "ONNX models not loaded"}
    except Exception as e:
        health["services"]["face_recognition"] = {"status": "error", "message": str(e)}

    overall_ok = all(s.get("status") in ("configured", "ready") for s in health["services"].values())
    health["status"] = "ok" if overall_ok else "degraded"

    return health


def _review_kyc_report_core(
    report_id: str,
    body: AdminKYCReviewRequest,
    current_user: User,
    db: Session,
):
    """Shared review logic for POST and PATCH."""
    _require_admin(current_user)

    logger.info("[KYC Review] Admin %s reviewing report %s — approved=%s", 
                bin_to_uuid(current_user.user_id), report_id, body.approved)

    try:
        report = db.query(KYCVerificationReport).filter(
            KYCVerificationReport.report_id == report_id
        ).first()
        if not report:
            logger.warning("[KYC Review] Report %s not found", report_id)
            raise HTTPException(404, "KYC report not found")

        if report.overall_status not in (KYCStatus.PROCESSING, KYCStatus.PENDING_ADMIN_REVIEW):
            logger.warning("[KYC Review] Report %s already in status %s", report_id, report.overall_status)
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
                logger.info("[KYC Review] User %s marked as verified", bin_to_uuid(user.user_id))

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

        # Send email + in-app notification to the user
        try:
            from app.tasks.email_tasks import send_kyc_status_notification
            user = db.query(User).filter(User.user_id == report.user_id).first()
            if user and user.email:
                send_kyc_status_notification.delay(
                    email=user.email,
                    full_name=user.full_name,
                    approved=body.approved,
                    admin_feedback=body.admin_feedback or "",
                )
        except Exception as e:
            logger.warning("[KYC Review] Failed to enqueue status notification: %s", e)

        logger.info("[KYC Review] Report %s reviewed successfully — %s", 
                    report_id, report.overall_status.value)

        return {
            "message": f"KYC report {'approved' if body.approved else 'rejected'} successfully.",
            "report_id": report_id,
            "status": report.overall_status.value,
        }

    except HTTPException:
        raise
    except Exception as exc:
        db.rollback()
        logger.exception("[KYC Review] Unexpected error reviewing report %s: %s", report_id, exc)
        raise HTTPException(500, f"Failed to review KYC report: {str(exc)}")


@router.post("/reports/{report_id}/retrigger")
async def retrigger_kyc_analysis(
    report_id: str,
    background_tasks: BackgroundTasks,
    engine: str = Query("auto", description="OCR engine: auto, local, or nvidia"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Retrigger the AI analysis (OCR + Face Matching) for a specific report.
    Only accessible by admins.
    """
    _require_admin(current_user)

    report = db.query(KYCVerificationReport).filter(
        KYCVerificationReport.report_id == report_id
    ).first()
    if not report:
        raise HTTPException(404, "KYC report not found")

    # Reset status to PROCESSING so the UI shows it's working
    report.overall_status = KYCStatus.PROCESSING
    db.commit()

    # Trigger the Celery task
    from app.tasks.kyc_tasks import process_kyc_verification
    from app.utils.tasks import enqueue_task_safely
    enqueue_task_safely(
        process_kyc_verification,
        report_id,
        ocr_engine=engine,
        background_tasks=background_tasks
    )

    logger.info("[KYC Admin] Retriggered AI analysis for report %s using engine %s", report_id, engine)
    return {"message": "AI analysis retriggered successfully", "report_id": report_id}
