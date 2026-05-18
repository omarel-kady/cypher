"""
AI & Scoring Celery tasks.

Improvements over v1:
  - Idempotency: each scoring task acquires a Redis lock (NX + TTL) before applying
    points/penalties. If the lock already exists → task was already completed → skip.
    This prevents double-points even if Celery retries or the network duplicates a message.
  - Retry policy: exponential backoff (60s, 120s, 240s), max 3 attempts.
  - Dead-letter logging: after all retries exhausted, event is logged to a Redis list
    (`dlq:scoring`) for manual inspection.
  - analyze_report_ai now also records NIM call metrics via ai_cache.record_nim_call.
"""

from app.tasks.celery_app import celery_app
import logging
import time

logger = logging.getLogger(__name__)

# Idempotency lock TTL (seconds). Long enough so a slow retry doesn't re-run too early.
_LOCK_TTL = 3600   # 1 hour
_DLQ_KEY  = "dlq:scoring"
_DLQ_MAX  = 1000   # keep last 1000 failed events


def _make_db(database_url: str):
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    engine = create_engine(database_url)
    return sessionmaker(bind=engine)()


def _acquire_lock(redis_client, lock_key: str) -> bool:
    """
    Atomic NX+EX set. Returns True if this process acquired the lock (first run),
    False if lock already held (task already completed or is running).
    """
    return bool(redis_client.set(lock_key, "1", nx=True, ex=_LOCK_TTL))


def _get_redis():
    from app.config import get_settings
    import redis
    return redis.from_url(get_settings().REDIS_URL, socket_connect_timeout=2,
                          decode_responses=True)


# ── AI job status store ───────────────────────────────────────────────────────
_STATUS_TTL = 3600 * 24   # 24 hours


def set_ai_job_status(report_id: str, status: str, detail: str = "", engine: str = None) -> None:
    """Write job status to Redis: QUEUED | PROCESSING | DONE | FAILED."""
    import json, time
    try:
        r = _get_redis()
        key = f"ai:job:{report_id}"
        if engine:
            key = f"ai:job:{report_id}:{engine}"
        r.setex(
            key,
            _STATUS_TTL,
            json.dumps({"status": status, "detail": detail, "ts": time.time()}),
        )
    except Exception:
        pass


def get_ai_job_status(report_id: str, engine: str = None) -> dict:
    """Return current AI analysis status for a report."""
    import json
    try:
        r = _get_redis()
        key = f"ai:job:{report_id}"
        if engine:
            key = f"ai:job:{report_id}:{engine}"
        raw = r.get(key)
        if raw:
            return json.loads(raw)
    except Exception:
        pass
    return {"status": "UNKNOWN", "detail": "", "ts": 0}


def _send_to_dlq(event: str, details: dict) -> None:
    """Push a failed event to the Redis dead-letter queue for manual inspection."""
    import json
    try:
        r = _get_redis()
        payload = json.dumps({"event": event, "details": details, "ts": time.time()})
        r.lpush(_DLQ_KEY, payload)
        r.ltrim(_DLQ_KEY, 0, _DLQ_MAX - 1)
    except Exception:
        pass


# ── AI Analysis ───────────────────────────────────────────────────────────────

@celery_app.task(
    name="analyze_report_ai",
    bind=True,
    max_retries=3,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_backoff_max=300,
)
def analyze_report_ai(self, report_id: str, database_url: str, engine: str = None):
    """TF-IDF + NIM deepseek-r1 analysis for all bugs in a report."""
    set_ai_job_status(report_id, "PROCESSING", engine=engine)
    db = _make_db(database_url)
    t0 = time.monotonic()
    try:
        from app.services.ai_service import run_ai_analysis
        run_ai_analysis(db, report_id, engine=engine)
        latency_ms = int((time.monotonic() - t0) * 1000)
        logger.info("[AI] Completed %s analysis for report %s in %dms", engine or "all", report_id, latency_ms)
        from app.services.ai_cache import record_nim_call
        if not engine or engine == "nim":
            record_nim_call("deepseek-ai/deepseek-r1", latency_ms=latency_ms, success=True)
        set_ai_job_status(report_id, "DONE", f"Completed in {latency_ms}ms", engine=engine)
    except Exception as exc:
        latency_ms = int((time.monotonic() - t0) * 1000)
        logger.exception("[AI] Failed %s analysis for report %s: %s", engine or "all", report_id, exc)
        from app.services.ai_cache import record_nim_call
        if not engine or engine == "nim":
            record_nim_call("deepseek-ai/deepseek-r1", latency_ms=latency_ms, success=False)
        set_ai_job_status(report_id, "FAILED", str(exc)[:200], engine=engine)
        raise
    finally:
        db.close()


