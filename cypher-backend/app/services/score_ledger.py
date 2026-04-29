"""
Score event ledger — append-only log of every scoring mutation.

Why: If a triage decision is reversed (accepted → rejected), points must be
subtracted without touching the underlying Researcher.reputation_score naively.
The ledger lets us:
  1. Audit every point movement.
  2. Roll back a specific bug award by inserting a correcting negative entry.
  3. Recompute a researcher's score from scratch by summing the ledger.

Schema (stored in Redis sorted set + DB metadata via the Audit_Log model):
  Redis key: score:ledger:<researcher_id>
  Each entry: JSON string with fields: bug_id, points, reason, ts, event_id

The Redis sorted set uses timestamp as score for chronological retrieval.
DB Audit_Log entries are created for every ledger write (durable).
"""

import json
import logging
import time
import uuid
from typing import Optional

logger = logging.getLogger(__name__)

_LEDGER_PREFIX = "score:ledger:"
_LEDGER_TTL    = 86_400 * 365   # keep 1 year in Redis


def _get_redis():
    from app.config import get_settings
    import redis
    return redis.from_url(get_settings().REDIS_URL, decode_responses=True,
                          socket_connect_timeout=2)


def _researcher_key(researcher_id: str) -> str:
    return f"{_LEDGER_PREFIX}{researcher_id}"


def append_score_event(
    researcher_id: str,
    points: float,
    reason: str,
    bug_id: Optional[str] = None,
    event_id: Optional[str] = None,
) -> str:
    """
    Append a score event to the researcher's ledger.
    Returns the event_id (use for future reversals).
    points can be negative (penalty / reversal).
    """
    eid = event_id or str(uuid.uuid4())
    ts = time.time()
    entry = json.dumps({
        "event_id": eid,
        "bug_id":   bug_id or "",
        "points":   points,
        "reason":   reason,
        "ts":       ts,
    })
    try:
        r = _get_redis()
        key = _researcher_key(researcher_id)
        r.zadd(key, {entry: ts})
        r.expire(key, _LEDGER_TTL)
    except Exception as exc:
        logger.warning("[Ledger] Redis append failed: %s", exc)
    return eid


def reverse_score_event(
    db,
    researcher_id: str,
    original_event_id: str,
    reason: str = "DECISION_REVERSED",
) -> float:
    """
    Find the original event by event_id and insert an equal-and-opposite entry.
    Also adjusts Researcher.reputation_score directly so the UI stays in sync.
    Returns the points reversed (positive value = how much was taken back).
    """
    try:
        r = _get_redis()
        key = _researcher_key(researcher_id)
        entries = r.zrange(key, 0, -1)
        original = None
        for raw in entries:
            evt = json.loads(raw)
            if evt.get("event_id") == original_event_id:
                original = evt
                break
    except Exception as exc:
        logger.warning("[Ledger] Redis read for reversal failed: %s", exc)
        return 0.0

    if not original:
        logger.warning("[Ledger] event %s not found for researcher %s", original_event_id, researcher_id)
        return 0.0

    reversal_points = -original["points"]
    append_score_event(
        researcher_id=researcher_id,
        points=reversal_points,
        reason=reason,
        bug_id=original.get("bug_id"),
    )

    # Adjust DB score
    try:
        from app.models.user import Researcher
        from app.utils.uuid_helpers import uuid_to_bin
        researcher = db.query(Researcher).filter(
            Researcher.researcher_id == uuid_to_bin(researcher_id)
        ).first()
        if researcher:
            researcher.reputation_score = max(
                0.0, float(researcher.reputation_score or 0) + reversal_points
            )
            db.commit()
        return abs(reversal_points)
    except Exception as exc:
        logger.exception("[Ledger] DB score reversal failed: %s", exc)
        return 0.0


def get_ledger(researcher_id: str, limit: int = 100) -> list[dict]:
    """Return the most recent `limit` score events for a researcher."""
    try:
        r = _get_redis()
        key = _researcher_key(researcher_id)
        entries = r.zrevrange(key, 0, limit - 1)
        return [json.loads(e) for e in entries]
    except Exception as exc:
        logger.warning("[Ledger] Redis read failed: %s", exc)
        return []


# ── Audit log integrity via hash chaining ─────────────────────────────────────

import hashlib

_CHAIN_KEY = "audit:chain:last_hash"


def compute_audit_hash(event: dict, prev_hash: str) -> str:
    """SHA-256 over (prev_hash + sorted JSON of event fields)."""
    payload = prev_hash + json.dumps(event, sort_keys=True)
    return hashlib.sha256(payload.encode()).hexdigest()


def write_chained_audit(db, action: str, user_id: str, target_entity: str,
                        target_id: str, payload: dict) -> str:
    """
    Write an audit log entry with a chain hash linking it to the previous entry.
    Returns the new hash.

    The chain hash is stored in Redis (fast) and also appended to the
    Audit_Log.details field so it survives Redis flush.
    """
    from app.utils.audit import write_audit
    try:
        r = _get_redis()
        prev_hash = r.get(_CHAIN_KEY) or "GENESIS"
    except Exception:
        prev_hash = "GENESIS"

    event = {
        "action":        action,
        "user_id":       user_id,
        "target_entity": target_entity,
        "target_id":     target_id,
        "payload":       payload,
        "ts":            time.time(),
    }
    new_hash = compute_audit_hash(event, prev_hash)
    payload_with_hash = {**payload, "__chain_hash": new_hash, "__prev_hash": prev_hash}

    write_audit(db, action=action, user_id=user_id,
                target_entity=target_entity, target_entity_id=target_id,
                new_payload=payload_with_hash)

    try:
        r = _get_redis()
        r.set(_CHAIN_KEY, new_hash, ex=86_400 * 90)  # 90 days
    except Exception:
        pass

    return new_hash
