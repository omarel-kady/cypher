# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Commands

### Start all services (Windows — recommended)
```bash
npm run dev
# Launches Celery worker, FastAPI (port 8000), and Vite dev server (port 5173) concurrently
```

### Stop all services
```bash
npm run stop
```

### Backend only
```bash
cd cypher-backend
venv/Scripts/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Celery worker only
```bash
cd cypher-backend
venv/Scripts/activate
celery -A app.tasks.celery_app worker --loglevel=info --pool=solo
```

### Frontend only
```bash
cd cypher-frontend
npm run dev
```

### Database migrations
```bash
cd cypher-backend && venv/Scripts/activate
alembic upgrade head                          # apply all migrations
alembic revision --autogenerate -m "message"  # generate new migration from model changes
alembic downgrade -1                          # roll back one step
```

### Frontend lint
```bash
cd cypher-frontend && npm run lint
```

### Seed test data
```bash
cd cypher-backend && venv/Scripts/activate
python seed_egyptian_data.py
```

### API docs
- Swagger: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

---

## Architecture

### Two-Service Monorepo

```
cypher/
├── cypher-backend/   FastAPI + SQLAlchemy + Celery
└── cypher-frontend/  React 19 + Vite
```

The root `package.json` is only for the `concurrently` dev runner — it has no application code.

---

### Backend Layer Pattern

Every domain follows this strict three-layer pattern:

```
routers/{domain}.py     HTTP only — parse request, call service, return Pydantic schema
services/{domain}.py    All business logic — enforces rules, writes DB, enqueues tasks
models/{domain}.py      SQLAlchemy ORM model — no logic
```

Business logic **must not** live in routers. Routers **must not** call `session.commit()` — that belongs in services.

#### Key backend files
| File | Purpose |
|------|---------|
| `app/main.py` | App factory — registers all routers, CORS, static files, upload dirs |
| `app/config.py` | All env settings via `pydantic_settings.BaseSettings`; access as `settings.X` |
| `app/database.py` | `SessionLocal`, `Base`, `get_db` dependency |
| `app/dependencies.py` | `get_current_user`, `get_optional_user`, `require_role(*roles)` |
| `app/utils/audit.py` | `log_event()` — call for every sensitive mutation |
| `app/utils/uuid_helpers.py` | `UUIDType`, `uuid_to_bin()`, `bin_to_uuid()` — use at all API boundaries |
| `app/utils/security.py` | JWT encode/decode, bcrypt helpers |

#### Auth dependency usage
```python
# Require authenticated user (any role)
current_user: User = Depends(get_current_user)

# Require specific role(s)
current_user: User = require_role(UserType.ADMIN)
current_user: User = require_role(UserType.RESEARCHER, UserType.STAFF)

# Optional auth (public endpoints that behave differently when logged in)
current_user: Optional[User] = Depends(get_optional_user)
```

#### Celery tasks
Three task modules under `app/tasks/`:
- `email_tasks.py` — email/SMS/WhatsApp delivery
- `finance_tasks.py` — AI duplicate detection, CVSS scoring, reputation recalculation, withdrawal processing
- `kyc_tasks.py` — OCR extraction, face liveness match, cross-validation, KYC status update

Enqueue with `.delay()` or `.apply_async()`. Never block the request thread with heavy work.

#### UUID note
Despite DECISIONS.md referencing `BINARY(16)` (from a prior MySQL design), the PostgreSQL deployment uses **native `uuid` type** via `UUIDType` (a `TypeDecorator` wrapping `types.Uuid`). `uuid_to_bin()` is a pass-through on PostgreSQL. Always use `UUIDType` for PK/FK columns and call `bin_to_uuid()` when returning IDs in Pydantic schemas.

---

### Frontend Architecture

#### State management split
- **Zustand** (`store/authStore.js`, `store/uiStore.js`) — auth tokens/user, UI-only state
- **TanStack Query** — all server state (fetching, caching, invalidation)

#### HTTP client
`src/api/axios.js` — single Axios instance with:
- Base URL from `VITE_API_URL` env var (falls back to `http://localhost:8000`)
- Request interceptor: attaches `Authorization: Bearer <token>` from Zustand
- Response interceptor: silent token refresh on 401 (queues concurrent requests during refresh), extracts `error.userMessage` from FastAPI `detail` for toasts

All API functions live in `src/api/index.js`. Never create a second Axios instance.

#### Routing / role protection
`App.jsx` defines all routes. Wrap private routes with `<ProtectedRoute allowedRoles={[...]} />`. Pages are organized by role: `pages/researcher/`, `pages/org/`, `pages/triage/`, `pages/admin/`, `pages/auth/`, `pages/public/`, `pages/shared/`.

#### Forms
React Hook Form + Zod — define a Zod schema, pass it to `zodResolver`, use `register`/`handleSubmit`/`formState.errors`. Toasts via `react-toastify` for success/error feedback.

---

### Database

PostgreSQL with Alembic migrations. Two migration scripts exist:
- `a351b1c66924_init_postgresql.py` — full initial schema
- `b2f4a8c91e37_kyc_pipeline_schema.py` — KYC tables + user `kyc_status` column

**Every schema change** requires a new Alembic migration — never ALTER TABLE manually.

The `double-entry ledger` pattern: wallet balance is never stored directly; it is always `SUM(CREDIT) - SUM(DEBIT)` across `ledger_entry` rows for that wallet.

---

### KYC Pipeline

Researcher identity verification flow:
1. Frontend KYC wizard (`src/components/kyc/`) captures ID front, ID back, and live selfie.
2. Images are compressed (`src/utils/imageCompression.js`) and POSTed as base64 to `POST /kyc/submit`.
3. Router creates a `kyc_verification_report` record in `PROCESSING` state, then enqueues `kyc_tasks.process_kyc_report`.
4. Celery task calls `ocr_service.py` (EasyOCR; toggled by `KYC_ENABLE_REAL_OCR` setting) and `face_service.py` (face match confidence), then `kyc_service.validate_kyc_data()` for cross-validation against the user's profile.
5. Report moves to `PENDING_ADMIN_REVIEW`. Admin approves/rejects via the Documents page (`pages/admin/Documents.jsx`), updating `user.kyc_status`.

Rate-limited: `KYC_MAX_SUBMISSIONS_PER_DAY` (default 3) per user per UTC day.

---

### Environment Variables

All settings live in `cypher-backend/.env`. Required keys:

```
DATABASE_URL=postgresql+psycopg2://...
SECRET_KEY=<64-char random string>
REDIS_URL=redis://127.0.0.1:6379/0
FRONTEND_URL=http://localhost:5173
```

Optional (graceful fallback to console logging if absent): `MAIL_*`, `TWILIO_*`.

The frontend reads `VITE_API_URL` from `cypher-frontend/.env.local` (optional; defaults to `http://localhost:8000`).
