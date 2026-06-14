# DEPLOYMENT.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Engineering Guide
- **Tags:** `documentation`, `deployment`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-24


> Setup and deployment guide. Currently configured for local development only — production notes are in section 5.

---

## 1. Prerequisites

| Requirement | Minimum version | Notes |
|---|---|---|
| Python | 3.11+ | Backend runtime |
| Node.js | 18+ | Frontend build + dev server |
| PostgreSQL | 14+ | Primary database |
| Redis | 6+ | Celery broker and result backend |

---

## 2. Local Development Setup

### Clone and install dependencies

```bash
git clone <repo-url>
cd cypher

# Root tooling (concurrently)
npm install

# Frontend
cd cypher-frontend && npm install && cd ..

# Backend
cd cypher-backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate    # macOS/Linux
pip install -r requirements.txt
cd ..
```

### Configure environment

Create `cypher-backend/.env` with the following variables:

```env
# ── Required ────────────────────────────────────────────────────────────────

# PostgreSQL connection string
DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/dbname

# JWT signing secret — use 64+ random characters in production
SECRET_KEY=your-64-char-random-secret

# Redis connection
REDIS_URL=redis://127.0.0.1:6379/0

# Frontend origin (used for CORS)
FRONTEND_URL=http://localhost:5173

# ── Email (falls back to console logging if absent) ──────────────────────────

MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_FROM=your@gmail.com

# ── File uploads ─────────────────────────────────────────────────────────────

MAX_UPLOAD_SIZE_MB=10
UPLOAD_DIR=uploads
UPLOAD_BASE_URL=http://localhost:8000/uploads
PLATFORM_FEE_PERCENT=10.0

# ── KYC settings ─────────────────────────────────────────────────────────────

KYC_MAX_SUBMISSIONS_PER_DAY=3
KYC_FACE_MATCH_THRESHOLD=85.0
KYC_ENABLE_REAL_OCR=false

# ── Gemini AI — org document analysis (falls back to MODERATE if absent) ─────

GEMINI_API_KEY=

# ── Resend API — transactional email (takes priority over SMTP if set) ───────

RESEND_API_KEY=

# ── Firebase Admin SDK — phone MFA verification ───────────────────────────────
# Set to the JSON string of your Firebase service account (minified, one line)

FIREBASE_SERVICE_ACCOUNT_JSON=

# ── Notifications ─────────────────────────────────────────────────────────────

TRIAGE_NOTIFICATION_EMAIL=triage@cypher.io

# ── VPN (hybrid config) ───────────────────────────────────────────────────────

VPN_SERVER_ENDPOINT=35.202.69.61:51820
VPN_SERVER_PUBLIC_KEY=mU4GBUEcLiKwS2qTIhzcbd8GwHxXAkqBYdMLzTjXXgE=
VPN_CLIENT_IP_POOL=10.100.0.0/16
VPN_DNS_SERVERS=10.100.0.1, 1.1.1.1
VPN_BUSINESS_HOURS_START=8
VPN_BUSINESS_HOURS_END=20
VPN_HIGH_TRANSFER_BYTES=1073741824

# ── Hybrid VPN — credential vault encryption (Fernet key) ─────────────────────
# Generate with: python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
# Falls back to a key derived from SECRET_KEY if omitted (dev only — not recommended for production)

VPN_ENCRYPTION_KEY=
VPN_REVEAL_RATE_LIMIT=5
VPN_MONTHLY_COST_USD=15.00

# ── wg-easy REST API (required for CYPHER_MANAGED VPN mode) ───────────────────

WG_EASY_URL=http://your-wireguard-server:51821
WG_EASY_PASSWORD=your-wg-easy-admin-password

# ── NVIDIA NIM — AI vulnerability analysis ────────────────────────────────────

NVIDIA_API_KEY=
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_NIM_ENABLED=true
NIM_RATE_LIMIT_PER_HOUR=20
```

### Apply database migrations

```bash
cd cypher-backend && venv\Scripts\activate
alembic upgrade head
```

### Start all services

**Option A — recommended (all services via concurrently):**
```bash
npm run dev
```

**Option B — Windows batch script (3 separate windows):**
```bash
start.bat
```

**Option C — manual (3 separate terminals):**
```bash
# Terminal 1: FastAPI
cd cypher-backend && venv\Scripts\activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2: Celery worker
cd cypher-backend && venv\Scripts\activate
celery -A app.tasks.celery_app worker --loglevel=info --pool=solo

# Terminal 3: React frontend
cd cypher-frontend && npm run dev
```

### Stop all services

```bash
npm run stop        # kills all python.exe and node.exe processes (Windows)
# or
./stop_cypher.ps1
```

### Access URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |
| ReDoc | http://localhost:8000/redoc |
| Health check | http://localhost:8000/health |

---

## 3. npm Scripts Reference

| Script | Command | What it does |
|---|---|---|
| `npm run dev` | `concurrently ...` | Starts Celery worker + FastAPI + Vite in parallel; kills all on any failure |
| `npm run build` | `cd cypher-frontend && npm run build` | Vite production build (output: `cypher-frontend/dist/`) |
| `npm run stop` | `taskkill /F /IM python.exe ...` | Force-kills all Python and Node processes (Windows) |

---

## 4. Database Migrations

```bash
cd cypher-backend && venv\Scripts\activate

alembic upgrade head                          # apply all pending migrations
alembic revision --autogenerate -m "message"  # generate migration from model changes
alembic downgrade -1                          # roll back one migration
alembic history                               # list all migrations
alembic current                               # show current applied revision
```

### Migration history

