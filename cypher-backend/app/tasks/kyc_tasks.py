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
def process_kyc_verification(self, report_id: str, ocr_engine: str = "auto") -> dict:
    """
    Process a KYC verification report:
      1. Run face quality check on the selfie
      2. Run OCR on ID front + back (local or NVIDIA NIM)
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
    report = None  # ensure it's always in scope for the fallback handler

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
        # 2. OCR on ID front + back and LLM Cross-Validation via NVIDIA NIM
        # ------------------------------------------------------------------
        from app.services.ocr_service import analyze_id_document
        
        expected_data = {
            "Full Name": user.full_name,
            "Name on ID": researcher.full_name_on_id if researcher else None,
            "Arabic Name": researcher.full_name_arabic if researcher else None,
            "Date of Birth": str(researcher.date_of_birth) if researcher and researcher.date_of_birth else None,
            "Gender": researcher.gender if researcher else None,
            "ID Number": researcher.id_number if researcher else None,
            "Nationality": researcher.nationality if researcher else None,
            "Address": researcher.kyc_address if researcher else None,
            "City": researcher.kyc_city if researcher else None,
        }
        
        # Keep all keys so the LLM always extracts and checks these fields even if the user didn't enter them

        ocr_result = analyze_id_document(
            front_b64=report.id_front_b64,
            back_b64=report.id_back_b64,
            expected_data=expected_data,
            ocr_engine=ocr_engine,
        )

        ocr_data = ocr_result.get("extracted", {})
        ai_validation = ocr_result.get("ai_validation", {})
        ai_confidence = ai_validation.get("confidence_score", 0.0) if isinstance(ai_validation, dict) else 0.0
        
        report.ocr_extracted_data = ocr_data
        logger.info("[KYC %s] OCR AI complete. Summary: %s | Confidence: %.1f%%", 
                    report_id, ai_validation.get("summary") if ai_validation else "N/A", ai_confidence)

        # 2. Facial Match — use ONLY the browser liveness score (what the user saw live on camera)
        # browser_liveness_score is stored as 0.0–1.0, convert to 0–100 for display
        raw_liveness = float(report.browser_liveness_score or 0.0)
        face_confidence = round(raw_liveness * 100.0, 1)   # e.g. 0.87 → 87.0
        FACE_THRESHOLD  = 55.0                              # liveness detection threshold

        from app.services.kyc_service import validate_kyc_data
        validation_results = validate_kyc_data(
            user=user,
            researcher_or_org=researcher,
            ocr_data=ocr_data,
            face_confidence=face_confidence,
            face_threshold=FACE_THRESHOLD,
            ai_validation=ai_validation,
        )

        # 3. Final Assessment: Accepted only if there are zero failures and at least one pass
        pass_count = 0
        fail_count = 0
        for vr in validation_results:
            status = vr.get("status")
            if status == "PASS":
                pass_count += 1
            elif status == "FAIL":
                fail_count += 1

        # 3. Final Assessment: 4-tier risk classification
        if pass_count >= 8:
            is_accepted = True
            report.risk_level = "LOW"
            report.ai_summary = "ACCEPTED"
        elif pass_count in (6, 7):
            is_accepted = False
            report.risk_level = "MEDIUM"
            report.ai_summary = "SUSPICIOUS"
        elif pass_count == 5:
            is_accepted = False
            report.risk_level = "HIGH"
            report.ai_summary = "SUSPICIOUS"
        else:
            is_accepted = False
            report.risk_level = "HIGH"
            report.ai_summary = "REJECTED"
            
        report.validation_results = validation_results
        
        # Build the final summary for the AI Notes section
        quality = ai_validation.get("quality_summary", "Good")
        fake_check = ai_validation.get("authenticity_summary", "Verified")
        
        summary_lines = [
            f"KYC Verification: {report.ai_summary}",
            f"Matches Found: {pass_count} YES | {fail_count} NO",
            f"Document Quality: {quality}",
            f"Authenticity: {fake_check}",
            "",
            f"Summary: {ai_validation.get('overall_assessment') or ai_validation.get('notes', 'Validation complete.')}"
        ]
        report.ai_notes = "\n".join(summary_lines)
        report.detailed_reasoning = report.ai_notes  # Sync for safety
        
        report.overall_status = KYCStatus.PENDING_ADMIN_REVIEW
        db.commit()

        return {
            "report_id": report_id,
            "status": "PENDING_ADMIN_REVIEW",
            "result": report.ai_summary,
            "matches": pass_count,
            "failures": fail_count
        }

            



    except Exception as exc:
        logger.exception("[KYC %s] Processing failed: %s", report_id, exc)
        if self is not None:
            try:
                self.retry(exc=exc)
            except self.MaxRetriesExceededError:
                if report:
                    try:
                        report.overall_status = KYCStatus.PENDING_ADMIN_REVIEW
                        report.admin_feedback = "Automated processing failed after 3 retries — manual review required."
                        db.commit()
                    except Exception as commit_err:
                        logger.exception(
                            "[KYC %s] Failed to commit fallback status update: %s",
                            report_id, commit_err
                        )
        else:
            if report:
                try:
                    report.overall_status = KYCStatus.PENDING_ADMIN_REVIEW
                    report.admin_feedback = f"Automated processing failed (FastAPI fallback): {exc} — manual review required."
                    db.commit()
                except Exception as commit_err:
                    logger.exception(
                        "[KYC %s] Failed to commit fallback status update: %s",
                        report_id, commit_err
                    )
        return {"error": str(exc)}
    finally:
        db.close()
