"""
Celery task for async KYC verification processing.
"""
from __future__ import annotations

import logging

from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(
    name="kyc.process_verification",
    bind=True,
    max_retries=3,
    default_retry_delay=30,
)
def process_kyc_verification(self, report_id: str) -> dict:
    """
    Run the full KYC pipeline for a submitted report:
      1. Load report + user from DB
      2. OCR extraction on ID front + back
      3. Face comparison (selfie vs ID photo)
      4. Cross-validation against user profile
      5. Persist results → status PENDING_ADMIN_REVIEW
    """
    from datetime import datetime, timezone
    from sqlalchemy.orm import Session

    from app.database import get_db
    from app.models.kyc import KYCVerificationReport, KYCStatus
    from app.models.user import User, UserType, Researcher
    from app.models.org import Organization, Organization_Member
    from app.schemas.kyc import OCRExtractedData
    from app.services.ocr_service import extract_id_data, merge_front_back_ocr
    from app.services.face_service import compare_faces
    from app.services.kyc_service import validate_kyc_data
    from app.config import settings

    db: Session = next(get_db())

    try:
        report = db.query(KYCVerificationReport).filter(
            KYCVerificationReport.report_id == report_id
        ).first()

        if not report:
            logger.error("KYC report %s not found", report_id)
            return {"error": "report_not_found"}

        user = db.query(User).filter(User.user_id == report.user_id).first()
        if not user:
            logger.error("User %s not found for KYC report %s", report.user_id, report_id)
            return {"error": "user_not_found"}

        # ------------------------------------------------------------------
        # Step 1: OCR extraction
        # Use base64 data from DB — the Celery worker runs as a separate
        # Railway service and cannot access the web service's filesystem.
        # ------------------------------------------------------------------
        logger.info("[KYC %s] Running OCR on ID front and back", report_id)
        ocr_front = extract_id_data(report.id_front_b64 or "", side="front")
        ocr_back = extract_id_data(report.id_back_b64 or "", side="back")
        ocr_merged = merge_front_back_ocr(ocr_front, ocr_back)

        # ------------------------------------------------------------------
        # Step 2: Face comparison (mock — paths used only for logging)
        # ------------------------------------------------------------------
        logger.info("[KYC %s] Running face comparison", report_id)
        face_confidence = compare_faces(report.id_front_path, report.selfie_path)

        # ------------------------------------------------------------------
        # Step 3: Cross-validation
        # ------------------------------------------------------------------
        logger.info("[KYC %s] Running cross-validation", report_id)

        researcher_or_org = None
        if user.user_type == UserType.RESEARCHER:
            researcher_or_org = db.query(Researcher).filter(
                Researcher.user_id == user.user_id
            ).first()
        elif user.user_type == UserType.ORG_MEMBER:
            member = db.query(Organization_Member).filter(
                Organization_Member.user_id == user.user_id,
                Organization_Member.is_active == True,
            ).first()
            if member:
                researcher_or_org = db.query(Organization).filter(
                    Organization.organization_id == member.organization_id
                ).first()

        validation_results = validate_kyc_data(
            user=user,
            researcher_or_org=researcher_or_org,
            ocr_data=ocr_merged,
            face_confidence=face_confidence,
            face_threshold=settings.KYC_FACE_MATCH_THRESHOLD,
        )

        # ------------------------------------------------------------------
        # Step 4: Persist results
        # ------------------------------------------------------------------
        report.ocr_extracted_data = ocr_merged
        report.face_match_confidence = face_confidence
        report.validation_results = validation_results
        report.overall_status = KYCStatus.PENDING_ADMIN_REVIEW
        db.commit()

        logger.info(
            "[KYC %s] Processing complete. Face=%.1f%% Validations=%d",
            report_id, face_confidence, len(validation_results),
        )
        return {
            "report_id": report_id,
            "face_confidence": face_confidence,
            "validation_count": len(validation_results),
            "status": "PENDING_ADMIN_REVIEW",
        }

    except Exception as exc:
        logger.exception("[KYC %s] Processing failed: %s", report_id, exc)
        try:
            self.retry(exc=exc)
        except self.MaxRetriesExceededError:
            # Mark report as needing review even without AI results
            if "report" in dir() and report:
                report.overall_status = KYCStatus.PENDING_ADMIN_REVIEW
                report.admin_feedback = "AI processing failed — manual review required."
                db.commit()
        return {"error": str(exc)}
    finally:
        db.close()
