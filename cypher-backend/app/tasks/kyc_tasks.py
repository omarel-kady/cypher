"""
Celery task for async KYC / Face-ID enrollment processing.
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
    Process a Face-ID biometric enrollment report:
      1. Load report + user from DB
      2. Run face detection on the selfie to get a quality / confidence score
      3. Store results → move to PENDING_ADMIN_REVIEW
    """
    from datetime import datetime, timezone
    from sqlalchemy.orm import Session

    from app.database import get_db
    from app.models.kyc import KYCVerificationReport, KYCStatus
    from app.models.user import User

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

        # ------------------------------------------------------------------
        # Face detection quality check on the selfie
        # ------------------------------------------------------------------
        face_confidence: float = 0.0

        if report.selfie_path:
            try:
                from app.services.face_service import compare_faces
                # Self-comparison gives a quality indicator that a detectable
                # face is present (returns 0 when no face is found at all).
                face_confidence = compare_faces(report.selfie_path, report.selfie_path)
                logger.info("[KYC %s] Selfie face quality score: %.1f%%", report_id, face_confidence)
            except Exception as exc:
                logger.warning("[KYC %s] Face detection skipped: %s", report_id, exc)
                face_confidence = 0.0

        # ------------------------------------------------------------------
        # Build a simple validation result
        # ------------------------------------------------------------------
        from app.config import settings
        threshold = getattr(settings, "KYC_FACE_MATCH_THRESHOLD", 60.0)

        validation_results = [
            {
                "field": "Face Detection",
                "user_value": "Liveness selfie",
                "ocr_value": f"{face_confidence:.1f}%",
                "status": "PASS" if face_confidence >= threshold else "WARN",
                "note": (
                    f"Threshold: {threshold:.0f}%. Liveness check was passed by the client."
                    if face_confidence < threshold
                    else None
                ),
            }
        ]

        # ------------------------------------------------------------------
        # Persist and advance status
        # ------------------------------------------------------------------
        report.face_match_confidence = face_confidence
        report.validation_results = validation_results
        report.overall_status = KYCStatus.PENDING_ADMIN_REVIEW
        db.commit()

        logger.info("[KYC %s] Enrollment processing complete — awaiting admin review.", report_id)
        return {
            "report_id": report_id,
            "face_confidence": face_confidence,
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
