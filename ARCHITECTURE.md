# ARCHITECTURE.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Architecture & System
- **Tags:** `documentation`, `architecture`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


## 1. High-Level System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser / SPA                            │
│                    React 19 + Vite + Tailwind                   │
│   Zustand (auth · ui · theme) + TanStack Query (server state)   │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS / Axios (JWT Bearer)
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                      FastAPI (Uvicorn) v2.0.0                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │
│  │  routers │→ │ services │→ │  models  │→ │  SQLAlchemy  │   │
│  │ (HTTP)   │  │(biz logic│  │ (ORM)    │  │  Session     │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────┬───────┘   │
│                                                     │           │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Celery Worker (async tasks)                               │ │
│  │  - email_tasks.py  (email/SMS/WhatsApp delivery)           │ │
│  │  - finance_tasks.py (AI analysis, reputation, payouts)     │ │
│  │  - kyc_tasks.py    (OCR, face match, cross-validation)     │ │
│  │  - doc_tasks.py    (NIM vision org document analysis)      │ │
│  │  - ai_tasks.py     (NIM vuln analysis, scoring, decay)     │ │
│  └────────────────────────────────────────────────────────────┘ │
└──────────────┬────────────────────┬────────────────────────────┘
               │                    │
               ▼                    ▼
   ┌───────────────────┐   ┌────────────────────┐
   │   PostgreSQL DB   │   │   Redis             │
   │  (primary store)  │   │  - Celery broker    │
   │  Alembic migrations│  │  - Celery results   │
   └───────────────────┘   │  - NIM runtime flag │
               │            └────────────────────┘
   ┌───────────────────┐
   │  Local Filesystem │
   │  uploads/documents│
   │  uploads/attachments│
   └───────────────────┘

External Services:
  ┌──────────┐  ┌──────────────────┐  ┌──────────────────────┐
  │  Twilio  │  │   SMTP / Resend  │  │  NVIDIA NIM          │
  │ SMS/WA   │  │ (email delivery) │  │  (AI inference)      │
  └──────────┘  └──────────────────┘  └──────────────────────┘
  ┌──────────┐  ┌──────────────────┐
  │ Firebase │  │  Google Gemini   │
  │ Phone OTP│  │ (org doc backup) │
  └──────────┘  └──────────────────┘
```

---

## 2. Component Breakdown

### React Frontend (`cypher-frontend/`)
Single-page application built with React 19 and Vite. Routing is handled by React Router 6 with role-based protection via `ProtectedRoute.jsx`. Pages are organized by role (`researcher/`, `org/`, `triage/`, `admin/`, `auth/`, `public/`). Server state is managed by TanStack Query with an Axios client (`src/api/axios.js`) that automatically attaches JWT tokens and handles 401 refresh. Zustand manages three stores of client-side state: `authStore` (current user, tokens), `uiStore` (sidebar, modals, global loading), and `themeStore` (dark/light/system preference with localStorage persistence). Forms use React Hook Form + Zod validation. UI uses Tailwind CSS with Headless UI for accessible components and Lucide for icons.

Browser-side face detection during the KYC wizard uses `@vladmandic/face-api` (TensorFlow.js), loaded via `src/utils/faceDetection.js`. The utility loads TinyFaceDetector, FaceLandmark68TinyNet, and FaceRecognitionNet from `/public/models` on first use (idempotent singleton). It is used for real-time liveness checks against the webcam before capturing the selfie frame — no face data is sent to a third party; the encoded image goes only to the Cypher API.

### FastAPI Backend (`cypher-backend/`)
Async Python API built with FastAPI and Uvicorn (API version `2.0.0`). Organized in a layered pattern: routers handle HTTP concerns (request parsing, response serialization), services contain all business logic, models define the database schema via SQLAlchemy ORM. The `dependencies.py` file provides `get_current_user` which all protected routes depend on. Request/response contracts are defined with Pydantic v2 schemas. CORS is configured to accept requests from the frontend origin only.

#### Service layer — full inventory

| Service file | Responsibility |
|---|---|
| `auth_service.py` | Registration, login, MFA orchestration, token issuance |
| `kyc_service.py` | Cross-validation engine — matches OCR-extracted fields against user profile |
| `ocr_service.py` | ID document text extraction via EasyOCR (`KYC_ENABLE_REAL_OCR` toggle) |
| `face_service.py` | Server-side face comparison using YuNet (detector) + SFace (recognizer) ONNX models; used for Face ID MFA (login selfie vs KYC selfie) and KYC liveness check |
| `firebase_service.py` | Firebase Admin SDK wrapper — verifies phone OTP tokens issued by the client SDK |
| `nvidia_nim_service.py` | NVIDIA NIM AI inference — four model wrappers (see §8 AI Integration) |
| `ai_service.py` | TF-IDF duplicate detection orchestrator; calls `nvidia_nim_service` for CVSS scoring |
| `cypher_ai_service.py` | CRUD helpers for `CypherAIVerification` records (admin-gated AI bug verifier) |
| `scoring_service.py` | Multi-dimensional researcher reputation: severity base × difficulty × first-blood × streak × accuracy × KYC trust; penalty deduction; monthly decay |
| `reputation_service.py` | Review-based entity reputation: averages org/researcher review ratings, excluding unresolved disputed reviews |
| `email_service.py` | Email composition and dispatch (SMTP or Resend) |
| `triage_service.py` | Bug triage workflow — state transitions, assignment, resolution |
| `vpn_service.py` | WireGuard VPN config generation and peer management |
| `ai_vpn_tester.py` | AI-powered VPN endpoint tester (simulates VPN tunnel to verify internal bug endpoints; production routing pending) |
| `ai_cache.py` | Caching layer for AI inference results to reduce NIM API calls |

### SQLAlchemy ORM + Alembic
All database interaction goes through SQLAlchemy 2.0 sessions. Raw SQL is not used in application code. Schema changes are managed exclusively through Alembic migration scripts. The session factory is in `database.py` and injected into routes via FastAPI's dependency injection.

### Celery Workers
Heavy operations run asynchronously in Celery workers connected to Redis as both broker and result backend. Five task modules exist:

| Module | Tasks |
|---|---|
| `email_tasks.py` | Verification emails, password resets, MFA code delivery, selection notifications |
| `finance_tasks.py` | AI duplicate detection, CVSS scoring, reputation recalculation, withdrawal processing |
| `kyc_tasks.py` | OCR extraction, face liveness detection, cross-validation, KYC status update |
| `doc_tasks.py` | NIM vision (or Gemini fallback) analysis for organization verification documents |
| `ai_tasks.py` | `analyze_report_ai` (NIM deepseek-r1 report analysis), `award_bug_points_task`, `apply_penalty_task`, `apply_decay_task` (monthly Celery beat) |

Workers run as a separate process from the API server.

### Redis
Serves three purposes: Celery message broker (task queues), Celery result backend (task state tracking), and runtime configuration store. The key `platform:nim_enabled` in Redis lets a Super Admin toggle the NVIDIA NIM AI integration on/off without a deploy; the value `"0"` disables it, anything else (or key absence) defers to the `NVIDIA_NIM_ENABLED` config default.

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
7. Service enqueues a Celery task (`analyze_report_ai`) in Redis.
8. FastAPI returns 201 with created report data.
9. Celery worker picks up `analyze_report_ai`, runs TF-IDF similarity check against existing bugs, then calls `nvidia_nim_service.analyze_vulnerability` (deepseek-r1) for severity/CVSS scoring, saves `triage` record to DB.
10. Report now appears in triage queue for staff review.

---

## 4. Auth and Security

- **Registration**: bcrypt-hashed password stored; verification email sent via Celery.
- **Login**: credentials validated; if MFA enabled, a session-scoped OTP is sent (TOTP/Email) or Firebase phone auth is initiated (SMS/WhatsApp); for phone methods the client receives a Firebase ID token from its own Firebase SDK flow and submits it to `POST /auth/login/2fa` as `firebase_token`; final access+refresh tokens issued after MFA confirm.
- **Face ID MFA**: when Face ID MFA is enabled, login requires a selfie upload. `face_service.py` compares the login selfie against the stored KYC selfie using YuNet + SFace ONNX models (cosine similarity × 100). The threshold is `FACE_MFA_THRESHOLD = 60`; scores below this are rejected.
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
| Resend | Transactional email delivery (alternative to SMTP; takes priority when set) | `RESEND_API_KEY` |
| Redis | Celery task broker/result backend + NIM runtime toggle | `REDIS_URL` |
| Local filesystem | File uploads (documents, attachments) | `UPLOAD_DIR`, `UPLOAD_BASE_URL`, `MAX_UPLOAD_SIZE_MB` |
| NVIDIA NIM | AI inference for vulnerability analysis, executive summaries, remediation, and document vision analysis | `NVIDIA_API_KEY`, `NVIDIA_BASE_URL`, `NVIDIA_NIM_ENABLED`, `NIM_RATE_LIMIT_PER_HOUR` |
| Google Gemini AI | Organization document visual analysis fallback when NIM unavailable | `GEMINI_API_KEY` (graceful fallback to MODERATE score if absent) |
| Firebase Admin SDK | Phone number OTP verification — validates client-issued Firebase ID tokens and extracts verified phone number | `FIREBASE_SERVICE_ACCOUNT_JSON` (JSON string of service account) |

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

## 8. AI Integration

### NVIDIA NIM

All AI inference routes through `app/services/nvidia_nim_service.py` via the OpenAI-compatible NIM endpoint (`NVIDIA_BASE_URL`, default `https://integrate.api.nvidia.com/v1`). Four model wrappers are exposed:

| Function | Model | Called When |
|---|---|---|
| `analyze_vulnerability(bug_type, description, cwe)` | `meta/llama-3.3-70b-instruct` | Bug submitted → `analyze_report_ai` Celery task; returns severity, CVSS estimate (0–10), attack vector, impact, reasoning, confidence (0–1) |
| `generate_executive_summary(report_title, bugs_summary)` | `meta/llama-3.2-3b-instruct` | Report accepted; generates a 3–5 sentence CISO-level plain-English summary |
| `suggest_remediation(bug_type, description, cwe, code_context)` | `meta/llama-3.1-405b-instruct` | Triage staff requests remediation guidance; returns a numbered guide with corrected code snippet |
| `analyze_organization_document(file_path, document_type, user_description)` | `meta/llama-3.2-11b-vision-instruct` | Org KYC document submitted; PDF pages are rasterized via PyMuPDF before encoding; returns score (`GOOD`/`MODERATE`/`BAD`) and 2–3 sentence feedback |

**Input sanitization:** All user-controlled text is passed through `_sanitize()` before being included in prompts. This strips common prompt-injection patterns (e.g. "ignore previous instructions", special tokens, `[INST]` blocks) and redacts secrets matching common API key patterns.

**Reliability:** Each NIM call uses `_call_with_retry()` — up to 3 attempts with exponential backoff (1 s, 2 s, 4 s). The per-call timeout is 30 seconds. All functions return typed fallback values when NIM is unavailable so no request thread is ever blocked on an AI failure.

**Runtime toggle:** The Redis key `platform:nim_enabled` lets a Super Admin disable NIM at runtime without a redeploy. Setting it to `"0"` disables all NIM calls; the absence of the key or value `"1"` defers to `NVIDIA_NIM_ENABLED` in config.

**Rate limiting:** `NIM_RATE_LIMIT_PER_HOUR` (default `20`) controls the maximum NIM calls per user per hour, enforced in the service layer.

**Graceful degradation:** When `NVIDIA_API_KEY` is absent or NIM is disabled, every function returns a clearly labelled stub value (e.g. severity `MEDIUM`, CVSS `5.0`, confidence `0.0`) so the rest of the platform continues to function without AI assistance.

### Server-side Face Recognition

`app/services/face_service.py` implements production-grade face comparison using two ONNX models stored in `app/services/face_models/`:

- **YuNet** (`yunet.onnx`, 228 KB) — anchor-free face detector that returns a bounding box and 5 facial landmarks
- **SFace** (`sface.onnx`, 9.5 MB) — INT8 face recognizer that produces a 128-dimensional L2-normalised embedding

The pipeline: resize image to 640 × 640 → run YuNet → align face to canonical ArcFace 112 × 112 layout using Umeyama similarity transform → run SFace → return cosine similarity × 100 as the match score. A centre-crop fallback is used when YuNet finds no face (low-resolution or profile shots).

Used in two places:
1. **KYC processing** (`kyc_tasks.py`): compares the submitted live selfie against the KYC reference image; result recorded in the `kyc_verification_report`.
2. **Face ID MFA** (`auth` router): compares the login selfie against the stored KYC selfie; `FACE_MFA_THRESHOLD = 60` (cosine score) must be exceeded to pass.

### Browser-side Face Detection

`src/utils/faceDetection.js` uses `@vladmandic/face-api` (TensorFlow.js) for real-time liveness detection in the KYC wizard. Three models are loaded from `/public/models` on first use: TinyFaceDetector, FaceLandmark68TinyNet, and FaceRecognitionNet. The singleton loader is idempotent — multiple KYC wizard components can call `loadModels()` safely. Detection runs at each webcam frame before the user can capture a selfie, ensuring a face is present and centred.

---

## 9. Frontend State Management

Three Zustand stores manage all client-side state:

### `authStore` (`src/store/authStore.js`)
```js
// state
{ user: null | { user_type, ...fields }, token: null | string }
// actions
setAuth(user, token)   // login
clearAuth()            // logout
isAuthenticated()      // → boolean
userType()             // → user?.user_type | null
```

### `uiStore` (`src/store/uiStore.js`)
```js
// state
{ sidebarOpen: true, mobileSidebarOpen: false, activeModal: null, globalLoading: false }
// actions
toggleSidebar(), toggleMobileSidebar(), closeMobileSidebar()
openModal(name), closeModal()
setGlobalLoading(bool)
```

### `themeStore` (`src/store/themeStore.js`)
Persisted to `localStorage` under the key `cypher-theme`.
```js
// state
{ theme: 'dark' | 'light' | 'system' }   // default: 'dark'
// actions
setTheme(theme)     // set explicit preference
resolvedTheme()     // → 'dark' | 'light'
                    // respects window.matchMedia when theme === 'system'
```

---

*Last updated: 2026-04-26*
