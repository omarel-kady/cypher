from app.tasks.celery_app import celery_app
import logging
from app.config import settings

logger = logging.getLogger(__name__)


def _make_db(database_url: str):
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    engine = create_engine(database_url)
    return sessionmaker(bind=engine)()


@celery_app.task(name="analyze_report_ai")
def analyze_report_ai(report_id: str, database_url: str):
    """TF-IDF + NIM deepseek-r1 analysis for all bugs in a report."""
    db = _make_db(database_url)
    try:
        from app.services.ai_service import run_ai_analysis
        run_ai_analysis(db, report_id)
        logger.info("[AI] Completed analysis for report %s", report_id)
    except Exception as exc:
        logger.error("[AI] Failed analysis for report %s: %s", report_id, exc)
    finally:
        db.close()


@celery_app.task(name="scoring.award_bug_points", bind=True, max_retries=3)
def award_bug_points_task(self, bug_id: str, report_id: str, program_id: str, database_url: str):
    """
    Award reputation points to the researcher when a bug is accepted.
    Called from the triage router after decision = ACCEPTED.
    """
    db = _make_db(database_url)
    try:
        from app.utils.uuid_helpers import uuid_to_bin
        from app.services.scoring_service import award_bug_points
        points = award_bug_points(
            db,
            bug_id=uuid_to_bin(bug_id),
            report_id=uuid_to_bin(report_id),
            program_id=uuid_to_bin(program_id),
        )
        logger.info("[SCORE] Awarded %.2f pts for bug %s", points, bug_id)
    except Exception as exc:
        logger.exception("[SCORE] award_bug_points_task failed: %s", exc)
        try:
            self.retry(exc=exc, countdown=60)
        except self.MaxRetriesExceededError:
            pass
    finally:
        db.close()


@celery_app.task(name="scoring.apply_penalty")
def apply_penalty_task(researcher_id: str, reason: str, database_url: str):
    """Deduct penalty points for duplicate/invalid submissions."""
    db = _make_db(database_url)
    try:
        from app.services.scoring_service import apply_penalty
        apply_penalty(db, researcher_id, reason)
    except Exception as exc:
        logger.exception("[SCORE] apply_penalty_task failed: %s", exc)
    finally:
        db.close()


@celery_app.task(name="scoring.apply_decay")
def apply_decay_task(database_url: str):
    """Monthly: decay inactive researcher scores. Schedule via Celery beat."""
    db = _make_db(database_url)
    try:
        from app.services.scoring_service import apply_decay
        n = apply_decay(db)
        logger.info("[SCORE] Decay applied to %d researchers", n)
    except Exception as exc:
        logger.exception("[SCORE] apply_decay_task failed: %s", exc)
    finally:
        db.close()
