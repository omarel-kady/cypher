# CONTEXT.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `context`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [ARCHITECTURE](ARCHITECTURE.md), [DATABASE](DATABASE.md)
- **Last Updated:** 2026-05-09


## 1. What Does This Platform Do?

Cypher is a full-stack bug bounty and vulnerability disclosure platform. It connects organizations that want security testing with vetted researchers who discover and report vulnerabilities. The platform manages the entire lifecycle: program creation, researcher onboarding (with NDA signing and VPN access), vulnerability submission, AI-assisted triage, bounty payouts, and dispute resolution.

---

## 2. User Roles and Capabilities

- **Researcher** — Browse public programs, apply to private programs, submit vulnerability reports, receive bounty payouts, manage wallet and withdrawals, review organizations, dispute ratings.
- **Organization Member** — Create and manage bug bounty programs, define scope and reward tiers, review researcher applications, select researchers (3-way handshake), review submitted reports, authorize bounty payouts.
- **Triage Staff** — Access the triage queue, review incoming vulnerability reports, make triage decisions (ACCEPTED / REJECTED / DUPLICATE / NEEDS_INFO), override AI-suggested severity.
- **Admin** — Verify organizations (KYC document review), manage users, resolve disputes between researchers and organizations, access system-wide audit logs.

---

## 3. Core Business Rules (Must Never Be Violated)

- A researcher must reach **ACTIVE** status (completed 3-way handshake + signed NDA) before submitting reports to a program.
- The platform deducts a **10% fee** from every bounty payout. Researchers receive 90%; the org pays 100% + platform fee.
- Financial transactions use a **double-entry ledger** — every debit has a corresponding credit; no money is created or destroyed outside ledger entries.
- For accepted reports, the organization can only see **severity + short summary** until it funds the final bounty invoice. Funding unlocks the full report, but the researcher wallet is credited only after org confirmation or an admin ruling for the researcher.
- Reports cannot be edited once status leaves **DRAFT**. Org review and triage decisions are append-only.

Exception: if an organization disputes an accepted report, the report is reopened in `NEEDS_INFO`, the researcher can read the org feedback, edit the report, and the full triage process restarts from scratch.
- MFA lockout is enforced after **5 failed attempts** — a 15-minute cooldown is mandatory before retry.
- Organizations must pass **admin document verification** before their programs go live.

---

## 4. Decisions Already Made — Do Not Change

- **Auth**: JWT HS256, 30-minute access tokens, 7-day refresh tokens, bcrypt password hashing.
- **IDs**: Native PostgreSQL `uuid` type via `UUIDType` TypeDecorator in `uuid_helpers.py`. `bin_to_uuid()` is a pass-through on PostgreSQL. Use `UUIDType` for all PK/FK columns and call `bin_to_uuid()` when returning IDs to the frontend. (Earlier design docs referenced `BINARY(16)` from a prior MySQL design — the live schema uses native `uuid`.)
- **Duplicate detection**: TF-IDF via scikit-learn (local, no external ML API).
- **Async tasks**: Celery + Redis — email delivery, AI analysis, reputation recalculation, scoring, withdrawal processing. All scoring tasks use idempotency locks (Redis NX) with exponential backoff (60 s→120 s→240 s) and a dead-letter queue (`dlq:scoring`) after exhausting retries.
- **ORM**: SQLAlchemy 2.0 with Alembic migrations — raw SQL is not used in application code.
- **Frontend state**: Zustand for auth/UI state, TanStack Query for server state.
- **File storage**: Local filesystem under `uploads/` (not S3 or external storage).
- **Admin tiers**: Two admin levels — `ADMIN` (regular) and `SUPER_ADMIN` (`AdminLevel.SUPER_ADMIN` on the `Admin` model). Super Admin gates: staff management, platform AI controls.
- **Scoring ledger**: Append-only Redis sorted set (`score:ledger:<researcher_id>`) + `Audit_Log` entries. Every point award/penalty is a ledger event so triage reversals are applied by inserting a correcting negative entry — scores are never edited in-place without a ledger trace.
- **Audit chain integrity**: `score_ledger.write_chained_audit()` SHA-256 chains each audit entry to the previous one, storing the chain hash both in Redis (`audit:chain:last_hash`) and inside `Audit_Log.new_payload.__chain_hash` for durability.

---

## 5. Intentionally Out of Scope

- Real-money payment processor integration (Stripe, PayPal, etc.) — financial ops are tracked in-platform only.
- Mobile application (iOS/Android).
- Public CVE database sync or integration.
- Real-time websocket notifications (polling / email/SMS only).
- Multi-tenancy or white-labeling for other platforms.

---

## 6. Established Patterns and Conventions

