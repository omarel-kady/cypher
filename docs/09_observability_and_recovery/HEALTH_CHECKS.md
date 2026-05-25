# Health Checks — Service Health Verification

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `health`, `checks`, `endpoints`, `monitoring`
- **Related Links:** [MONITORING.md](MONITORING.md), [FAILOVER_AND_RECOVERY.md](FAILOVER_AND_RECOVERY.md)
- **Last Updated:** 2026-05-23

---

## 1. Health Check Endpoint

```
GET /health
```

### Response (Healthy)
```json
{
  "status": "healthy",
  "version": "2.0.0",
  "timestamp": "2026-05-20T18:50:00Z",
  "checks": {
    "database": { "status": "up", "latency_ms": 5 },
    "redis": { "status": "up", "latency_ms": 2 },
    "celery": { "status": "up", "workers": 2 },
    "nim": { "status": "up", "calls_remaining": 12 }
  }
}
```

### Response (Degraded)
```json
{
  "status": "degraded",
  "version": "2.0.0",
  "timestamp": "2026-05-20T18:50:00Z",
  "checks": {
    "database": { "status": "up", "latency_ms": 5 },
    "redis": { "status": "up", "latency_ms": 2 },
    "celery": { "status": "up", "workers": 1 },
    "nim": { "status": "down", "error": "Rate limit exceeded" }
  }
}
```

---

## 2. Component Checks

| Component | Check Method | Healthy Condition |
|---|---|---|
| **PostgreSQL** | `SELECT 1` query | Response < 100ms |
| **Redis** | `PING` command | Response = `PONG` |
| **Celery** | `inspect.ping()` | At least 1 worker responds |
| **NIM API** | Check rate limit counter in Redis | Calls remaining > 0 |
| **File Storage** | Write/read test file | Success within 500ms |

---

## 3. Health Status Levels

| Status | HTTP Code | Condition |
|---|---|---|
| `healthy` | 200 | All components operational |
| `degraded` | 200 | Core services up, optional services down (NIM) |
| `unhealthy` | 503 | Core service down (DB, Redis, or API) |

---

## 4. Startup Checks

Before the FastAPI application accepts traffic, it verifies:

1. ✅ Database connection established
2. ✅ Alembic migrations are at HEAD
3. ✅ Redis connection established
4. ✅ Upload directory exists and is writable
5. ✅ JWT secret key is configured
6. ⚠️ NIM API key (optional — degrades gracefully)
7. ⚠️ Firebase service account JSON (optional — SMS MFA unavailable if missing)

---

## 5. Monitoring Integration

| Tool | Endpoint | Interval |
|---|---|---|
| Uptime monitor | `GET /health` | 60 seconds |
| Load balancer | `GET /health` | 30 seconds |
| Admin dashboard | `GET /health` (displayed) | 30 seconds |
| Alert system | `GET /health` (parsed) | 60 seconds |
