# Performance — Scaling Guidelines & Resource Optimization

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `performance`, `scaling`, `cpu`, `memory`, `optimization`
- **Related Links:** [MONITORING.md](MONITORING.md), [ARCHITECTURE.md](../01_core_system/ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## 1. Resource Requirements

### Development Environment
| Component | CPU | Memory | Disk |
|---|---|---|---|
| FastAPI Backend | 1 core | 512 MB | 100 MB |
| PostgreSQL | 1 core | 1 GB | 5 GB |
| Redis | 0.5 core | 256 MB | 100 MB |
| Celery Worker | 1 core | 1 GB | 200 MB (ML models) |
| React Frontend | 1 core | 512 MB | 500 MB (node_modules) |
| **Total** | **4.5 cores** | **3.3 GB** | **6 GB** |

### Production Environment (Recommended)
| Component | CPU | Memory | Disk |
|---|---|---|---|
| FastAPI Backend (x2) | 2 cores each | 1 GB each | 200 MB |
| PostgreSQL | 4 cores | 4 GB | 50 GB+ |
| Redis | 1 core | 1 GB | 1 GB |
| Celery Worker (x3) | 2 cores each | 2 GB each | 500 MB |
| Nginx / Load Balancer | 1 core | 256 MB | 50 MB |

---

## 2. Performance Targets

| Metric | Target | Critical |
|---|---|---|
| API response time (P50) | < 100ms | > 500ms |
| API response time (P95) | < 500ms | > 2000ms |
| Database query time (P95) | < 50ms | > 200ms |
| AI pipeline total time | < 25s | > 60s |
| WebSocket message delivery | < 100ms | > 1000ms |
| Page load time (frontend) | < 2s | > 5s |
| Concurrent users | 500+ | — |

---

## 3. Database Optimization

### Indexing Strategy
```sql
-- Most queried patterns
CREATE INDEX idx_reports_program ON vulnerability_reports(program_id);
CREATE INDEX idx_reports_status ON vulnerability_reports(status);
CREATE INDEX idx_reports_author ON vulnerability_reports(author_id);
CREATE INDEX idx_ledger_wallet ON ledger_entries(wallet_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at DESC);
```

### Query Optimization Rules
1. Always use `LIMIT` on list endpoints (pagination)
2. Use `SELECT` specific columns — never `SELECT *`
3. Avoid N+1 queries — use `joinedload()` in SQLAlchemy
4. Use database-level filtering — never filter in Python

---

## 4. Caching Strategy

| Data | Cache Location | TTL | Invalidation |
|---|---|---|---|
| User profile | Redis | 5 minutes | On profile update |
| Program list | Redis | 2 minutes | On program change |
| Leaderboard | Redis | 10 minutes | On reputation recalc |
| Static assets | CDN / Browser | 1 year | Content hash in filename |
| API responses | No cache | — | Always fresh |

---

## 5. Frontend Optimization

| Technique | Implementation |
|---|---|
| **Code splitting** | React lazy imports per route |
| **Tree shaking** | Vite default — removes unused exports |
| **Image optimization** | WebP format, lazy loading |
| **Bundle analysis** | `vite-plugin-visualizer` |
| **Prefetching** | TanStack Query prefetch on hover |

---

## 6. Scaling Strategy

```mermaid
graph TD
    Single[Single Server] --> Vertical[Vertical Scale: Bigger Server]
    Vertical --> Horizontal[Horizontal Scale: Multiple Instances]
    Horizontal --> LB[Load Balancer: Nginx]
    LB --> API1[FastAPI Instance 1]
    LB --> API2[FastAPI Instance 2]
    API1 --> DB[(Shared PostgreSQL)]
    API2 --> DB
    API1 --> Redis[(Shared Redis)]
    API2 --> Redis
```

| Phase | Users | Architecture |
|---|---|---|
| Phase 1 | < 100 | Single server, all services |
| Phase 2 | 100–500 | Separate DB server, 2 API instances |
| Phase 3 | 500+ | Load balancer, 3+ API instances, Redis cluster |
