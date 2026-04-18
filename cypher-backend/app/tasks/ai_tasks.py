from app.tasks.celery_app import celery_app
import logging
from app.config import settings

logger = logging.getLogger(__name__)

@celery_app.task(name="analyze_report_ai")
def analyze_report_ai(report_id: str, database_url: str):
    """
    Celery task: TF-IDF duplicate detection + AI CVSS suggestion.
    Triggered after a new Vulnerability_Report is submitted.
    """
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    engine = create_engine(database_url)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        from app.services.ai_service import run_ai_analysis
        run_ai_analysis(db, report_id)
        logger.info(f"[AI] Completed analysis for report {report_id}")
    except Exception as e:
        logger.error(f"[AI] Failed analysis for report {report_id}: {e}")
    finally:
        db.close()
