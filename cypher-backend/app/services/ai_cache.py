"""
Redis-backed cache, rate limiter, and observability layer for NVIDIA NIM AI calls.

Fixes over v1:
  - Cache keys include a version token (entity updated_at) → stale results never served
  - Rate limiting uses an atomic Lua script → no race-condition bypass under parallel requests
  - cache_get / cache_set accept an optional version= kwarg
  - Observability: latency_ms, cache_hit, success tracked per call
  - Cost estimates tracked per model call
"""

import hashlib
import json
import logging
import time
from typing import Any, Optional

logger = logging.getLogger(__name__)

_CACHE_TTL_SECONDS = 86_400        # 24 hours
_RATE_WINDOW_SECONDS = 3600        # 1 hour

# Approximate cost per 1 K tokens (USD) for cost tracking
_MODEL_COST_PER_1K = {
    "deepseek-ai/deepseek-r1":                   0.004,
    "deepseek-ai/deepseek-r1-distill-llama-8b":  0.0002,
    "meta/llama-3.1-405b-instruct":              0.016,
    "microsoft/phi-3-vision-128k-instruct":      0.002,
}


def _get_redis():
    from app.config import get_settings
    import redis
    s = get_settings()
    return redis.from_url(s.REDIS_URL, decode_responses=True, socket_connect_timeout=2)


# ── Cache ─────────────────────────────────────────────────────────────────────

def _cache_key(model: str, version: str, *inputs: str) -> str:
    """
    Key includes:
      - model name
      - version token (e.g. str(bug.updated_at) or str(report.updated_at))
      - SHA-256 of all content inputs

    When an entity is updated, its updated_at changes → different key → cache miss →
    fresh LLM call. Old key expires after TTL; no manual invalidation needed.
    """
    raw = model + "|" + version + "|" + "|".join(inputs)
    digest = hashlib.sha256(raw.encode()).hexdigest()[:24]
    return f"nim:cache:{digest}"


def cache_get(model: str, *inputs: str, version: str = "v1") -> Optional[Any]:
    """Return cached result (dict or str), or None on miss. Logs cache hit for metrics."""
    start = time.monotonic()
    try:
        r = _get_redis()
        raw = r.get(_cache_key(model, version, *inputs))
        latency_ms = int((time.monotonic() - start) * 1000)
        if raw:
            _record_metric("cache_hit", model=model, latency_ms=latency_ms)
            return json.loads(raw)
        _record_metric("cache_miss", model=model, latency_ms=latency_ms)
    except Exception as exc:
        logger.debug("AI cache GET error: %s", exc)
    return None


def cache_set(model: str, *inputs: str, value: Any, version: str = "v1") -> None:
    """Store result keyed by model + version + content hash."""
    try:
        r = _get_redis()
        r.setex(_cache_key(model, version, *inputs), _CACHE_TTL_SECONDS, json.dumps(value))
    except Exception as exc:
        logger.debug("AI cache SET error: %s", exc)


def cache_invalidate(model: str, *inputs: str, version: str = "v1") -> None:
    """Explicitly delete a cache entry (e.g. after admin decision reversal)."""
    try:
        r = _get_redis()
        r.delete(_cache_key(model, version, *inputs))
    except Exception as exc:
        logger.debug("AI cache DELETE error: %s", exc)


# ── Atomic rate limiter (Lua script — no race condition) ──────────────────────

# Atomic: INCR + EXPIRE in a single server-side script.
# Even if 100 requests arrive simultaneously, each gets a distinct incremented value.
_RATE_LUA = """
local key = KEYS[1]
local window = tonumber(ARGV[1])
local limit  = tonumber(ARGV[2])
local current = redis.call('INCR', key)
if current == 1 then
    redis.call('EXPIRE', key, window)
end
return current
"""


def _rate_key(user_id: str) -> str:
    return f"nim:rate:{user_id}"


