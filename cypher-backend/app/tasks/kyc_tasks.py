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
    Process a KYC verification report:
      1. Run face quality check on the selfie
      2. Run NVIDIA NIM OCR on ID front + back (if present)
      3. Cross-validate OCR results against researcher profile
      4. Store results → advance to PENDING_ADMIN_REVIEW
    """
    from datetime import datetime, timezone
    from sqlalchemy.orm import Session

    from app.database import get_db
    from app.models.kyc import KYCVerificationReport, KYCStatus
    from app.models.user import User, Researcher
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
            logger.error("User not found for KYC report %s", report_id)
            return {"error": "user_not_found"}

        researcher = db.query(Researcher).filter(
            Researcher.user_id == report.user_id
        ).first()

        # ------------------------------------------------------------------
        # 1. Face match: ID front photo vs live selfie
        # ------------------------------------------------------------------
        face_confidence: float = 0.0
        if report.id_front_path and report.selfie_path:
            try:
                from app.services.face_service import compare_faces
                face_confidence = compare_faces(report.id_front_path, report.selfie_path)
                logger.info("[KYC %s] Face match confidence: %.1f%%", report_id, face_confidence)
            except Exception as exc:
                logger.warning("[KYC %s] Face match skipped: %s", report_id, exc)

        # ------------------------------------------------------------------
        # 2. OCR on ID front + back via NVIDIA NIM
        # ------------------------------------------------------------------
        from app.services.ocr_service import extract_id_data, merge_front_back_ocr

        front_ocr = extract_id_data(report.id_front_b64 or "", side="front")
        back_ocr  = extract_id_data(report.id_back_b64  or "", side="back")
        ocr_data  = merge_front_back_ocr(front_ocr, back_ocr)

        report.ocr_extracted_data = ocr_data
        logger.info("[KYC %s] OCR complete: %s", report_id, {k: v for k, v in ocr_data.items() if v})

        # ------------------------------------------------------------------
        # 3. Cross-validation against researcher profile
        # ------------------------------------------------------------------
        threshold = getattr(settings, "KYC_FACE_MATCH_THRESHOLD", 60.0)

        from app.services.kyc_service import validate_kyc_data
        validation_results = validate_kyc_data(
            user=user,
            researcher_or_org=researcher,
            ocr_data=ocr_data,
            face_confidence=face_confidence,
            face_threshold=threshold,
        )

        # ------------------------------------------------------------------
        # 4. Persist and advance status
        # ------------------------------------------------------------------
        report.face_match_confidence = face_confidence
        report.validation_results = [dict(r) for r in validation_results]
        report.overall_status = KYCStatus.PENDING_ADMIN_REVIEW
        db.commit()

        logger.info("[KYC %s] Processing complete — awaiting admin review.", report_id)
        return {
            "report_id": report_id,
            "face_confidence": face_confidence,
            "ocr_fields_extracted": sum(1 for v in ocr_data.values() if v),
            "validation_checks": len(validation_results),
            "status": "PENDING_ADMIN_REVIEW",
        }

    except Exception as exc:
        logger.exception("[KYC %s] Processing failed: %s", report_id, exc)
        try:
            self.retry(exc=exc)
        except self.MaxRetriesExceededError:
            if "report" in dir() and report:
                report.overall_status = KYCStatus.PENDING_ADMIN_REVIEW
                report.admin_feedback = "Automated processing failed — manual review required."
                db.commit()
        return {"error": str(exc)}
    finally:
        db.close()