- **Layered architecture**: `routers/` → `services/` → `models/` — business logic lives in services, not routers.
- **Pydantic v2 schemas** for all request/response validation; separate schema files per domain.
- **Dependency injection** via `get_current_user` in `dependencies.py` — all protected routes use this.
- **Audit logging**: all sensitive operations (auth events, financial transactions, admin actions) call `audit.py` helpers.
- **Async tasks**: heavy operations (email, AI, reputation) are always offloaded to Celery; never block the request thread.
- **Frontend routing**: role-based route protection via `ProtectedRoute.jsx`; pages organized by role under `pages/`.
- **API naming**: REST `/resource/{id}`, nested sub-resources `/reports/{id}/comments`.

---

## 7. Known Gotchas, Constraints, and Non-Obvious Behaviors

- **VPN is hybrid** — org-managed programs use uploaded encrypted credentials (`/vpn/credentials`), while cypher-managed programs use generated access and optional wg-easy peer config. The 5-phase testing/session flow is implemented end-to-end.
- **python-magic** must be installed (including the native `libmagic` binary) for file type detection on uploads.
- **Firebase service account credentials required** for SMS MFA verification — without them, phone-based MFA cannot be validated server-side.
- **SMTP credentials required** for email — without them, email tasks fall back to console logging (no crash).
- **AI analysis is not deep learning** — TF-IDF + keyword matching + NVIDIA NIM LLM (deepseek-r1); it suggests severity and generates summaries/remediation, but staff always have final say.
- **Accepted bug payouts are triage-selected** — triage staff choose an exact `final_bounty_amount`, and the backend enforces that it falls inside the configured reward range for the chosen final severity.
- **UUID handling** — `uuid_helpers.py` provides `bin_to_uuid()` and `uuid_to_bin()` helpers which are pass-throughs on PostgreSQL but must always be used at API boundaries for portability and to ensure IDs are serialized as strings (never raw bytes).
- **Reputation is eventually consistent** — recalculated via async Celery task; it may lag slightly after a new review.
- The `.env` file must be present and correctly configured; missing env vars will cause startup failures, not graceful degradation.
- **NIM AI can be toggled at runtime** — Super Admin can disable NVIDIA NIM globally (`platform:nim_enabled` Redis key) or per-feature (`platform:nim:{triage|remediation|summary|docs}`). When disabled, NIM calls are skipped gracefully; the flag check happens inside `nvidia_nim_service.py` before any API call.
- **NIM AI cache keys include a version token** — cache key = SHA-256(model | `entity.updated_at` | content inputs). When an entity is updated, `updated_at` changes → new cache key → automatic cache miss. No manual invalidation needed in normal flows; use `ai_cache.cache_invalidate()` only after admin decision reversals.
- **NIM rate limiting is atomic** — a Lua script in `ai_cache.is_rate_limited()` does an atomic INCR+EXPIRE to prevent race-condition bypass under parallel requests. Default limit: `NIM_RATE_LIMIT_PER_HOUR` setting.
- **Scoring has diminishing returns** — repeated bugs of the same severity by the same researcher in the same program earn exponentially less (factor 0.85^n, floor 30% of base). `NONE` severity bugs earn zero points.
- **Score reversal works via the ledger** — when a triage decision is reversed (ACCEPTED → REJECTED), call `score_ledger.reverse_score_event()` which inserts a negative correcting entry and adjusts `Researcher.reputation_score` in-DB.
- **Monthly score decay** — `scoring.apply_decay` Celery beat task applies −2% per month to researchers inactive > 30 days. Schedule via Celery beat; never run inline.
- **AI job status is Redis-backed** — `ai_tasks.set_ai_job_status(report_id, status)` writes `ai:job:{report_id}` (TTL 24 h) with states `QUEUED | PROCESSING | DONE | FAILED`. Query via `get_ai_job_status(report_id)` for frontend polling.
- **Programs now have `program_type` and `tags`** — migration `d1e2f3a4b5c6` added `program.program_type` (string, default `"WEB"`) and `program.tags` (JSON array). Bugs have `asset_identifier` (migration `c9a0b1d2e3f4`).

---

## 8. New Services and Infrastructure (added since last update)

### `app/services/ai_cache.py`
Redis-backed layer wrapping all NVIDIA NIM calls:
- **Cache**: `cache_get / cache_set / cache_invalidate` — 24 h TTL, version-keyed (entity `updated_at` in key hash)
- **Rate limiter**: `is_rate_limited(user_id)` — atomic Lua INCR+EXPIRE, limit from `NIM_RATE_LIMIT_PER_HOUR`
- **Observability**: `record_nim_call / get_metrics` — tracks calls, errors, cache hits, avg latency, estimated cost per model token usage (7-day rolling)

