# CONTEXT.md — Cypher Bug Bounty Platform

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
- Reports cannot be edited once status leaves **DRAFT**. Org review and triage decisions are append-only.
- MFA lockout is enforced after **5 failed attempts** — a 15-minute cooldown is mandatory before retry.
- Organizations must pass **admin document verification** before their programs go live.

---

## 4. Decisions Already Made — Do Not Change

- **Auth**: JWT HS256, 30-minute access tokens, 7-day refresh tokens, bcrypt password hashing.
- **IDs**: Native PostgreSQL `uuid` type via `UUIDType` TypeDecorator in `uuid_helpers.py`. `bin_to_uuid()` is a pass-through on PostgreSQL. Use `UUIDType` for all PK/FK columns and call `bin_to_uuid()` when returning IDs to the frontend. (Earlier design docs referenced `BINARY(16)` from a prior MySQL design — the live schema uses native `uuid`.)
- **Duplicate detection**: TF-IDF via scikit-learn (local, no external ML API).
- **Async tasks**: Celery + Redis — email delivery, AI analysis, reputation recalculation, withdrawal processing.
- **ORM**: SQLAlchemy 2.0 with Alembic migrations — raw SQL is not used in application code.
- **Frontend state**: Zustand for auth/UI state, TanStack Query for server state.
- **File storage**: Local filesystem under `uploads/` (not S3 or external storage).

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

- **VPN service uses mock credentials** — `vpn_service.py` generates mock IPs and TOTP seeds. The 5-phase VPN flow (setup → MFA → compliance → session → monitoring) is fully implemented in the frontend and backend; real WireGuard/OpenVPN tunnel integration is deferred.
- **python-magic** must be installed (including the native `libmagic` binary) for file type detection on uploads.
- **Twilio credentials required** for SMS/WhatsApp MFA — without them, OTP delivery falls back to console logging.
- **SMTP credentials required** for email — without them, email tasks fall back to console logging (no crash).
- **AI analysis is not deep learning** — TF-IDF + keyword matching; it suggests severity, but staff always have final say.
- **UUID handling** — `uuid_helpers.py` provides `bin_to_uuid()` and `uuid_to_bin()` helpers which are pass-throughs on PostgreSQL but must always be used at API boundaries for portability and to ensure IDs are serialized as strings (never raw bytes).
- **Reputation is eventually consistent** — recalculated via async Celery task; it may lag slightly after a new review.
- The `.env` file must be present and correctly configured; missing env vars will cause startup failures, not graceful degradation.

---

## 8. Current Build Status

**Working:**
- Full authentication (registration, login, MFA via TOTP/Email/SMS/WhatsApp/Face ID, password reset, email verification)
- Firebase phone authentication for SMS/WhatsApp MFA and phone number verification (`phone_verified` on user)
- Face ID biometric MFA (5th MFA method — `@vladmandic/face-api` in-browser face recognition)
- reCAPTCHA pre-rendering before OTP send
- Resend API integration for transactional email (alternative to SMTP)
- Privacy Policy (`/privacy`) and Terms of Service (`/terms`) pages
- Vercel deployment configuration for frontend (`vercel.json`)
- Program lifecycle (DRAFT → PUBLISHED → CLOSED → ARCHIVED)
- Program edit UX (org members can edit published/draft programs)
- Researcher application workflow (apply, select, 3-way handshake, NDA, VPN credential generation)
- Cancel-selecting-researcher workflow (org can rescind selection before acceptance)
- Vulnerability report submission with multi-bug support and file attachments
- AI-powered triage (TF-IDF similarity, CVSS keyword scoring) via Celery
- NVIDIA NIM AI integration — vulnerability analysis, executive summaries, and remediation recommendations
- Complete financial system (wallets, ledger, invoices, bounty payouts)
- Withdrawal request flow (PENDING → PROCESSING → COMPLETED/FAILED/CANCELLED)
- Escrow payment system (hold-escrow → down-payment → final-payment)
- Reviews, ratings, and dispute resolution
- Audit logging on all critical operations
- Organization KYC document verification (Gemini AI analysis + admin review)
- Researcher identity KYC pipeline (ID document OCR, face liveness match, cross-validation, admin review)
- Admin dashboard (users, documents, disputes, audit logs, VPN session monitoring)
- VPN 5-phase testing flow (setup → MFA → compliance → session → monitoring) — session logging, RBAC access matrix, device compliance tracking (mock credentials)
- In-app notification center (`/notifications` router — list, mark-read, mark-all-read)
- Researcher scoring and leaderboard (`scoring_service.py` — reputation score, rank, badge system)
- Researcher onboarding wizard (multi-step skills and preference collection)
- Organization onboarding (legal info, team management, invitations by email or hex code)
- Full React frontend with role-based routing for all four user roles

**In Progress:**
- General enhancement and polish pass
- Railway cloud deployment (backend deployed; Redis SSL enabled; production domain `cypherplatfrom.me`)

**Planned (Not Started):**
- Real VPN integration (WireGuard/OpenVPN) — `vpn_service.py` still generates mock credentials
- External payment gateway (Stripe/PayPal)

---

*Last updated: 2026-04-26*
