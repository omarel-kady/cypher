import logging
from app.tasks.celery_app import celery_app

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


@celery_app.task(name="recalculate_reputation")
def recalculate_reputation(target_id: str, target_type: str, database_url: str):
    """
    Recalculate reputation score for a researcher or organization after a new review.
    target_type: 'researcher' | 'organization'
    """
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    engine = create_engine(database_url)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        from app.services.reputation_service import recalculate_entity_reputation
        recalculate_entity_reputation(db, target_id, target_type)
        logger.info(f"[REPUTATION] Recalculated {target_type} {target_id}")
    except Exception as e:
        logger.error(f"[REPUTATION] Failed for {target_type} {target_id}: {e}")
    finally:
        db.close()


@celery_app.task(name="process_withdrawal")
def process_withdrawal(withdrawal_id: str, database_url: str):
    """Process a researcher withdrawal request. Stub: marks as COMPLETED after validation."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    from datetime import datetime, timezone

    engine = create_engine(database_url)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        from app.models.withdrawal import Withdrawal, WithdrawalStatus
        from app.utils.uuid_helpers import uuid_to_bin

        w = db.query(Withdrawal).filter(Withdrawal.withdrawal_id == uuid_to_bin(withdrawal_id)).first()
        if w:
            # Stub: In production, call bank/telecom API here
            logger.info(f"[WITHDRAWAL] Processing {withdrawal_id} via {w.method}")
            w.status = WithdrawalStatus.COMPLETED
            w.processed_at = datetime.now(timezone.utc)
            db.commit()
    except Exception as e:
        logger.error(f"[WITHDRAWAL] Failed processing {withdrawal_id}: {e}")
    finally:
        db.close()
