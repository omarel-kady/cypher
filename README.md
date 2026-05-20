# Cypher — Bug Bounty & Vulnerability Disclosure Platform

## Document Metadata
- **Type:** Project Overview
- **Tags:** `documentation`, `overview`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [API](API.md), [ARCHITECTURE](ARCHITECTURE.md), [CONTEXT](CONTEXT.md)
- **Last Updated:** 2026-05-09


A full-stack web application connecting organizations running bug bounty programs with security researchers who discover vulnerabilities. Cypher manages the entire workflow: program creation, researcher applications, vulnerability reporting, triage, payments, and dispute resolution.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | FastAPI, SQLAlchemy 2.0, Pydantic 2, Alembic |
| **Database** | PostgreSQL (local/XAMPP or configurable) |
| **Task Queue** | Celery + Redis |
| **Auth** | JWT, bcrypt, TOTP (pyotp), Firebase (phone auth), Twilio (SMS/WhatsApp), Face ID |
| **AI** | NVIDIA NIM (deepseek-r1) — vulnerability analysis, CVSS scoring, duplicate detection, executive summaries |
| **Frontend** | React 19, Vite, React Router 6 |
| **Styling** | Tailwind CSS |
| **State** | Zustand (auth, theme, UI), TanStack Query (server state) |
| **Forms** | React Hook Form + Zod |
| **Charts** | Recharts |
| **3D / Animation** | Three.js, React Three Fiber, Framer Motion, GSAP |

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
│   │   ├── services/        # Business logic (auth, email, AI scoring, KYC, NIM, VPN)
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
│   │   │   ├── public/      # Home, About, FAQ, Explore
│   │   │   ├── researcher/  # Researcher dashboard, programs, reports, wallet, VPN
│   │   │   ├── org/         # Org dashboard, programs, applications, payments
│   │   │   ├── triage/      # Triage queue, report review, AI logs, performance
│   │   │   ├── admin/       # Admin dashboard, command center, user management
│   │   │   └── shared/      # Leaderboard, reviews, settings, notifications
│   │   ├── components/      # Shared UI components
│   │   ├── layouts/         # Role-specific dashboard layouts
│   │   └── store/           # Zustand stores (authStore, uiStore, themeStore)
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

The backend runs at `http://localhost:8000` (API version **2.0.0**).

