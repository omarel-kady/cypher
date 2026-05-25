# Observability — Structured Logging & Distributed Tracing

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `observability`, `logging`, `tracing`, `redis`, `structured`
- **Related Links:** [MONITORING.md](MONITORING.md), [AUDIT_LOGGING.md](../04_security_and_vpn/AUDIT_LOGGING.md)
- **Last Updated:** 2026-05-23

---

## 1. Logging Architecture

```mermaid
graph TD
    App[FastAPI App] --> Logger[Python logging module]
    Celery[Celery Workers] --> Logger
    Logger --> Console[Console Output structured JSON]
    Logger --> File[Log Files rotating]
    Logger --> Redis[Redis log channel optional]
```

---

## 2. Structured Log Format

All logs use JSON format for machine parsing:

```json
{
  "timestamp": "2026-05-20T18:50:00Z",
  "level": "INFO",
  "logger": "app.routers.reports",
  "message": "Report submitted successfully",
  "request_id": "req-uuid-1234",
  "user_id": "user-uuid-5678",
  "method": "POST",
  "path": "/reports",
  "status_code": 201,
  "duration_ms": 145,
  "ip": "192.168.1.100"
}
```

---

## 3. Log Levels

| Level | Usage | Example |
|---|---|---|
| `DEBUG` | Development only — detailed internal state | Variable values, SQL queries |
| `INFO` | Normal operations | Request completed, task started |
| `WARNING` | Unusual but recoverable | Rate limit approached, retry triggered |
| `ERROR` | Operation failed | NIM API error, database connection lost |
| `CRITICAL` | System-wide failure | Worker crash, complete service outage |

---

## 4. Request Tracing

Every HTTP request is assigned a unique `request_id` via middleware:

```python
@app.middleware("http")
async def add_request_id(request: Request, call_next):
    request_id = str(uuid.uuid4())
    request.state.request_id = request_id
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response
```

This `request_id` propagates through:
- REST handler logs
- Service layer logs
- Celery task logs (passed as task argument)
- Database query logs

---

## 5. Redis Trace Keys

| Key Pattern | Value | TTL | Purpose |
|---|---|---|---|
| `trace:{request_id}` | JSON log array | 1 hour | Request lifecycle trace |
| `trace:celery:{task_id}` | JSON log array | 1 hour | Task execution trace |
| `metrics:api:response_times` | Sorted set | 24 hours | Response time percentiles |

---

## 6. Log Rotation

| Target | Rotation | Retention |
|---|---|---|
| Console | None (stdout) | Container runtime |
| Application log file | Daily rotation, 100MB max | 30 days |
| Error log file | Daily rotation, 50MB max | 90 days |
| Celery worker log | Daily rotation, 100MB max | 14 days |
