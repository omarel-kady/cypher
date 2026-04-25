"""
Celery task for async Organization Document parsing using NVIDIA NIM Vision AI.
"""
from __future__ import annotations

import logging

from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(
    name="docs.process_org_document",
    bind=True,
    max_retries=3,
    default_retry_delay=30,
)
def process_org_document(self, document_id: bytes) -> dict:
    from app.database import get_db
    from app.models.verification import Verification_Document, VerificationStatus
    from app.services.nvidia_nim_service import analyze_organization_document
    from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid

    db = next(get_db())

    try:
        # Handle both string (from Celery JSON) and bytes
        db_id = document_id if isinstance(document_id, bytes) else uuid_to_bin(document_id)
        
        doc = db.query(Verification_Document).filter(
            Verification_Document.document_id == db_id
        ).first()

        if not doc:
            logger.error("Document %s not found", document_id)
            return {"error": "document_not_found"}

        logger.info("[DOC %s] Running NIM Vision AI analysis", document_id)
        
        # Analyze Document
        score, feedback = analyze_organization_document(
            file_path=doc.file_path,
            document_type=doc.document_type.value,
            user_description=doc.user_description or "No description provided."
        )

        # Update Database
        doc.ai_analysis_score = score
        doc.ai_analysis_feedback = feedback
        db.commit()

        logger.info(
            "[DOC %s] NIM Vision AI analysis complete. Score=%s", document_id, score
        )
        return {
            "document_id": document_id if isinstance(document_id, str) else document_id.hex(),
            "score": score,
            "status": doc.verification_status.value
        }

    except Exception as exc:
        logger.exception("[DOC %s] AI Processing failed: %s", document_id, exc)
        try:
            self.retry(exc=exc)
        except self.MaxRetriesExceededError:
            if "doc" in dir() and doc:
                doc.ai_analysis_score = "MODERATE"
                doc.ai_analysis_feedback = f"AI processing failed after retries: {str(exc)}"
                db.commit()
        return {"error": str(exc)}
    finally:
        db.close()
