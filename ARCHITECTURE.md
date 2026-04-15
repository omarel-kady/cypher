# ARCHITECTURE.md — Cypher Bug Bounty Platform

## 1. High-Level System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser / SPA                            │
│                    React 19 + Vite + Tailwind                   │
│          Zustand (auth state) + TanStack Query (server state)   │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS / Axios (JWT Bearer)
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                      FastAPI (Uvicorn)                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │
│  │  routers │→ │ services │→ │  models  │→ │  SQLAlchemy  │   │
│  │ (HTTP)   │  │(biz logic│  │ (ORM)    │  │  Session     │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────┬───────┘   │
│                                                     │           │
│  ┌──────────────────────────────────────────────────────────┤       │
│  │  Celery Worker (async tasks)                             │       │
│  │  - email_tasks.py  (email/SMS/WhatsApp delivery)        │       │
│  │  - finance_tasks.py (AI analysis, reputation, payouts)  │       │
│  │  - kyc_tasks.py    (OCR, face match, cross-validation)  │       │
│  │  - doc_tasks.py    (Gemini AI org document analysis)    │       │
│  └──────────────────────────────────────────────────────────┘       │
└──────────────┬────────────────────┬────────────────────────────┘
               │                    │
               ▼                    ▼
   ┌───────────────────┐   ┌────────────────────┐
   │   PostgreSQL DB   │   │   Redis             │
   │  (primary store)  │   │  - Celery broker    │
   │  Alembic migrations│  │  - Celery results   │
   └───────────────────┘   └────────────────────┘
               │
   ┌───────────────────┐
   │  Local Filesystem │
   │  uploads/documents│
   │  uploads/attachments│
   └───────────────────┘

External Services:
  ┌──────────┐  ┌──────────────────┐
  │  Twilio  │  │   SMTP Server    │
  │ SMS/WA   │  │ (Gmail/Mailtrap) │
  └──────────┘  └──────────────────┘
```

---

## 2. Component Breakdown

### React Frontend (`cypher-frontend/`)
Single-page application built with React 19 and Vite. Routing is handled by React Router 6 with role-based protection via `ProtectedRoute.jsx`. Pages are organized by role (`researcher/`, `org/`, `triage/`, `admin/`, `auth/`, `public/`). Server state is managed by TanStack Query with an Axios client (`src/api/axios.js`) that automatically attaches JWT tokens and handles 401 refresh. Zustand manages client-side auth state (current user, tokens). Forms use React Hook Form + Zod validation. UI uses Tailwind CSS with Headless UI for accessible components and Lucide for icons.

### FastAPI Backend (`cypher-backend/`)
Async Python API built with FastAPI and Uvicorn. Organized in a layered pattern: routers handle HTTP concerns (request parsing, response serialization), services contain all business logic, models define the database schema via SQLAlchemy ORM. The `dependencies.py` file provides `get_current_user` which all protected routes depend on. Request/response contracts are defined with Pydantic v2 schemas. CORS is configured to accept requests from the frontend origin only. KYC-specific services include `kyc_service.py` (cross-validation engine), `ocr_service.py` (ID document text extraction via EasyOCR), and `face_service.py` (face liveness and match confidence via face_recognition/DeepFace).

### SQLAlchemy ORM + Alembic
All database interaction goes through SQLAlchemy 2.0 sessions. Raw SQL is not used in application code. Schema changes are managed exclusively through Alembic migration scripts. The session factory is in `database.py` and injected into routes via FastAPI's dependency injection.

### Celery Workers
Heavy operations run asynchronously in Celery workers connected to Redis as both broker and result backend. Four task modules exist: `email_tasks.py` (verification emails, password resets, MFA code delivery, selection notifications), `finance_tasks.py` (AI duplicate detection, CVSS scoring, reputation recalculation, withdrawal processing), `kyc_tasks.py` (OCR extraction, face liveness detection, cross-validation, KYC status update), and `doc_tasks.py` (Gemini AI analysis for organization verification documents). Workers run as a separate process from the API server.

### Redis
Serves dual purpose: Celery message broker (task queues) and Celery result backend (task state tracking). Not used for application caching currently.

### Local File Storage
User-uploaded files land in `uploads/documents/` (org KYC docs, signed NDAs), `uploads/attachments/` (report proofs, screenshots), and `uploads/kyc/{user_id}/` (researcher identity KYC images: ID front, ID back, selfie). Files are served via FastAPI's `StaticFiles` mount at `/uploads` (configured by `UPLOAD_BASE_URL` in settings). File type validation uses `python-magic`.

---

## 3. Data Flow — Typical Request

**Example: Researcher submits a vulnerability report**

1. React form submits POST `/reports` with JWT Bearer token in `Authorization` header.
2. Axios interceptor (`axiosClient.js`) attaches token automatically.
3. FastAPI receives request → CORS middleware passes → `get_current_user` dependency validates JWT, loads user from DB.
4. `reports` router validates request body via Pydantic schema.
5. Router calls `reports` service; service enforces business rules (researcher is ACTIVE, program is PUBLISHED).
6. Service creates `vulnerability_report` and `bug` ORM objects, writes to PostgreSQL via SQLAlchemy session.
7. Service enqueues a Celery task (`analyze_report`) in Redis.
8. FastAPI returns 201 with created report data.
9. Celery worker picks up `analyze_report`, runs TF-IDF similarity check against existing bugs, maps keywords to CVSS scores, saves `triage` record to DB.
10. Report now appears in triage queue for staff review.

---

## 4. Auth and Security

- **Registration**: bcrypt-hashed password stored; verification email sent via Celery.
- **Login**: credentials validated; if MFA enabled, a session-scoped OTP is sent (TOTP/Email) or Firebase phone auth is initiated (SMS/WhatsApp); for phone methods the client receives a Firebase ID token from its own Firebase SDK flow and submits it to `POST /auth/login/2fa` as `firebase_token`; final access+refresh tokens issued after MFA confirm.
- **Phone verification**: `phone_verified` column on `user` tracks whether the phone number has been confirmed via Firebase. Phone verification is enforced before enabling SMS or WhatsApp MFA.
- **Access tokens**: HS256-signed JWT, 30-minute expiry, contains `user_id`, `user_type`, `role`.
- **Refresh tokens**: 7-day expiry; `POST /auth/token/refresh` issues a new access token.
- **MFA lockout**: 5 failed attempts → 15-minute lockout recorded in DB.
- **CORS**: restricted to frontend origin in `main.py`.
- **Audit logging**: all auth events, admin actions, and financial operations written to `audit_log` table with user ID, action, IP, old/new state.
- **Rate limiting**: per-action limits tracked in `rate_limit` table.
- **Abuse scoring**: `abuse_score` table tracks violations; used for moderation decisions.
- **Encrypted fields**: sensitive data (account credentials in reports, NDA files) stored encrypted using AES-256 via `cryptography` library.

---

## 5. Database Strategy

- **Engine**: PostgreSQL
- **ORM**: SQLAlchemy 2.0 (async-compatible declarative models)
- **Migrations**: Alembic — every schema change requires a new migration script; never modify tables manually
- **Connection**: psycopg2-binary driver; connection URL from `DATABASE_URL` env var
- **IDs**: Native PostgreSQL `uuid` type via the `UUIDType` TypeDecorator in `uuid_helpers.py`; `bin_to_uuid()` is a pass-through on PostgreSQL and converts to string for API responses
- **Transactions**: SQLAlchemy session manages transactions; services commit after successful writes

---

## 6. External Integrations

| Service | Purpose | Config Keys |
|---------|---------|------------|
| Twilio | SMS and WhatsApp MFA codes, notifications | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`, `TWILIO_VERIFY_SERVICE_SID` |
| SMTP (Gmail/custom) | Email verification, password reset, notifications | `MAIL_SERVER`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` |
| Redis | Celery task broker and result backend | `REDIS_URL` |
| Local filesystem | File uploads (documents, attachments) | `UPLOAD_DIR`, `UPLOAD_BASE_URL`, `MAX_UPLOAD_SIZE_MB` |
| Google Gemini AI | Organization document visual analysis (KYC/KYB) | `GEMINI_API_KEY` (graceful fallback to MODERATE score if absent) |
| Firebase Admin SDK | Phone number verification and SMS/WhatsApp MFA token validation | `FIREBASE_SERVICE_ACCOUNT_JSON` (JSON string of service account) |
| Resend | Transactional email delivery (alternative to SMTP) | `RESEND_API_KEY` (takes priority over SMTP when set) |

All external calls are wrapped with try/except and fall back to console logging if credentials are missing.

---

## 7. Deployment Architecture

### Local Development

| Service | Start Command | Default Port |
|---------|--------------|-------------|
| PostgreSQL | External / XAMPP | 5432 |
| Redis | External | 6379 |
| FastAPI (Uvicorn) | `uvicorn app.main:app --reload` | 8000 |
| Celery Worker | `celery -A app.tasks.celery_app worker` | — |
| React (Vite dev server) | `npm run dev` | 5173 |

Convenience scripts at project root:
- `start.bat` / `start_cypher.ps1` — start all services via `concurrently`
- `stop_cypher.ps1` — stop all services

API docs available at `http://localhost:8000/docs` (Swagger) and `/redoc`.

### Railway (Cloud)

A `cypher-backend/railway.toml` is present, configured with `builder = "nixpacks"` for automated builds. The backend is deployed to Railway with the production frontend at `https://cypherplatfrom.me`.

The frontend is deployed to **Vercel**. A `cypher-frontend/vercel.json` rewrites all routes to `index.html` to support client-side routing:
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

**CORS** in production is configured to allow:
- `https://cypherplatfrom.me`
- `https://www.cypherplatfrom.me`
- The `FRONTEND_URL` env var (set on Railway)

**Redis SSL:** When `REDIS_URL` starts with `rediss://` (Railway managed Redis), Celery automatically enables `ssl_cert_reqs: CERT_NONE` for both broker and result backend connections (configured in `app/tasks/celery_app.py`).

---

*Last updated: 2026-04-15 — auto-generated by md-sync.*
