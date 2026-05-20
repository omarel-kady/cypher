# Monitoring — System Metrics & Endpoint Health

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `monitoring`, `metrics`, `health`, `endpoints`, `workers`
- **Related Links:** [OBSERVABILITY.md](OBSERVABILITY.md), [HEALTH_CHECKS.md](HEALTH_CHECKS.md)
- **Last Updated:** 2026-05-20

---

## 1. Monitored Components

| Component | Metrics | Check Interval |
|---|---|---|
| FastAPI Backend | Response time, error rate, request count | Continuous |
| PostgreSQL | Connection pool, query latency, active connections | 30 seconds |
| Redis | Memory usage, connected clients, key count | 30 seconds |
| Celery Workers | Queue depth, task success/failure rate, worker count | 30 seconds |
| NIM API | Response time, rate limit remaining, error count | Per request |
| VPN Server | Active peers, bandwidth usage, handshake success | 60 seconds |

---

## 2. API Endpoint Metrics

| Metric | Description | Alert Threshold |
|---|---|---|
| `http_request_duration_p50` | Median response time | Informational |
| `http_request_duration_p95` | 95th percentile response time | > 500ms |
| `http_request_duration_p99` | 99th percentile response time | > 2000ms |
| `http_requests_total` | Total request count by endpoint | Informational |
| `http_errors_total` | Total 4xx/5xx responses | > 5% error rate |
| `http_active_connections` | Current open connections | > 500 |

---

## 3. Worker Metrics

| Metric | Description | Alert Threshold |
|---|---|---|
| `celery_queue_depth` | Tasks waiting in Redis queue | > 50 tasks |
| `celery_active_tasks` | Tasks currently executing | Informational |
| `celery_task_success_rate` | % of tasks completing successfully | < 95% |
| `celery_task_avg_duration` | Average task processing time | > 30 seconds |
| `celery_worker_count` | Active worker processes | < 1 (critical) |

---

## 4. Database Metrics

| Metric | Description | Alert Threshold |
|---|---|---|
| `pg_active_connections` | Current open database connections | > 80% of max |
| `pg_query_duration_p95` | 95th percentile query time | > 100ms |
| `pg_deadlocks` | Deadlock count (rolling 1h) | > 0 |
| `pg_table_bloat` | Dead tuple ratio | > 20% |
| `pg_replication_lag` | Replica lag (if replicated) | > 5 seconds |

---

## 5. Redis Metrics

| Metric | Description | Alert Threshold |
|---|---|---|
| `redis_memory_used` | Current memory consumption | > 80% of max |
| `redis_connected_clients` | Active client connections | > 100 |
| `redis_keyspace_hits_ratio` | Cache hit rate | < 90% |
| `redis_evicted_keys` | Keys evicted due to memory pressure | > 0 |

---

## 6. Dashboard Layout

```
┌─────────────────────────────────────────────────┐
│  🖥️  System Health Dashboard                    │
├─────────────────────────────────────────────────┤
│  API: ✅ 99.8% uptime   │  P95: 180ms          │
│  DB:  ✅ 23 connections  │  Deadlocks: 0        │
│  Redis: ✅ 45MB / 256MB  │  Hit rate: 97.2%     │
│  Celery: ✅ 2 workers    │  Queue: 3 tasks      │
│  NIM: ⚠️ 18/20 calls    │  Avg: 8.2s           │
│  VPN: ✅ 7 active peers  │  Bandwidth: 12MB/s   │
└─────────────────────────────────────────────────┘
```
