# Cypher — Bug Bounty & Vulnerability Disclosure Platform

A full-stack web application connecting organizations running bug bounty programs with security researchers who discover vulnerabilities. Cypher manages the entire workflow: program creation, researcher applications, vulnerability reporting, triage, payments, and dispute resolution.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | FastAPI, SQLAlchemy 2.0, Pydantic 2, Alembic |
| **Database** | PostgreSQL (local/XAMPP or configurable) |
| **Task Queue** | Celery + Redis |
| **Auth** | JWT, bcrypt, TOTP (pyotp), Firebase (phone auth), Twilio (SMS/WhatsApp) |
| **Frontend** | React 19, Vite, React Router 6 |
| **Styling** | Tailwind CSS |
| **State** | Zustand (auth), TanStack Query (server state) |
| **Forms** | React Hook Form + Zod |
| **Charts** | Recharts |

---

## Project Structure

```
cypher/
├── cypher-backend/          # FastAPI backend
│   ├── app/
│   │   ├── main.py          # App entry point, router registration
│   │   ├── config.py        # Environment settings (Pydantic BaseSettings)
│   │   ├── database.py      # SQLAlchemy engine & session
│   │   ├── dependencies.py  # Auth dependency injection
│   │   ├── models/          # ORM models (user, org, program, report, finance…)
│   │   ├── routers/         # API route handlers (one file per domain)
│   │   ├── schemas/         # Pydantic request/response schemas (e.g. kyc.py)
│   │   ├── services/        # Business logic (auth, email, AI scoring, KYC, Gemini, VPN)
│   │   ├── tasks/           # Celery async tasks (email, finance, kyc, doc)
│   │   └── utils/           # Security helpers, audit logging, UUID utils
│   ├── alembic/             # Database migrations
│   ├── uploads/             # Uploaded files (documents, attachments)
│   ├── requirements.txt
│   ├── alembic.ini
│   └── .env                 # Backend environment variables
│
├── cypher-frontend/         # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx          # Client-side router
│   │   ├── api/             # Axios client + API functions
│   │   ├── pages/
│   │   │   ├── auth/        # Login, register, MFA, password reset
│   │   │   ├── public/      # Home, About, FAQ
│   │   │   ├── researcher/  # Researcher dashboard, programs, reports, wallet
│   │   │   ├── org/         # Org dashboard, programs, applications, payments
│   │   │   ├── triage/      # Triage queue and report review
│   │   │   └── admin/       # Admin dashboard, documents, disputes
│   │   ├── components/      # Shared UI components
│   │   ├── layouts/         # Role-specific dashboard layouts
│   │   └── store/           # Zustand stores (authStore, uiStore)
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── package.json             # Root monorepo scripts (concurrently)
├── start.bat                # Windows: launch all services
├── start_cypher.ps1         # PowerShell: launch all services
└── stop_cypher.ps1          # PowerShell: stop all services
```

---

## User Roles

| Role | Description |
|---|---|
| **Researcher** | Security researchers who submit vulnerability reports |
| **Org Member** | Organization staff who create and manage bounty programs |
| **Staff** | Triage/support staff who review and classify reports |
| **Admin** | Platform administrators (verification, disputes, user management) |

---

## API Overview

The backend runs at `http://localhost:8000`.

- **Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`
- **Health check:** `GET /health`

Key route groups:

| Prefix | Description |
|---|---|
| `/auth` | Register, login, MFA, token refresh, password reset |
| `/users` | Profile management, document uploads, top researchers |
| `/organizations` | Org CRUD, members, invitations |
| `/programs` | Bug bounty program lifecycle, scope, rewards |
| `/applications` | Researcher applications, NDA signing, selection |
| `/reports` | Vulnerability report submission, review, comments, attachments |
| `/triage` | Triage queue, severity decisions |
| `/payments` | Escrow funding, down payments, final bounty payouts, invoices |
| `/wallet` | Researcher wallet, withdrawals |
| `/kyc` | Researcher identity KYC submission and status |
| `/reviews` | Reviews and disputes |
| `/disputes` | Dispute resolution |
| `/programs/{id}/testing` | VPN testing setup, session logging, device compliance |
| `/admin` | Admin-only operations (users, documents, disputes, VPN monitoring) |

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL (or Supabase project)
- Redis (or [Redis for Windows](https://github.com/microsoftarchive/redis))

### 1. Clone & Install

```bash
git clone <repo-url>
cd cypher

# Install root monorepo tooling
npm install

# Install frontend dependencies
cd cypher-frontend && npm install && cd ..

# Install backend dependencies
cd cypher-backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate    # macOS/Linux
pip install -r requirements.txt
cd ..
```

### 2. Configure Environment

Create `cypher-backend/.env`:

```env
# Database
DATABASE_URL=postgresql+psycopg2://user:password@host:port/dbname

# JWT
SECRET_KEY=your-64-char-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# Frontend (for CORS)
FRONTEND_URL=http://localhost:5173

# Redis
REDIS_URL=redis://127.0.0.1:6379/0

# Email (Gmail SMTP)
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_FROM=your@gmail.com

# File uploads
MAX_UPLOAD_SIZE_MB=10
UPLOAD_DIR=uploads
PLATFORM_FEE_PERCENT=10

# Twilio (SMS/WhatsApp MFA)
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=
TWILIO_VERIFY_SERVICE_SID=

# KYC settings
KYC_MAX_SUBMISSIONS_PER_DAY=3
KYC_FACE_MATCH_THRESHOLD=85.0
KYC_ENABLE_REAL_OCR=false

# Gemini AI (org document analysis — optional, falls back to MODERATE score if absent)
GEMINI_API_KEY=

