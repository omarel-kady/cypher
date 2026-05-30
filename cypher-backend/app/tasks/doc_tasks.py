"""
Celery task for async Organization Document parsing using NVIDIA NIM Vision AI.
"""
from __future__ import annotations

import logging

from celery import Task
from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(
    name="docs.process_org_document",
    bind=True,
    max_retries=3,
    default_retry_delay=30,
)
def process_org_document(self: Task, document_id: bytes | str) -> dict:
    from app.database import get_db
    from app.models.verification import Verification_Document
    from app.services.nvidia_nim_service import analyze_organization_document
    from app.utils.uuid_helpers import uuid_to_bin
    from celery.exceptions import MaxRetriesExceededError

    db = next(get_db())
    doc: Verification_Document | None = None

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
        
        # Cast fields to avoid Pyright warnings
        doc_file_path = str(doc.file_path)
        doc_type = str(doc.document_type.value)
        doc_user_description = str(doc.user_description or "No description provided.")

        # Restore file from database if it does not exist on disk
        import os
        if not os.path.exists(doc_file_path):
            rel_path = doc_file_path.replace("\\", "/")
            from app.config import settings
            upload_prefix = settings.UPLOAD_DIR.replace("\\", "/")
            if rel_path.startswith(upload_prefix):
                rel_path = rel_path[len(upload_prefix):].lstrip("/")
            if rel_path.startswith("uploads/"):
                rel_path = rel_path[len("uploads/"):].lstrip("/")
            
            from sqlalchemy import text
            res = db.execute(
                text("SELECT file_data FROM file_storage WHERE path = :path"),
                {"path": rel_path}
            ).first()
            
            if res:
                os.makedirs(os.path.dirname(doc_file_path), exist_ok=True)
                with open(doc_file_path, "wb") as f:
                    f.write(res.file_data)
                logger.info("[DOC %s] Restored document file from database to %s", document_id, doc_file_path)
            else:
                logger.error("[DOC %s] Document file not found on disk or in database: %s", document_id, rel_path)

        # Analyze Document
        score, feedback = analyze_organization_document(
            file_path=doc_file_path,
            document_type=doc_type,
            user_description=doc_user_description
        )

        # Update Database
        doc.ai_analysis_score = score  # type: ignore
        doc.ai_analysis_feedback = feedback  # type: ignore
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
        if self is not None:
            try:
                self.retry(exc=exc)
            except MaxRetriesExceededError:
                if doc is not None:
                    doc.ai_analysis_score = None  # type: ignore
                    doc.ai_analysis_feedback = f"AI processing failed after retries: {str(exc)}"  # type: ignore
                    db.commit()
        else:
            if doc is not None:
                doc.ai_analysis_score = None  # type: ignore
                doc.ai_analysis_feedback = f"AI processing failed (FastAPI fallback): {str(exc)}"  # type: ignore
                db.commit()
        return {"error": str(exc)}
    finally:
        db.close()