def is_rate_limited(user_id: str) -> bool:
    """
    Atomically increment and check the sliding-window counter.
    Returns True when the user has exceeded NIM_RATE_LIMIT_PER_HOUR.
    Fails open (returns False) if Redis is unreachable.
    """
    from app.config import get_settings
    limit = get_settings().NIM_RATE_LIMIT_PER_HOUR
    try:
        r = _get_redis()
        current = r.eval(_RATE_LUA, 1, _rate_key(user_id), _RATE_WINDOW_SECONDS, limit)
        exceeded = int(current) > limit
        if exceeded:
            logger.warning("[RateLimit] user %s exceeded NIM limit (%d/hr)", user_id, limit)
        return exceeded
    except Exception as exc:
        logger.debug("AI rate limit check error (failing open): %s", exc)
        return False


def get_rate_usage(user_id: str) -> dict:
    """Return current call count and limit for display in the UI."""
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


# ── Observability ──────────────────────────────────────────────────────────────

_OBS_KEY_PREFIX = "nim:metrics:"
_OBS_TTL = 86_400 * 7   # keep 7 days of rolling metrics


def _record_metric(event: str, model: str = "", latency_ms: int = 0,
                   success: bool = True, tokens: int = 0) -> None:
    """
    Increment counters in Redis for dashboard/alerting.
    Keys: nim:metrics:calls, nim:metrics:errors, nim:metrics:cache_hits, nim:metrics:latency_sum
    """
    try:
        r = _get_redis()
        pipe = r.pipeline()
        pipe.incr(f"{_OBS_KEY_PREFIX}calls")
        pipe.expire(f"{_OBS_KEY_PREFIX}calls", _OBS_TTL)
        if event == "cache_hit":
            pipe.incr(f"{_OBS_KEY_PREFIX}cache_hits")
            pipe.expire(f"{_OBS_KEY_PREFIX}cache_hits", _OBS_TTL)
        if not success:
            pipe.incr(f"{_OBS_KEY_PREFIX}errors")
            pipe.expire(f"{_OBS_KEY_PREFIX}errors", _OBS_TTL)
        if latency_ms:
            pipe.incrbyfloat(f"{_OBS_KEY_PREFIX}latency_sum", latency_ms)
            pipe.expire(f"{_OBS_KEY_PREFIX}latency_sum", _OBS_TTL)
        if tokens and model in _MODEL_COST_PER_1K:
            cost = (tokens / 1000) * _MODEL_COST_PER_1K[model]
            pipe.incrbyfloat(f"{_OBS_KEY_PREFIX}cost_usd", cost)
            pipe.expire(f"{_OBS_KEY_PREFIX}cost_usd", _OBS_TTL)
        pipe.execute()
    except Exception:
        pass  # metrics are best-effort — never crash the main flow


def record_nim_call(model: str, latency_ms: int, success: bool, tokens: int = 0) -> None:
    """Call this after every NIM API call to track latency and success rate."""
    _record_metric(
        "call" if success else "error",
        model=model, latency_ms=latency_ms, success=success, tokens=tokens,
    )


def get_metrics() -> dict:
    """Return aggregated AI call metrics for the Super Admin dashboard."""
    try:
        r = _get_redis()
        calls      = int(r.get(f"{_OBS_KEY_PREFIX}calls") or 0)
        errors     = int(r.get(f"{_OBS_KEY_PREFIX}errors") or 0)
        hits       = int(r.get(f"{_OBS_KEY_PREFIX}cache_hits") or 0)
        latsum     = float(r.get(f"{_OBS_KEY_PREFIX}latency_sum") or 0)
        cost       = float(r.get(f"{_OBS_KEY_PREFIX}cost_usd") or 0)
        avg_lat    = round(latsum / calls, 1) if calls else 0
        hit_rate   = round(hits / calls * 100, 1) if calls else 0
        success_rt = round((calls - errors) / calls * 100, 1) if calls else 100
        return {
            "total_calls":        calls,
            "errors":             errors,
            "cache_hits":         hits,
            "cache_hit_rate_pct": hit_rate,
            "avg_latency_ms":     avg_lat,
            "success_rate_pct":   success_rt,
            "estimated_cost_usd": round(cost, 4),
        }
    except Exception:
        return {}