# Resend email API (alternative to SMTP; takes priority if set)
RESEND_API_KEY=

# Firebase Admin SDK — JSON string of service account (for phone MFA verification)
FIREBASE_SERVICE_ACCOUNT_JSON=

# Triage notification email
TRIAGE_NOTIFICATION_EMAIL=triage@cypher.io
```

### 3. Run Database Migrations

```bash
cd cypher-backend
venv\Scripts\activate
alembic upgrade head
```

### 4. Start All Services

**Option A — npm (recommended, runs all services concurrently):**
```bash
npm run dev
```

**Option B — Windows batch script:**
```bash
start.bat
```

**Option C — Manual (three separate terminals):**
```bash
# Terminal 1: FastAPI backend
cd cypher-backend && venv\Scripts\activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2: Celery worker
cd cypher-backend && venv\Scripts\activate
celery -A app.tasks.celery_app worker --loglevel=info --pool=solo

# Terminal 3: React frontend
cd cypher-frontend
npm run dev
```

**Services:**
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8000`
- API Docs: `http://localhost:8000/docs`

### 5. Stop All Services

```bash
npm run stop
```

---

## Frontend Routes

### Public
| Path | Page |
|---|---|
| `/` | Home |
| `/about` | About |
| `/faq` | FAQ |
| `/privacy` | Privacy Policy |
| `/terms` | Terms of Service |
| `/login` | Login |
| `/register` | Register |
| `/forgot-password` | Password Recovery |
| `/reset-password` | Password Reset |
| `/mfa` | MFA Verification |

### Researcher
| Path | Page |
|---|---|
| `/researcher/dashboard` | Dashboard |
| `/researcher/onboarding` | Onboarding wizard (skills, preferences) |
| `/researcher/programs` | Browse programs |
| `/researcher/applications` | My applications |
| `/researcher/reports` | My reports |
| `/researcher/reports/new` | Submit report |
| `/researcher/wallet` | Wallet & withdrawals |

### Organization
| Path | Page |
|---|---|
| `/org/dashboard` | Dashboard |
| `/org/onboarding` | Organization onboarding |
| `/org/programs` | My programs |
| `/org/programs/create` | Create program |
| `/org/applications` | Received applications |
| `/org/reports` | Vulnerability reports |
| `/org/payments` | Bounty payments |
| `/org/wallet` | Organization wallet |
| `/org/team` | Team management |

### Staff / Triage
| Path | Page |
|---|---|
| `/triage/queue` | Triage queue |
| `/triage/reports/:id` | Report review |

### Admin
| Path | Page |
|---|---|
| `/admin/dashboard` | User overview |
| `/admin/documents` | Verification documents (KYC review) |
| `/admin/disputes` | Disputes management |
| `/admin/vpn` | VPN session monitoring & RBAC matrix |

---

## Database

PostgreSQL (local via XAMPP in development, or any PostgreSQL instance via `DATABASE_URL`). Migrations managed with Alembic.

Key domains:

- **Identity:** `users`, `researchers`, `staff`, `admins`
- **Organizations:** `organizations`, `organization_members`
- **Programs:** `programs`, `program_settings`, `reward_configs`, `scopes`
- **Applications:** `applications`, `program_researchers`
- **Reports:** `vulnerability_reports`, `bugs`, `attachments`, `report_comments`
- **Triage:** `triage`, `triage_teams`, `similar_bugs`
- **Finance:** `wallets`, `ledger_entries`, `invoices`, `payments`, `bounty_payouts`, `withdrawals`
- **Meta:** `reviews`, `disputes`, `verification_documents`, `audit_logs`, `rate_limits`, `abuse_scores`

To seed test data:
```bash
cd cypher-backend && venv\Scripts\activate
python seed_egyptian_data.py
```

---

## Documentation

| File | Contents |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | System design, component breakdown, data flow, auth, external integrations |
| [DATABASE.md](DATABASE.md) | Full table reference, state machines, design patterns |
| [API.md](API.md) | Endpoint reference (all routes, auth requirements, error codes) |
| [UML.md](UML.md) | ER diagram, component diagram, sequence diagrams, state diagrams |
| [SECURITY.md](SECURITY.md) | JWT, MFA, RBAC, audit logging, encrypted fields, upload security |
| [TESTING.md](TESTING.md) | How to run tests, test file descriptions, adding new tests |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Local setup, env variables, migrations, production checklist |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Development workflow, commit format, code review checklist |
| [TROUBLESHOOTING.md](TROUBLESHOOTING.md) | Common issues: admin login, Alembic errors, ENUM fixes, Redis/Celery, CORS |
| [GLOSSARY.md](GLOSSARY.md) | Domain terms: 3-way handshake, escrow, KYC, triage, double-entry ledger |
| [DECISIONS.md](DECISIONS.md) | Architecture Decision Records |
| [CONVENTIONS.md](CONVENTIONS.md) | Naming, error handling, commit format, always/never rules |
| [CONTEXT.md](CONTEXT.md) | Business rules, out-of-scope, known gotchas |
| [ROADMAP.md](ROADMAP.md) | Phase completion status and planned work |

---

## Authentication & Security

- **JWT** access tokens (30 min) + refresh tokens (7 days)
- **MFA** via TOTP (authenticator app), Email OTP, SMS (Firebase phone auth), or WhatsApp (Firebase phone auth)
- **Password reset** via email link
- **KYC identity verification** for researchers (ID document OCR, face liveness match, admin review)
- **Document verification** (KYC) for organizations
- **Audit logging** on all sensitive operations
- **Abuse scoring** and rate limiting on API endpoints
- **CORS** restricted to frontend origin

---

*Last updated: 2026-04-15 — auto-generated by md-sync.*
