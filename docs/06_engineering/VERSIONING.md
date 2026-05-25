# Versioning — API Versioning & Migration Tracking

## Document Metadata
- **Type:** Engineering Reference
- **Tags:** `versioning`, `api`, `migrations`, `changelog`
- **Related Links:** [API.md](../01_core_system/API.md), [DEPLOYMENT.md](DEPLOYMENT.md)
- **Last Updated:** 2026-05-23

---

## 1. Current Versions

| Component | Version | Date |
|---|---|---|
| **Backend API** | v2.0.0 | 2026-05-20 |
| **Frontend App** | v2.0.0 | 2026-05-20 |
| **Database Schema** | Alembic HEAD | Continuous |

---

## 2. API Versioning Strategy

| Aspect | Decision |
|---|---|
| **Method** | URL path prefix (`/api/v2/`) |
| **Current** | v2 (all active endpoints) |
| **Deprecated** | v1 (removed — no backward compat) |
| **Header** | `X-API-Version` response header on every response |

### Version Lifecycle
```mermaid
graph LR
    Active[v2 Active] --> Deprecated[v2 Deprecated when v3 launches]
    Deprecated --> Sunset[v2 Sunset after 6 months]
    Sunset --> Removed[v2 Removed]
```

---

## 3. Database Migration Tracking

### Alembic Configuration
- Migration files: `cypher-backend/alembic/versions/`
- Config: `cypher-backend/alembic.ini`
- Naming: `{timestamp}_{description}.py`

### Migration Commands
```bash
# Create new migration
alembic revision --autogenerate -m "add_vpn_sessions_table"

# Apply all pending migrations
alembic upgrade head

# Rollback last migration
alembic downgrade -1

# Show current revision
alembic current

# Show migration history
alembic history --verbose
```

### Migration Rules
1. **Always test locally** before pushing migration files
2. **Never modify** an applied migration — create a new one
3. **Include rollback** — every `upgrade()` must have a matching `downgrade()`
4. **No data migrations** in schema files — use separate data migration scripts
5. **Review generated SQL** — auto-generated migrations may miss constraints

---

## 4. Semantic Versioning (SemVer)

Format: `MAJOR.MINOR.PATCH`

| Bump | When |
|---|---|
| **MAJOR** | Breaking API changes (removed endpoints, changed response schema) |
| **MINOR** | New features, new endpoints (backward compatible) |
| **PATCH** | Bug fixes, performance improvements (no API change) |

---

## 5. Changelog Format

```markdown
## [2.0.0] - 2026-05-20
### Added
- VPN session management with 5-phase security gate
- AI pipeline with NVIDIA NIM integration
- Double-entry ledger financial system
- Real-time WebSocket notifications

### Changed
- Migrated from v1 REST API to v2 with new response format
- Upgraded to SQLAlchemy 2.0 async session

### Removed
- Legacy v1 endpoints
- Direct balance column on wallets table

### Fixed
- Race condition in concurrent escrow releases
- KYC face match threshold calibration
```

---

## 6. Frontend Version Tracking

- Version stored in `package.json` → `version` field
- Displayed in footer: "Cypher v2.0.0"
- Build hash injected via Vite: `import.meta.env.VITE_BUILD_HASH`
- Used for cache busting on deployments
