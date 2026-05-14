"""
Celery task for async KYC verification processing.
"""
from __future__ import annotations

import base64
import logging
import os
import tempfile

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
        # 1. Face match: Prioritize Browser-side score (Liveness/Detection)
        # ------------------------------------------------------------------
        # User requested to use the score shown to them in the browser (browser_liveness_score)
        # as the primary verification metric instead of strict server-side ID matching.
        face_confidence: float = report.browser_liveness_score or 0.0
        face_note = f"Browser face detection score: {face_confidence:.1f}%"

        # We still perform server-side match for administrative context/notes, 
        # but it won't be the primary rating driver anymore.
        server_face_match = 0.0
        
        # Try filesystem paths first, fallback to base64 temp files
        selfie_path_for_face = report.selfie_path
        front_path_for_face = report.id_front_path

        # If paths don't exist (e.g. Celery worker has no shared FS), use base64 temp files
        if report.selfie_b64 and (not selfie_path_for_face or not os.path.exists(selfie_path_for_face)):
            try:
                fd, selfie_path_for_face = tempfile.mkstemp(suffix=".jpg")
                os.write(fd, base64.b64decode(report.selfie_b64.split(",", 1)[1] if "," in report.selfie_b64 else report.selfie_b64))
                os.close(fd)
            except Exception as e:
                logger.warning("[KYC %s] Failed to write selfie temp file: %s", report_id, e)
                selfie_path_for_face = None

        if report.id_front_b64 and (not front_path_for_face or not os.path.exists(front_path_for_face)):
            try:
                fd, front_path_for_face = tempfile.mkstemp(suffix=".jpg")
                os.write(fd, base64.b64decode(report.id_front_b64.split(",", 1)[1] if "," in report.id_front_b64 else report.id_front_b64))
                os.close(fd)
            except Exception as e:
                logger.warning("[KYC %s] Failed to write ID front temp file: %s", report_id, e)
                front_path_for_face = None

        if front_path_for_face and selfie_path_for_face:
            try:
                from app.services.face_service import compare_faces
                server_face_match = compare_faces(front_path_for_face, selfie_path_for_face)
                logger.info("[KYC %s] Server-side face match (ref): %.1f%%", report_id, server_face_match)
                # If browser score is missing, fallback to server score
                if face_confidence == 0:
                    face_confidence = server_face_match
                    face_note = f"Server-side match: {face_confidence:.1f}%"
            except Exception as exc:
                logger.warning("[KYC %s] Server-side face match error: %s", report_id, exc)

        # Cleanup temp files
        for temp_path in [selfie_path_for_face, front_path_for_face]:
            if temp_path and temp_path.startswith(tempfile.gettempdir()):
                try:
                    os.remove(temp_path)
                except Exception:
                    pass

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
            "City": None,  # Will be extracted from ID
        }
        
        # Remove empty fields
        expected_data = {k: v for k, v in expected_data.items() if v}

        ocr_result = analyze_id_document(
            front_b64=report.id_front_b64, 
            back_b64=report.id_back_b64, 
            expected_data=expected_data,
            selfie_b64=report.selfie_b64
        )

        ocr_data = ocr_result.get("extracted", {})
        ai_validation = ocr_result.get("ai_validation", {})
        ai_confidence = ai_validation.get("confidence_score", 0.0) if isinstance(ai_validation, dict) else 0.0
        
        report.ocr_extracted_data = ocr_data
        logger.info("[KYC %s] OCR AI complete. Summary: %s | Confidence: %.1f%%", 
                    report_id, ai_validation.get("summary") if ai_validation else "N/A", ai_confidence)

        # ------------------------------------------------------------------
        # 3. Cross-validation against researcher profile
        # ------------------------------------------------------------------
        threshold = getattr(settings, "KYC_FACE_MATCH_THRESHOLD", 70.0)

        from app.services.kyc_service import validate_kyc_data
        validation_results = validate_kyc_data(
            user=user,
            researcher_or_org=researcher,
            ocr_data=ocr_data,
            face_confidence=face_confidence,
            face_threshold=threshold,
            ai_validation=ai_validation,
        )

        # ------------------------------------------------------------------
        # 4. Compute rating, risk, and detailed reasoning
        # ------------------------------------------------------------------
        # AI Face match score fallback: If browser score is missing/low but AI is confident
        ai_face_score = ai_validation.get("face_match_confidence", 0.0)
        if face_confidence < threshold and ai_face_score >= 80.0:
            face_confidence = ai_face_score
            face_note = f"AI Vision face match: {face_confidence:.1f}%"
            # Re-sync facial match result in the validation_results list
            for r in validation_results:
                if r["field"] == "Facial Match":
                    r["ocr_value"] = f"{face_confidence:.1f}%"
                    r["status"] = "PASS"
                    break

        # Points-based rating: PASS=1.0, WARN=0.5, FAIL=0.0
        # Skip certain fields requested by user (Address, City, Document Expiry)
        skip_rating_fields = ["Address", "City", "Document Expiry"]
        total_points = 0.0
        rated_checks = 0
        for vr in validation_results:
            if vr.get("field") in skip_rating_fields:
                continue
            
            status = vr.get("status")
            rated_checks += 1
            if status == "PASS":
                total_points += 1.0
            elif status == "WARN":
                total_points += 0.5
            # FAIL = 0.0
        
        rating = (total_points / rated_checks * 10.0) if rated_checks > 0 else 0.0
        rating = round(rating, 1)

        if rating >= 8.0:
            risk_level = "LOW"
        elif rating >= 5.0:
            risk_level = "MEDIUM"
        else:
            risk_level = "HIGH"

        # Count results for reasoning
        fail_count = sum(1 for r in validation_results if r.get("status") == "FAIL")
        warn_count = sum(1 for r in validation_results if r.get("status") == "WARN")
        pass_count = sum(1 for r in validation_results if r.get("status") == "PASS")

        # Build detailed reasoning
        reasoning_lines = []
        reasoning_lines.append(f"=== KYC AI Verification Report ===")
        reasoning_lines.append(f"Face Match: {face_confidence:.1f}% (threshold: {threshold:.0f}%) — {'PASS' if face_confidence >= threshold else 'FAIL'}")
        reasoning_lines.append(f"AI OCR Confidence: {ai_confidence:.1f}%")
        reasoning_lines.append(f"Validation Results: {pass_count} PASS, {warn_count} WARN, {fail_count} FAIL")
        reasoning_lines.append("")
        
        if ai_validation.get("notes"):
            reasoning_lines.append(f"AI Assessment: {ai_validation.get('notes')}")
        
        reasoning_lines.append("Field-by-field breakdown:")
        for vr in validation_results:
            status_emoji = {"PASS": "✅", "WARN": "⚠️", "FAIL": "❌", "SKIPPED": "⏭️"}.get(vr.get("status"), "❓")
            reasoning_lines.append(f"  {status_emoji} {vr.get('field')}: {vr.get('note') or vr.get('status')}")
        
        if fail_count > 0:
            reasoning_lines.append(f"\n⚠️ {fail_count} critical failure(s) detected. Manual review strongly recommended.")
        elif warn_count > 0:
            reasoning_lines.append(f"\nℹ️ {warn_count} warning(s) detected. Review advised.")
        else:
            reasoning_lines.append("\n✅ All checks passed. Submission looks genuine.")

        detailed_reasoning = "\n".join(reasoning_lines)

        # Ensure we always have non-empty notes and summary to prevent backfill overwrites
        ai_assessment = "OCR validation was not completed fully."
        ai_summary_val = "MODERATE"
        
        if ai_validation:
            ai_assessment = ai_validation.get("notes") or "AI provided no specific assessment notes."
            ai_summary_val = ai_validation.get("summary") or "MODERATE"
            
        report.ai_summary = ai_summary_val
        report.ai_notes = ai_assessment
        report.ai_confidence_score = ai_confidence
        report.risk_level = risk_level
        report.verification_rating = rating
        report.detailed_reasoning = detailed_reasoning

        report.face_match_confidence = face_confidence
        report.validation_results = [dict(r) for r in validation_results]
        report.overall_status = KYCStatus.PENDING_ADMIN_REVIEW
        db.commit()

        logger.info("[KYC %s] Processing complete — rating=%.1f/10, risk=%s, awaiting admin review.", 
                    report_id, rating, risk_level)
        return {
            "report_id": report_id,
            "face_confidence": face_confidence,
            "ocr_fields_extracted": sum(1 for v in ocr_data.values() if v),
            "validation_checks": len(validation_results),
            "rating": rating,
            "risk_level": risk_level,
            "status": "PENDING_ADMIN_REVIEW",
        }

    except Exception as exc:
        logger.exception("[KYC %s] Processing failed: %s", report_id, exc)
        try:
            self.retry(exc=exc)
        except self.MaxRetriesExceededError:
            if "report" in dir() and report:
                report.overall_status = KYCStatus.PENDING_ADMIN_REVIEW
                report.admin_feedback = "Automated processing failed after 3 retries — manual review required."
                db.commit()
        return {"error": str(exc)}
    finally:
        db.close()