- **Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`
- **Health check:** `GET /health`

Key route groups:

| Prefix | Description |
|---|---|
| `/auth` | Register, login, MFA, token refresh, password reset |
| `/users` | Profile management, document uploads, top researchers, leaderboard |
| `/organizations` | Org CRUD, members, invitations |
| `/programs` | Bug bounty program lifecycle, scope, rewards |
| `/applications` | Researcher applications, NDA signing, selection |
| `/reports` | Vulnerability report submission, review, comments, attachments |
| `/triage` | Triage queue, severity decisions, AI triage logs |
| `/payments` | Escrow funding, down payments, final bounty payouts, invoices |
| `/wallet` | Researcher wallet, withdrawals |
| `/kyc` | Researcher identity KYC submission and status |
| `/reviews` | Reviews and disputes |
| `/disputes` | Dispute resolution |
| `/notifications` | In-app notification delivery and read/unread management |
| `/programs/{id}/testing` | VPN testing setup (5-phase flow), session logging, device compliance |
| `/admin` | Admin-only operations (users, documents, disputes, VPN monitoring, command center) |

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

# NVIDIA NIM AI (deepseek-r1 — optional, degrades gracefully if absent)
NVIDIA_API_KEY=
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_NIM_ENABLED=true
NIM_RATE_LIMIT_PER_HOUR=20

# Resend email API (alternative to SMTP; takes priority if set)
RESEND_API_KEY=

# Firebase Admin SDK — JSON string of service account (for phone MFA verification)
FIREBASE_SERVICE_ACCOUNT_JSON=

# Triage notification email
TRIAGE_NOTIFICATION_EMAIL=triage@cypher.io

# VPN server configuration (WireGuard)
VPN_SERVER_ENDPOINT=vpn.cypher.io:51820
VPN_SERVER_PUBLIC_KEY=<SERVER_PUBLIC_KEY>
VPN_CLIENT_IP_POOL=10.100.0.0/16
VPN_DNS_SERVERS=10.100.0.1, 1.1.1.1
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
| `/explore` | Explore Home |
| `/explore/researcher` | Researcher Info |
| `/explore/organization` | Organization Info |
| `/login` | Login |
| `/register` | Register |
| `/forgot-password` | Password Recovery |
| `/reset-password` | Password Reset |
| `/mfa` | MFA Verification |
| `/verify-email` | Email Verification |

### Researcher
| Path | Page |
|---|---|
| `/researcher/dashboard` | Dashboard |
| `/researcher/onboarding` | Onboarding wizard (skills, preferences) |
| `/researcher/applications` | My applications |
| `/researcher/applications/:id/nda` | Full-page NDA review and signature flow |
| `/researcher/reports` | My reports |
| `/researcher/reports/new` | Submit report |
| `/researcher/reports/:id` | Report detail |
| `/researcher/wallet` | Wallet & withdrawals |
| `/researcher/vpn` | VPN testing environment |
| `/researcher/reviews` | Reviews & disputes |
| `/researcher/leaderboard` | Researcher leaderboard & scoring |
| `/researcher/settings` | Account settings |
| `/researcher/notifications` | Notifications |

### Organization
| Path | Page |
|---|---|
| `/org/dashboard` | Dashboard |
| `/org/onboarding` | Organization onboarding |
| `/org/programs` | My programs |
| `/org/programs/create` | Create program |
| `/org/programs/:id/edit` | Edit program |
| `/org/programs/:id/activity` | Program activity |
| `/org/programs/:id` | Program detail |
| `/org/applications` | Received applications |
| `/org/reports` | Vulnerability reports |
| `/org/documents` | Organization documents |
| `/org/payments` | Bounty payments |
| `/org/payments/escrow/:invoiceId` | Full-page escrow authorization and OTP flow |
| `/org/wallet` | Organization wallet |
| `/org/team` | Team management |
| `/org/profile` | Organization profile |
| `/org/reviews` | Reviews & disputes |
| `/org/settings` | Account settings |
| `/org/notifications` | Notifications |

### Staff / Triage
| Path | Page |
|---|---|
| `/triage/dashboard` | Triage dashboard |
| `/triage/queue` | Triage queue |
| `/triage/reports/:id` | Report review |
| `/triage/team` | Team load & assignments |
| `/triage/performance` | My performance metrics |
| `/triage/ai-logs` | AI triage decision logs |
| `/triage/settings` | Account settings |
| `/triage/notifications` | Notifications |

### Admin
| Path | Page |
|---|---|
| `/admin/dashboard` | User overview |
| `/admin/command-center` | Platform command center |
| `/admin/reports` | All vulnerability reports |
| `/admin/organizations` | Organization management |
| `/admin/finance` | Platform finance overview |
| `/admin/documents` | Verification documents (KYC review) |
| `/admin/users` | User management |
| `/admin/disputes` | Disputes management |
| `/admin/notifications` | Platform notifications |
| `/admin/audit-logs` | Audit log viewer |
| `/admin/support` | Support tickets |
| `/admin/management` | Admin account management |
| `/admin/vpn` | VPN session monitoring & RBAC matrix |
| `/admin/settings` | Account settings |

### Shared
| Path | Page |
|---|---|
| `/programs` | Browse programs (role-aware) |
| `/programs/:id` | Program detail (role-aware) |

---

## Key Features

- **Researcher scoring & leaderboard** — reputation points accumulated from accepted reports, severity multipliers, and program activity; ranked leaderboard visible to all authenticated users
- **5-method MFA** — TOTP (authenticator app), Email OTP, SMS, WhatsApp, and Face ID (webcam-based liveness match via `@vladmandic/face-api`)
- **NVIDIA NIM AI pipeline** — deepseek-r1 powers vulnerability severity analysis, CVSS scoring, duplicate detection, and executive summary generation; degrades gracefully when `NVIDIA_API_KEY` is absent
- **VPN testing environment** — 5-phase flow: (1) server setup & WireGuard key provisioning, (2) MFA confirmation, (3) device compliance check, (4) session activation, (5) anomaly monitoring & session logging
- **KYC identity verification** — OCR extraction (EasyOCR), face liveness match, admin review workflow
- **Double-entry ledger** — wallet balances are always `SUM(CREDIT) - SUM(DEBIT)` across ledger entries; never stored directly
- **Theme system** — dark / light / system modes, persisted via `themeStore` (Zustand + localStorage)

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

## Authentication & Security

- **JWT** access tokens (30 min) + refresh tokens (7 days)
- **MFA** via TOTP (authenticator app), Email OTP, SMS (Twilio), WhatsApp (Twilio), or Face ID (webcam liveness)
- **Password reset** via email link
- **KYC identity verification** for researchers (ID document OCR, face liveness match, admin review)
- **Document verification** (KYC) for organizations
- **Audit logging** on all sensitive operations
- **Abuse scoring** and rate limiting on API endpoints
- **CORS** restricted to frontend origin

---

## 📚 Documentation

**→ [docs/README.md](docs/README.md) — Start here! Master navigation hub for all 74 documentation files.**

```
docs/
├── 01_core_system/              # Architecture, DB, API, UML, permissions, events
├── 02_platform_modules/         # Researcher, Org, Triage, Admin, Programs, Reports, Payouts
├── 03_ai_and_automation/        # AI pipelines, NLP, duplicate detection, CVSS, failover
├── 04_security_and_vpn/         # Security, VPN, threat model, zero trust, access control
├── 05_realtime_and_events/      # WebSockets, live updates, queue sync, notifications
├── 06_engineering/              # Coding standards, components, testing, deployment, versioning
├── 07_business_and_operations/  # Business model, roadmap, KPIs, compliance, legal
├── 08_flows_and_states/         # State machines: reports, users, programs, VPN, payments, AI
├── 09_observability_and_recovery/ # Logging, monitoring, alerting, backups, health checks
├── 10_troubleshooting/          # Debugging guides, fixes, known issues
└── README.md                    # Navigation hub
```

### Quick Links

| Topic | File |
|---|---|
| System Architecture | [docs/01_core_system/ARCHITECTURE.md](docs/01_core_system/ARCHITECTURE.md) |
| Database ERD & Schema | [docs/01_core_system/DATABASE.md](docs/01_core_system/DATABASE.md) |
| API Reference | [docs/01_core_system/API.md](docs/01_core_system/API.md) |
| UML Diagrams | [docs/01_core_system/UML.md](docs/01_core_system/UML.md) |
| AI Pipeline | [docs/03_ai_and_automation/AI_PIPELINES.md](docs/03_ai_and_automation/AI_PIPELINES.md) |
| VPN Architecture | [docs/04_security_and_vpn/VPN.md](docs/04_security_and_vpn/VPN.md) |
| Report Lifecycle | [docs/08_flows_and_states/REPORT_STATES.md](docs/08_flows_and_states/REPORT_STATES.md) |
| Troubleshooting | [docs/10_troubleshooting/TROUBLESHOOTING.md](docs/10_troubleshooting/TROUBLESHOOTING.md) |

---

*Last updated: 2026-05-20*