| Revision | Date | Description |
|---|---|---|
| `a351b1c6` | 2026-03-17 | Initial PostgreSQL schema |
| `b2f4a8c9` | 2026-03-24 | KYC pipeline schema (`kyc_verification_report`) |
| `b8b205da` | 2026-04-04 | Escrow changes; add `signer_ip`, `document_hash` |
| `d0e4bdc8` | 2026-04-04 | Add AI analysis fields to `verification_document` |
| `e1f2a3b4` | 2026-04-10 | VPN session log and device compliance tables |
| `e4f1a2b3` | 2026-04-10 | Researcher skills and interests fields |
| `68012f07` | 2026-04-11 | Researcher onboarding fields; remove deprecated VPN tables |
| `db8a5fc7` | 2026-04-11 | Merge heads (reconciliation migration) |
| `b1124db5` | 2026-04-11 | Org onboarding and team management setup |
| `f3a1b2c4` | 2026-04-14 | Add `id_front_b64` and `id_back_b64` to `kyc_verification_report` |
| `0ce99e96` | 2026-04-15 | Locked vault, AI verification table, MLOps tables |
| `c1d2e3f4` | 2026-04-15 | Add `FACE_ID` to `mfamethod` enum |
| `208c9539` | 2026-04-17 | Triage team assignment |
| `8eb63265` | 2026-04-18 | Add VPN fields to `program_researcher` |
| `a7f3c2e1` | 2026-04-19 | Add `triage_message` table |
| `c9a0b1d2` | 2026-04-25 | Add `asset_identifier` to `bug` |
| `d1e2f3a4` | 2026-04-25 | Add `program_type` and `tags` to `program` |
| `9d7a4c3b` | 2026-05-01 | Hybrid VPN: `vpn_credential`, `vpn_provisioning_request`, VPN enums |
| `3a9f1b2c` | 2026-05-05 | VPN session metrics columns (bytes, anomaly_score) |
| `177809827` | 2026-05-06 | VPN session enhanced columns (no-op placeholder) |
| `stable-ml-001` | 2026-05-20 | Add ML engine columns to `triage` (ml_severity, nim_severity, consensus_source, etc.) |
| `stable-ml-002` | 2026-05-22 | Add `ml_feedback` table for continuous learning loop | **(latest)** |

### Seeding test data

```bash
cd cypher-backend && venv\Scripts\activate
python seed_egyptian_data.py
```

---

## 5. Railway Deployment

The backend is deployed to Railway using `cypher-backend/railway.toml` with the `nixpacks` builder.

### Environment variables on Railway

Set all variables from section 2 above via Railway's dashboard. Key differences from local:

| Variable | Production value |
|---|---|
| `DATABASE_URL` | Railway-provisioned PostgreSQL URL |
| `REDIS_URL` | Railway-provisioned Redis URL — starts with `rediss://` for SSL |
| `FRONTEND_URL` | `https://cypherplatfrom.me` |
| `UPLOAD_BASE_URL` | Railway backend public URL + `/uploads` |

**Redis SSL:** When `REDIS_URL` starts with `rediss://`, Celery automatically enables SSL with `ssl_cert_reqs: CERT_NONE` (see `app/tasks/celery_app.py`). No additional configuration needed.

### CORS

`app/main.py` includes the production frontend domains:
```python
"https://cypherplatfrom.me"
"https://www.cypherplatfrom.me"
```
`FRONTEND_URL` on Railway should also be set to `https://cypherplatfrom.me`.

---

## 6. Production Considerations

Remaining items before a fully hardened production deployment:

### Security
- [ ] Set a strong `SECRET_KEY` (64+ random characters — never use the default)
- [ ] Implement AES-256 encryption for fields currently marked `# stored encrypted` (`Withdrawal.account_details`, `Researcher.id_number`, `Organization.registration_number`, `Vulnerability_Report.account_details`)
- [ ] Run Uvicorn behind a reverse proxy (nginx or Caddy) with TLS termination if not using Railway's built-in TLS
- [ ] Set secure cookie flags (`secure=True`) on the refresh token cookie for HTTPS

### Infrastructure
- [ ] Validate production VPN mode per program (`NONE`, `ORG_MANAGED`, `CYPHER_MANAGED`) and provision wg-easy credentials where required
- [ ] Migrate `uploads/` to object storage (S3, GCS, or equivalent) — local filesystem does not scale horizontally and has no redundancy
- [ ] Add real payment gateway credentials (Stripe, PayPal, or regional gateway) to replace the current in-platform-only ledger

### Operations
- [ ] Configure Celery task monitoring (Flower or similar)
- [ ] Add a CI/CD pipeline for automated testing and deployments
- [ ] Set `KYC_ENABLE_REAL_OCR=true` and configure `GEMINI_API_KEY` for production AI features

### Service port reference

| Service | Port | Notes |
|---|---|---|
| PostgreSQL | 5432 | External; configure via `DATABASE_URL` |
| Redis | 6379 | External; configure via `REDIS_URL` |
| FastAPI (Uvicorn) | 8000 | Put behind reverse proxy in production |
| Celery Worker | — | Background process; no exposed port |
| Vite Dev Server | 5173 | Development only; use `npm run build` for production |

---

## 7. Vercel Deployment (Frontend)

The frontend can be deployed to Vercel. A `cypher-frontend/vercel.json` is already configured to rewrite all routes to `index.html` for client-side routing:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

Set the `VITE_API_URL` environment variable in your Vercel project settings to the Railway backend URL.

---

## Related

- [README.md](README.md) — quick start overview
- [ARCHITECTURE.md](ARCHITECTURE.md) — system design and service boundaries
- [SECURITY.md](SECURITY.md) — security controls and production hardening

---

*Last updated: 2026-05-09 — auto-generated by md-sync.*
