"""
Redis-backed cache and rate limiter for NVIDIA NIM AI calls.

  Cache:  Results are stored for 24 hours keyed by (model, input_hash).
          Saves cost and latency on duplicate/similar analysis requests.

  Rate limiter: Per-user sliding window (default 20 calls/hour).
                Returns True when the limit is exceeded.
"""

import hashlib
import json
import logging
from typing import Any, Optional

logger = logging.getLogger(__name__)

_CACHE_TTL_SECONDS = 86_400        # 24 hours
_RATE_WINDOW_SECONDS = 3600        # 1 hour


def _get_redis():
    from app.config import get_settings
    import redis
    s = get_settings()
    return redis.from_url(s.REDIS_URL, decode_responses=True, socket_connect_timeout=2)


# ── Cache ─────────────────────────────────────────────────────────────────────

def _cache_key(model: str, *inputs: str) -> str:
    raw = model + "|" + "|".join(inputs)
    digest = hashlib.sha256(raw.encode()).hexdigest()[:24]
    return f"nim:cache:{digest}"


def cache_get(model: str, *inputs: str) -> Optional[Any]:
    """Return cached result dict/str, or None on miss."""
    try:
        r = _get_redis()
        raw = r.get(_cache_key(model, *inputs))
        if raw:
            return json.loads(raw)
    except Exception as exc:
        logger.debug("AI cache GET error: %s", exc)
    return None


def cache_set(model: str, *inputs: str, value: Any) -> None:
    """Store result in Redis for _CACHE_TTL_SECONDS."""
    try:
        r = _get_redis()
        r.setex(_cache_key(model, *inputs), _CACHE_TTL_SECONDS, json.dumps(value))
    except Exception as exc:
        logger.debug("AI cache SET error: %s", exc)


# ── Rate limiter ───────────────────────────────────────────────────────────────

def _rate_key(user_id: str) -> str:
    return f"nim:rate:{user_id}"


def is_rate_limited(user_id: str) -> bool:
    """
    Return True when the user has exceeded NIM_RATE_LIMIT_PER_HOUR calls in the
    current rolling hour. Increments the counter on every call.
    """
    from app.config import get_settings
    limit = get_settings().NIM_RATE_LIMIT_PER_HOUR
    try:
        r = _get_redis()
        key = _rate_key(user_id)
        pipe = r.pipeline()
        pipe.incr(key)
        pipe.expire(key, _RATE_WINDOW_SECONDS)
        results = pipe.execute()
        current = results[0]
        return current > limit
    except Exception as exc:
        logger.debug("AI rate limit check error (allowing): %s", exc)
        return False  # fail open — don't block on Redis issues


def get_rate_usage(user_id: str) -> dict:
    """Return current call count and limit for display."""
    from app.config import get_settings
    limit = get_settings().NIM_RATE_LIMIT_PER_HOUR
    try:
        r = _get_redis()
        val = r.get(_rate_key(user_id))
        count = int(val) if val else 0
        ttl = r.ttl(_rate_key(user_id))
        return {"used": count, "limit": limit, "reset_in_seconds": max(ttl, 0)}
    except Exception:
        return {"used": 0, "limit": limit, "reset_in_seconds": _RATE_WINDOW_SECONDS}