### `app/services/score_ledger.py`
Append-only scoring audit trail:
- `append_score_event` — push to Redis sorted set (`score:ledger:<id>`) + Audit_Log
- `reverse_score_event` — inserts equal-and-opposite entry, adjusts DB score; used when triage is reversed
- `get_ledger` — last N events for a researcher
- `write_chained_audit` — SHA-256 hash-chained audit entries (chain stored in Redis + Audit_Log.new_payload)

### `app/services/scoring_service.py` (overhauled)
Multi-dimensional reputation scoring:
- **Formula**: `Base × Difficulty × FirstBlood × Streak × Accuracy × KYCTrust × DiminishingReturns − Penalties`
- **Severity base points**: CRITICAL 200, HIGH 100, MEDIUM 50, LOW 20, NONE 0 (earns nothing)
- **First-blood bonus**: ×1.5 for first CONFIRMED bug of that severity in a program
- **KYC multiplier**: +20% for KYC-verified researchers
- **Diminishing returns**: 0.85^(n-1) per same-severity bug in same program, floor 30%
- **Penalties**: DUPLICATE −10, INVALID −20, SPAM −50
- **Monthly decay**: −2%/month for researchers inactive > 30 days (via `apply_decay`)
- `get_leaderboard(db, limit, offset)` — paginated, absolute rank across all pages

### `app/tasks/ai_tasks.py` (overhauled)
- `analyze_report_ai` — TF-IDF + NIM analysis; records NIM metrics; AI job status written to Redis
- `award_bug_points_task` — idempotent (Redis NX lock `score:awarded:{bug_id}`), 3 retries with exponential backoff
- `apply_penalty_task` — idempotent (lock `score:penalty:{event_id}`)
- `apply_decay_task` — idempotent (lock `score:decay:running`); Celery beat monthly schedule
- All tasks push to `dlq:scoring` Redis list (capped at 1000) after final retry failure

### `app/routers/admin.py` (massively expanded)
Full admin API surface — every endpoint requires ADMIN role except Super Admin sections:

| Endpoint | Description |
|----------|-------------|
| `GET /admin/stats` | Dashboard KPIs + 7-day vs 14-day user growth trend |
| `GET /admin/analytics?period=N` | Time-series reports, severity dist, reg trend, bounty trend, user/program dist, active users (with last audit action), financial summary, triage performance, KYC analytics, program health |
| `GET/PATCH /admin/documents` | Org doc review (filterable by status, paginated) |
| `GET /admin/users` | User list (search, filter by type/status, paginated) |
| `PATCH /admin/users/{id}/status` | Ban / unban user |
| `GET /admin/users/high-risk` | Users with abuse_score > 40 |
| `PATCH /admin/users/{id}/abuse-score` | Adjust abuse score by delta |
| `GET /admin/users/{id}/detail` | Full profile + recent audit logs + KYC status |
| `POST /admin/users/{id}/send-password-reset` | Queue password reset email |
| `POST /admin/users/{id}/verify-email` | Manually mark email verified |
| `PATCH /admin/users/{id}/email` | Change email + re-verify |
| `POST /admin/users/{id}/disable-mfa` | Clear MFA state |
| `DELETE /admin/users/{id}/kyc` | Remove all KYC data |
| `DELETE /admin/users/{id}` | Soft-delete user |
| `GET /admin/reports` | Report list (filter status/severity/search) |
| `PATCH /admin/reports/{id}/status` | Override report status |
| `GET /admin/organizations` | Org list with program count |
| `GET /admin/finance` | Revenue summary + invoice/withdrawal tables + top orgs/researchers |
| `PATCH /admin/withdrawals/{id}/status` | Approve / reject withdrawal |
| `GET /admin/audit-logs` | Filterable, paginated audit log |
| `GET/PATCH /admin/disputes` | Dispute list and resolution |
| `GET/PATCH /admin/edit-requests` | Researcher report-edit permission requests |
| `GET/PATCH /admin/ai-verifications` | CypherAI verification queue |
| `POST /admin/notify` | Send bulk notifications (EMAIL or IN_APP) to ALL / role / specific user |
| **Super Admin only** | |
| `GET/POST /admin/staff` | List + create triage staff accounts |
| `GET/POST /admin/platform/ai-status` | Enable / disable NIM globally |
| `GET/POST /admin/platform/ai-features` | Per-feature NIM toggles (triage/remediation/summary/docs) |
| `GET /admin/platform/ai-metrics` | NIM call metrics + DLQ size |

---

## 9. Schema Changes (migrations added after initial schema)