# ── Scoring ───────────────────────────────────────────────────────────────────

@celery_app.task(
    name="scoring.award_bug_points",
    bind=True,
    max_retries=3,
    autoretry_for=(Exception,),
    retry_backoff=True,      # 60s, 120s, 240s
    retry_backoff_max=300,
)
def award_bug_points_task(self, bug_id: str, report_id: str, program_id: str, database_url: str):
    """
    Award reputation points when a bug is ACCEPTED.
    Idempotency: guarded by a Redis NX lock keyed on bug_id.
    """
    lock_key = f"score:awarded:{bug_id}"
    try:
        r = _get_redis()
        if not _acquire_lock(r, lock_key):
            logger.info("[SCORE] Idempotency: points already awarded for bug %s — skipping", bug_id)
            return
    except Exception as redis_exc:
        # Redis unavailable: still run (without idempotency guard) rather than lose the event
        logger.warning("[SCORE] Could not check idempotency lock: %s — proceeding anyway", redis_exc)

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
        if self.request.retries >= self.max_retries:
            _send_to_dlq("award_bug_points", {"bug_id": bug_id, "error": str(exc)})
        raise
    finally:
        db.close()


@celery_app.task(
    name="scoring.apply_penalty",
    bind=True,
    max_retries=3,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_backoff_max=300,
)
def apply_penalty_task(self, researcher_id: str, reason: str, event_id: str, database_url: str):
    """
    Deduct penalty points for duplicate/invalid submissions.
    event_id is a unique string (e.g. f"penalty:{report_id}:{reason}") for idempotency.
    """
    lock_key = f"score:penalty:{event_id}"
    try:
        r = _get_redis()
        if not _acquire_lock(r, lock_key):
            logger.info("[SCORE] Idempotency: penalty %s already applied — skipping", event_id)
            return
    except Exception as redis_exc:
        logger.warning("[SCORE] Could not check penalty lock: %s — proceeding anyway", redis_exc)

    db = _make_db(database_url)
    try:
        from app.services.scoring_service import apply_penalty
        apply_penalty(db, researcher_id, reason)
        logger.info("[SCORE] Penalty %s applied to researcher %s", reason, researcher_id)
    except Exception as exc:
        logger.exception("[SCORE] apply_penalty_task failed: %s", exc)
        if self.request.retries >= self.max_retries:
            _send_to_dlq("apply_penalty", {"researcher_id": researcher_id, "reason": reason, "error": str(exc)})
        raise
    finally:
        db.close()


@celery_app.task(name="scoring.apply_decay", bind=True, max_retries=2)
def apply_decay_task(self, database_url: str):
    """Monthly: decay inactive researcher scores. Schedule via Celery beat."""
    lock_key = "score:decay:running"
    try:
        r = _get_redis()
        if not _acquire_lock(r, lock_key):
            logger.info("[SCORE] Decay already running — skipping duplicate execution")
            return
    except Exception:
        pass

    db = _make_db(database_url)
    try:
        from app.services.scoring_service import apply_decay
        n = apply_decay(db)
        logger.info("[SCORE] Decay applied to %d researchers", n)
    except Exception as exc:
        logger.exception("[SCORE] apply_decay_task failed: %s", exc)
        raise
    finally:
        db.close()
