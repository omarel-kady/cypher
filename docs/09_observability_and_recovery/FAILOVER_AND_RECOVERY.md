# Failover & Recovery — Disaster Recovery Procedures

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `failover`, `recovery`, `disaster`, `redis`, `database`, `celery`
- **Related Links:** [BACKUPS.md](BACKUPS.md), [MONITORING.md](MONITORING.md)
- **Last Updated:** 2026-05-20

---

## 1. Component Failure Matrix

| Component | Impact | Recovery Strategy | RTO |
|---|---|---|---|
| **FastAPI** | API unavailable | Auto-restart via process manager | < 1 min |
| **PostgreSQL** | All data operations fail | Restore from backup + replay WAL | < 30 min |
| **Redis** | Cache/queue/sessions lost | Redis restart + warm cache | < 5 min |
| **Celery Worker** | AI pipeline stops | Auto-restart, tasks re-queued | < 2 min |
| **NIM API** | AI analysis degraded | Automatic failover to local NLP | Immediate |
| **WireGuard** | VPN sessions drop | Service restart + peer re-sync | < 5 min |

---

## 2. PostgreSQL Recovery

### Failure: Connection Pool Exhausted
```bash
# Check active connections
SELECT count(*) FROM pg_stat_activity;

# Kill idle connections older than 10 minutes
SELECT pg_terminate_backend(pid) 
FROM pg_stat_activity 
WHERE state = 'idle' AND query_start < NOW() - INTERVAL '10 minutes';

# Restart connection pool (restart FastAPI)
```

### Failure: Data Corruption
1. Stop all services immediately
2. Identify corruption extent via `pg_amcheck`
3. Restore from latest backup (see [BACKUPS.md](BACKUPS.md))
4. Replay WAL logs to point-in-time
5. Verify data integrity
6. Restart services

---

## 3. Redis Recovery

### Failure: Redis Process Crash
```bash
# Restart Redis
redis-server --loadmodule /path/to/module.so

# Verify connectivity
redis-cli ping  # Should return PONG
```

### Impact of Redis Loss
| Data Lost | Recovery |
|---|---|
| Session tokens | All users must re-login |
| Presence data | Rebuilt automatically on reconnect |
| Rate limit counters | Reset to zero (temporary over-quota) |
| Celery task queue | In-progress tasks lost — must re-submit reports |
| AI toggle settings | Fall back to `.env` defaults |

---

## 4. Celery Worker Recovery

### Failure: Worker Crash
```bash
# Check worker status
celery -A app.tasks.celery_app inspect active

# Restart worker
celery -A app.tasks.celery_app worker --loglevel=info --pool=solo

# Check unprocessed tasks
celery -A app.tasks.celery_app inspect reserved
```

### Task Recovery
- Tasks in Redis queue are preserved across worker restarts
- Tasks mid-execution when worker crashes are lost — report stays in `SUBMITTED` state
- Admin can manually re-trigger AI analysis for stuck reports

---

## 5. Full System Recovery Procedure

```mermaid
graph TD
    Start[System Outage Detected] --> Assess[Assess Component Status]
    Assess --> DB{Database OK?}
    DB -->|No| RestoreDB[Restore from Backup]
    DB -->|Yes| Redis{Redis OK?}
    RestoreDB --> Redis
    Redis -->|No| RestartRedis[Restart Redis]
    Redis -->|Yes| API{API OK?}
    RestartRedis --> API
    API -->|No| RestartAPI[Restart FastAPI]
    API -->|Yes| Workers{Workers OK?}
    RestartAPI --> Workers
    Workers -->|No| RestartWorkers[Restart Celery]
    Workers -->|Yes| Verify[Run Health Checks]
    RestartWorkers --> Verify
    Verify --> Done[System Operational]
```