| Migration | Change |
|-----------|--------|
| `b2f4a8c91e37` | KYC tables (`kyc_verification_report`) |
| `b8b205da78a7` | Escrow payment fields |
| `d0e4bdc8a55d` | `verification_document.ai_analysis_score/feedback` |
| `e1f2a3b4c5d6` | VPN session log + device compliance tables |
| `e4f1a2b3c4d5` | Researcher skills/interests fields |
| `b1124db5db25` | Org onboarding + team management |
| `f3a1b2c4d5e6` | KYC image base64 columns |
| `0ce99e9688e0` | Locked vault AI verification + MLOps fields |
| `208c953974ec` | Triage team assignment |
| `68012f07e2dc` | Onboarding fields |
| `8eb6326a5362` | VPN fields on program + researcher |
| `a7f3c2e1d4b9` | Triage message table |
| `c1d2e3f4a5b6` | Face ID MFA method |
| `c9a0b1d2e3f4` | `bug.asset_identifier` |
| `d1e2f3a4b5c6` | `program.program_type` (default `"WEB"`) + `program.tags` (JSON) |

---

## 10. Current Build Status

**Working:**
- Full authentication (registration, login, MFA via TOTP/Email/SMS/Face ID, password reset, email verification)
- Firebase phone authentication for SMS MFA and phone number verification (`phone_verified` on user)
- Face ID biometric MFA (5th MFA method — `@vladmandic/face-api` in-browser face recognition)
- reCAPTCHA pre-rendering before OTP send
- Resend API integration for transactional email (alternative to SMTP)
- Privacy Policy (`/privacy`) and Terms of Service (`/terms`) pages
- Vercel deployment configuration for frontend (`vercel.json`)
- Program lifecycle (DRAFT → PUBLISHED → CLOSED → ARCHIVED); programs carry `program_type` and `tags`
- Program edit UX (org members can edit published/draft programs)
- Researcher application workflow (apply, select, 3-way handshake, NDA, VPN credential generation)
- Cancel-selecting-researcher workflow (org can rescind selection before acceptance)
- Vulnerability report submission with multi-bug support, file attachments, and `asset_identifier` per bug
- AI-powered triage (TF-IDF similarity + CVSS keyword scoring + NVIDIA NIM deepseek-r1 analysis) via Celery; AI job status tracked in Redis
- NVIDIA NIM AI — vulnerability analysis, executive summaries, remediation recommendations; runtime toggle per-feature (Super Admin)
- Redis-backed NIM cache (version-keyed, 24 h TTL) + atomic rate limiter + observability metrics
- Complete financial system (wallets, ledger, invoices, bounty payouts)
- Withdrawal request flow (PENDING → PROCESSING → COMPLETED/FAILED/CANCELLED)
- Escrow payment system (hold-escrow → down-payment → final-payment)
- Reviews, ratings, and dispute resolution
- Audit logging on all critical operations; SHA-256 hash-chained audit entries
- Organization KYC document verification (NVIDIA NIM Vision AI analysis + admin review)
- Researcher identity KYC pipeline (ID document OCR, face liveness match, cross-validation, admin review)
- Multi-dimensional researcher scoring: severity × difficulty × first-blood × streak × KYC-trust × diminishing returns; monthly decay; idempotent Celery tasks
- Append-only score ledger (Redis + Audit_Log) enabling reversal when triage decisions change
- Full admin dashboard: users, documents, disputes, audit logs, VPN session monitoring, report management, org management, financial overview, analytics
- Super Admin tier: staff creation, NIM global/per-feature AI toggles, AI metrics + DLQ visibility
- VPN 5-phase testing flow (setup → MFA → compliance → session → monitoring) — session logging, RBAC access matrix, device compliance tracking
- In-app notification center (`/notifications` router — list, mark-read, mark-all-read)
- Admin bulk notification endpoint (`POST /admin/notify`) — EMAIL or IN_APP to all / role / specific user
- Researcher scoring and leaderboard (`scoring_service.py` — paginated, absolute rank)
- Researcher onboarding wizard (multi-step skills and preference collection)
- Organization onboarding (legal info, team management, invitations by email or hex code)
- Full React frontend with role-based routing for all four user roles
- `AdminManagement.jsx` — Super Admin UI: staff list + create, NIM global toggle, per-feature toggles, NIM metrics panel

**In Progress:**
- General enhancement and polish pass
- Railway cloud deployment (backend deployed; Redis SSL enabled; production domain `cypherplatfrom.me`)

**Planned (Not Started):**
- External payment gateway (Stripe/PayPal)
- Celery beat schedule wiring for `scoring.apply_decay` monthly task

---

*Last updated: 2026-05-09*
