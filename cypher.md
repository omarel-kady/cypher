# Cypher - Combined Documentation

This is a combined file containing all project documentation files. Combined on 2026-05-23.

## Table of Contents

- [README.md](#file-1-readme-md)
- [cypher-frontend/README.md](#file-2-cypher-frontend-readme-md)
- [docs/README.md](#file-3-docs-readme-md)
- [scripts/env/Lib/site-packages/imageio_ffmpeg/binaries/README.md](#file-4-scripts-env-lib-site-packages-imageio-ffmpeg-binaries-readme-md)
- [scripts/env/Lib/site-packages/playwright/driver/README.md](#file-5-scripts-env-lib-site-packages-playwright-driver-readme-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/README.md](#file-6-scripts-env-lib-site-packages-playwright-driver-package-readme-md)
- [docs/01_core_system/API.md](#file-7-docs-01-core-system-api-md)
- [docs/01_core_system/ARCHITECTURE.md](#file-8-docs-01-core-system-architecture-md)
- [docs/01_core_system/DATABASE.md](#file-9-docs-01-core-system-database-md)
- [docs/01_core_system/DOCUMENTATION_MAP.md](#file-10-docs-01-core-system-documentation-map-md)
- [docs/01_core_system/EVENT_SYSTEM.md](#file-11-docs-01-core-system-event-system-md)
- [docs/01_core_system/GLOSSARY.md](#file-12-docs-01-core-system-glossary-md)
- [docs/01_core_system/PERMISSIONS_MATRIX.md](#file-13-docs-01-core-system-permissions-matrix-md)
- [docs/01_core_system/SYSTEM_FLOWS.md](#file-14-docs-01-core-system-system-flows-md)
- [docs/01_core_system/UML.md](#file-15-docs-01-core-system-uml-md)
- [docs/02_platform_modules/ADMIN.md](#file-16-docs-02-platform-modules-admin-md)
- [docs/02_platform_modules/COMMUNICATIONS.md](#file-17-docs-02-platform-modules-communications-md)
- [docs/02_platform_modules/DASHBOARD_ANALYTICS.md](#file-18-docs-02-platform-modules-dashboard-analytics-md)
- [docs/02_platform_modules/ORGANIZATION.md](#file-19-docs-02-platform-modules-organization-md)
- [docs/02_platform_modules/PAYOUTS.md](#file-20-docs-02-platform-modules-payouts-md)
- [docs/02_platform_modules/PROGRAMS.md](#file-21-docs-02-platform-modules-programs-md)
- [docs/02_platform_modules/REPORTS.md](#file-22-docs-02-platform-modules-reports-md)
- [docs/02_platform_modules/REPUTATION.md](#file-23-docs-02-platform-modules-reputation-md)
- [docs/02_platform_modules/RESEARCHER.md](#file-24-docs-02-platform-modules-researcher-md)
- [docs/02_platform_modules/TRIAGE.md](#file-25-docs-02-platform-modules-triage-md)
- [docs/03_ai_and_automation/AI_CONFIDENCE_SYSTEM.md](#file-26-docs-03-ai-and-automation-ai-confidence-system-md)
- [docs/03_ai_and_automation/AI_FAILOVER.md](#file-27-docs-03-ai-and-automation-ai-failover-md)
- [docs/03_ai_and_automation/AI_ML.md](#file-28-docs-03-ai-and-automation-ai-ml-md)
- [docs/03_ai_and_automation/AI_PIPELINES.md](#file-29-docs-03-ai-and-automation-ai-pipelines-md)
- [docs/03_ai_and_automation/CVSS_ENGINE.md](#file-30-docs-03-ai-and-automation-cvss-engine-md)
- [docs/03_ai_and_automation/DUPLICATE_DETECTION.md](#file-31-docs-03-ai-and-automation-duplicate-detection-md)
- [docs/03_ai_and_automation/NLP_ENGINE.md](#file-32-docs-03-ai-and-automation-nlp-engine-md)
- [docs/03_ai_and_automation/SEVERITY_PREDICTION.md](#file-33-docs-03-ai-and-automation-severity-prediction-md)
- [docs/04_security_and_vpn/ACCESS_CONTROL.md](#file-34-docs-04-security-and-vpn-access-control-md)
- [docs/04_security_and_vpn/AUDIT_LOGGING.md](#file-35-docs-04-security-and-vpn-audit-logging-md)
- [docs/04_security_and_vpn/INCIDENT_RESPONSE.md](#file-36-docs-04-security-and-vpn-incident-response-md)
- [docs/04_security_and_vpn/SECURITY.md](#file-37-docs-04-security-and-vpn-security-md)
- [docs/04_security_and_vpn/SESSION_MANAGEMENT.md](#file-38-docs-04-security-and-vpn-session-management-md)
- [docs/04_security_and_vpn/THREAT_MODEL.md](#file-39-docs-04-security-and-vpn-threat-model-md)
- [docs/04_security_and_vpn/VPN.md](#file-40-docs-04-security-and-vpn-vpn-md)
- [docs/04_security_and_vpn/ZERO_TRUST.md](#file-41-docs-04-security-and-vpn-zero-trust-md)
- [docs/05_realtime_and_events/ACTIVITY_FEED.md](#file-42-docs-05-realtime-and-events-activity-feed-md)
- [docs/05_realtime_and_events/LIVE_UPDATES.md](#file-43-docs-05-realtime-and-events-live-updates-md)
- [docs/05_realtime_and_events/NOTIFICATIONS.md](#file-44-docs-05-realtime-and-events-notifications-md)
- [docs/05_realtime_and_events/ONLINE_STATUS.md](#file-45-docs-05-realtime-and-events-online-status-md)
- [docs/05_realtime_and_events/QUEUE_SYNC.md](#file-46-docs-05-realtime-and-events-queue-sync-md)
- [docs/05_realtime_and_events/WEBSOCKETS.md](#file-47-docs-05-realtime-and-events-websockets-md)
- [docs/06_engineering/CLAUDE.md](#file-48-docs-06-engineering-claude-md)
- [docs/06_engineering/CODING_STANDARDS.md](#file-49-docs-06-engineering-coding-standards-md)
- [docs/06_engineering/COMPONENT_RULES.md](#file-50-docs-06-engineering-component-rules-md)
- [docs/06_engineering/CONTRIBUTING.md](#file-51-docs-06-engineering-contributing-md)
- [docs/06_engineering/CONVENTIONS.md](#file-52-docs-06-engineering-conventions-md)
- [docs/06_engineering/DEPLOYMENT.md](#file-53-docs-06-engineering-deployment-md)
- [docs/06_engineering/TESTING.md](#file-54-docs-06-engineering-testing-md)
- [docs/06_engineering/UI_UX_SYSTEM.md](#file-55-docs-06-engineering-ui-ux-system-md)
- [docs/06_engineering/VERSIONING.md](#file-56-docs-06-engineering-versioning-md)
- [docs/06_engineering/navigation.md](#file-57-docs-06-engineering-navigation-md)
- [docs/07_business_and_operations/BUSINESS_MODEL_CANVAS.md](#file-58-docs-07-business-and-operations-business-model-canvas-md)
- [docs/07_business_and_operations/COMPLIANCE.md](#file-59-docs-07-business-and-operations-compliance-md)
- [docs/07_business_and_operations/DECISIONS.md](#file-60-docs-07-business-and-operations-decisions-md)
- [docs/07_business_and_operations/KPIS.md](#file-61-docs-07-business-and-operations-kpis-md)
- [docs/07_business_and_operations/LEGAL.md](#file-62-docs-07-business-and-operations-legal-md)
- [docs/07_business_and_operations/ROADMAP.md](#file-63-docs-07-business-and-operations-roadmap-md)
- [docs/08_flows_and_states/AI_REVIEW_STATES.md](#file-64-docs-08-flows-and-states-ai-review-states-md)
- [docs/08_flows_and_states/PAYMENT_STATES.md](#file-65-docs-08-flows-and-states-payment-states-md)
- [docs/08_flows_and_states/PROGRAM_STATES.md](#file-66-docs-08-flows-and-states-program-states-md)
- [docs/08_flows_and_states/REPORT_STATES.md](#file-67-docs-08-flows-and-states-report-states-md)
- [docs/08_flows_and_states/USER_STATES.md](#file-68-docs-08-flows-and-states-user-states-md)
- [docs/08_flows_and_states/VPN_STATES.md](#file-69-docs-08-flows-and-states-vpn-states-md)
- [docs/09_observability_and_recovery/ALERTING.md](#file-70-docs-09-observability-and-recovery-alerting-md)
- [docs/09_observability_and_recovery/BACKUPS.md](#file-71-docs-09-observability-and-recovery-backups-md)
- [docs/09_observability_and_recovery/FAILOVER_AND_RECOVERY.md](#file-72-docs-09-observability-and-recovery-failover-and-recovery-md)
- [docs/09_observability_and_recovery/HEALTH_CHECKS.md](#file-73-docs-09-observability-and-recovery-health-checks-md)
- [docs/09_observability_and_recovery/MONITORING.md](#file-74-docs-09-observability-and-recovery-monitoring-md)
- [docs/09_observability_and_recovery/OBSERVABILITY.md](#file-75-docs-09-observability-and-recovery-observability-md)
- [docs/09_observability_and_recovery/PERFORMANCE.md](#file-76-docs-09-observability-and-recovery-performance-md)
- [docs/10_troubleshooting/AI_TROUBLESHOOTING.md](#file-77-docs-10-troubleshooting-ai-troubleshooting-md)
- [docs/10_troubleshooting/BLACK_SCREEN_FIX.md](#file-78-docs-10-troubleshooting-black-screen-fix-md)
- [docs/10_troubleshooting/CONTEXT.md](#file-79-docs-10-troubleshooting-context-md)
- [docs/10_troubleshooting/TROUBLESHOOTING.md](#file-80-docs-10-troubleshooting-troubleshooting-md)
- [docs/10_troubleshooting/VPN_TROUBLESHOOTING.md](#file-81-docs-10-troubleshooting-vpn-troubleshooting-md)
- [scripts/env/Lib/site-packages/idna-3.15.dist-info/licenses/LICENSE.md](#file-82-scripts-env-lib-site-packages-idna-3-15-dist-info-licenses-license-md)
- [scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/_core/src/npysort/x86-simd-sort/LICENSE.md](#file-83-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-core-src-npysort-x86-simd-sort-license-md)
- [scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/fft/pocketfft/LICENSE.md](#file-84-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-fft-pocketfft-license-md)
- [scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/LICENSE.md](#file-85-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-license-md)
- [scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/distributions/LICENSE.md](#file-86-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-distributions-license-md)
- [scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/mt19937/LICENSE.md](#file-87-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-mt19937-license-md)
- [scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/pcg64/LICENSE.md](#file-88-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-pcg64-license-md)
- [scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/philox/LICENSE.md](#file-89-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-philox-license-md)
- [scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/sfc64/LICENSE.md](#file-90-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-sfc64-license-md)
- [scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/splitmix64/LICENSE.md](#file-91-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-splitmix64-license-md)
- [scripts/env/Lib/site-packages/numpy/random/LICENSE.md](#file-92-scripts-env-lib-site-packages-numpy-random-license-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/SKILL.md](#file-93-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-skill-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/element-attributes.md](#file-94-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-element-attributes-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/playwright-tests.md](#file-95-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-playwright-tests-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/request-mocking.md](#file-96-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-request-mocking-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/running-code.md](#file-97-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-running-code-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/session-management.md](#file-98-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-session-management-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/spec-driven-testing.md](#file-99-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-spec-driven-testing-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/storage-state.md](#file-100-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-storage-state-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/test-generation.md](#file-101-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-test-generation-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/tracing.md](#file-102-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-tracing-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/video-recording.md](#file-103-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-video-recording-md)
- [scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/trace/SKILL.md](#file-104-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-trace-skill-md)
- [scripts/env/Lib/site-packages/scipy/fft/_pocketfft/LICENSE.md](#file-105-scripts-env-lib-site-packages-scipy-fft-pocketfft-license-md)


---

<a name="file-1-readme-md"></a>

## File: README.md

---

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
| **Auth** | JWT, bcrypt, TOTP (pyotp), Firebase (phone auth), Resend (email OTP), Face ID |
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
VPN_SERVER_ENDPOINT=35.202.69.61:51820
VPN_SERVER_PUBLIC_KEY=mU4GBUEcLiKwS2qTIhzcbd8GwHxXAkqBYdMLzTjXXgE=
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
- **4-method MFA** — TOTP (authenticator app), Email OTP, SMS, and Face ID (webcam-based liveness match via `@vladmandic/face-api`)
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
- **MFA** via TOTP (authenticator app), Email OTP, SMS (Firebase), or Face ID (webcam liveness)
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




---

<a name="file-2-cypher-frontend-readme-md"></a>

## File: cypher-frontend/README.md

---

# cypher-frontend

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `readme`, `cypher`, `frontend`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [Root README](../README.md), [API](../API.md), [ARCHITECTURE](../ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


React 19 + Vite single-page application for the Cypher Bug Bounty Platform.

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | React 19.2, Vite |
| **Routing** | React Router 6 |
| **Styling** | Tailwind CSS, Headless UI |
| **Icons** | Lucide React |
| **State (auth/UI)** | Zustand |
| **State (server)** | TanStack Query v5 |
| **Forms** | React Hook Form + Zod |
| **HTTP** | Axios (with JWT interceptor) |
| **Charts** | Recharts |
| **Notifications** | react-toastify |
| **3D / Animation** | Three.js, @react-three/fiber, @react-three/drei, Framer Motion, GSAP |
| **Face detection** | @vladmandic/face-api |
| **Phone auth** | Firebase |
| **Date utilities** | date-fns |

## Project Structure

```
src/
├── App.jsx                  # Client-side router, all route definitions
├── api/
│   ├── axios.js             # Axios instance with JWT attach + 401 refresh
│   └── index.js             # Per-domain API functions (auth, programs, reports…)
├── components/
│   ├── kyc/                 # KYC wizard components (CameraCapture, FaceDetectionOverlay, KYCWizard, steps)
│   ├── three/               # 3D globe (CyberGlobeCanvas, CyberEarth, DataParticles, SceneCamera)
│   ├── landing/             # Landing page sections (Hero, Stats, HowItWorks, Features, Testimonials)
│   ├── PremiumUI/           # Shared premium components (PremiumCard, PremiumStatBox, PremiumShimmer, PremiumDropdown)
│   └── ...                  # Shared UI components (NavBar, ProtectedRoute, StatusBadge, SeverityBadge, etc.)
├── layouts/                 # Role-specific dashboard shell layouts
├── pages/
│   ├── auth/                # Login, Register, MFA, ForgotPassword, ResetPassword, VerifyEmail
│   ├── public/              # Home, About, FAQ, Privacy, Terms, Explore
│   ├── researcher/          # Dashboard, Programs, Applications, Reports, Wallet, VPN, Reviews, Leaderboard
│   ├── org/                 # Dashboard, Programs, Applications, Reports, Payments, Team, Profile
│   ├── triage/              # Dashboard, Queue, Report review, Team Load, Performance, AI Logs
│   ├── admin/               # Dashboard, Command Center, Users, Documents, Disputes, VPN, Management
│   └── shared/              # Settings, Leaderboard, Reviews & Disputes, Notifications
├── store/
│   ├── authStore.js         # Zustand: current user, tokens, login/logout
│   ├── uiStore.js           # Zustand: sidebar state, modals
│   └── themeStore.js        # Zustand: dark/light/system theme (persisted to localStorage)
└── utils/
    ├── imageCompression.js  # Client-side image resize before KYC upload
    └── motionVariants.js    # Shared Framer Motion animation presets
```

## State Management

### authStore (`store/authStore.js`)
```js
// state
{ user: null | { user_type, ...fields }, token: null | string }
// actions
setAuth(user, token)   // login
clearAuth()            // logout
isAuthenticated()      // → boolean
userType()             // → user?.user_type | null
```

### uiStore (`store/uiStore.js`)
```js
// state
{ sidebarOpen: true, mobileSidebarOpen: false, activeModal: null, globalLoading: false }
// actions
toggleSidebar(), toggleMobileSidebar(), closeMobileSidebar()
openModal(name), closeModal()
setGlobalLoading(bool)
```

### themeStore (`store/themeStore.js`)
Persists to `localStorage` under the key `cypher-theme`.
```js
// state
{ theme: 'dark' | 'light' | 'system' }   // default: 'dark'
// actions
setTheme(theme)        // update stored theme
resolvedTheme()        // → 'dark' | 'light'  (resolves 'system' via matchMedia)
```
`App.jsx` applies the resolved theme as a `.light` class on `<html>` and listens for system preference changes when `theme === 'system'`.

## Route Summary

| Prefix | Roles | Key Pages |
|---|---|---|
| `/` `/about` `/faq` | Public | Landing, info |
| `/explore` `/explore/researcher` `/explore/organization` | Public | Program discovery, role info |
| `/privacy` `/terms` | Public | Privacy Policy, Terms of Service |
| `/login` `/register` `/mfa` `/verify-email` | Auth | Authentication flows |
| `/forgot-password` `/reset-password` | Auth | Password recovery |
| `/researcher/dashboard` | RESEARCHER | Dashboard |
| `/researcher/applications` | RESEARCHER | My applications |
| `/researcher/applications/:id/nda` | RESEARCHER | Dedicated NDA review and signing page |
| `/researcher/reports` `/researcher/reports/new` `/researcher/reports/:id` | RESEARCHER | Report list, submit, detail |
| `/researcher/wallet` | RESEARCHER | Wallet & withdrawals |
| `/researcher/vpn` | RESEARCHER | VPN testing environment (5-phase flow) |
| `/researcher/reviews` | RESEARCHER | Reviews & disputes |
| `/researcher/leaderboard` | RESEARCHER | Researcher leaderboard & scoring |
| `/researcher/notifications` | RESEARCHER | In-app notifications |
| `/researcher/settings` | RESEARCHER | Profile & KYC |
| `/org/dashboard` | ORG_MEMBER | Dashboard |
| `/org/programs` `/org/programs/create` `/org/programs/:id/edit` | ORG_MEMBER | Program management |
| `/org/applications` `/org/reports` | ORG_MEMBER | Researcher review |
| `/org/wallet` `/org/payments` `/org/payments/escrow/:invoiceId` | ORG_MEMBER | Financial |
| `/org/team` `/org/profile` `/org/documents` | ORG_MEMBER | Org management |
| `/org/reviews` `/org/notifications` `/org/settings` | ORG_MEMBER | Shared pages |
| `/programs` `/programs/:id` | RESEARCHER, ORG_MEMBER, ADMIN | Role-aware program discovery |
| `/triage/dashboard` | STAFF, ADMIN | Triage overview |
| `/triage/queue` `/triage/reports/:id` | STAFF, ADMIN | Triage queue & decisions |
| `/triage/team` | STAFF, ADMIN | Team load |
| `/triage/performance` | STAFF, ADMIN | My performance metrics |
| `/triage/ai-logs` | STAFF, ADMIN | AI triage decision logs |
| `/triage/notifications` `/triage/settings` | STAFF, ADMIN | Shared pages |
| `/admin/dashboard` | ADMIN | Admin overview |
| `/admin/command-center` | ADMIN | Platform command center |
| `/admin/users` `/admin/organizations` | ADMIN | User & org management |
| `/admin/documents` `/admin/disputes` | ADMIN | KYC review, dispute resolution |
| `/admin/reports` `/admin/finance` | ADMIN | Reports & financials |
| `/admin/audit-logs` `/admin/support` | ADMIN | Audit & support |
| `/admin/management` | ADMIN | Admin user management |
| `/admin/vpn` | ADMIN | VPN session monitoring |
| `/admin/notifications` `/admin/my-notifications` `/admin/settings` | ADMIN | Shared pages |
| `/shared/leaderboard` | Authenticated | Cross-role leaderboard |

## Auth Flow

1. Login → `POST /auth/login` → receives `access_token` + `refresh_token` (or a session token if MFA is enabled).
2. If MFA method is `SMS`: `POST /auth/send-mfa-code` returns `{"message": "firebase", "phone_number": "..."}` — client completes phone verification via Firebase SDK and obtains a Firebase ID token.
3. `POST /auth/login/2fa` — submits `{otp_code}` for TOTP/Email, `{firebase_token}` for phone-based MFA, or a face descriptor payload for Face ID MFA.
4. Tokens stored in Zustand (`authStore`) and `localStorage`.
5. `axios.js` attaches `Authorization: Bearer <token>` on every request.
6. On 401, the interceptor calls `POST /auth/refresh` and retries the original request.
7. On refresh failure, user is logged out and redirected to `/login`.

### Supported MFA Methods
1. **TOTP** — authenticator app (Google Authenticator, Authy, etc.)
2. **Email OTP** — one-time code sent to registered email
3. **SMS** — Firebase phone auth challenge
4. **Face ID** — in-browser biometric match via `@vladmandic/face-api` (no server-side model)

## Phone Verification

Phone number verification is required before enabling SMS MFA. The flow uses Firebase:
1. `POST /auth/phone-verify/send` — returns `{"method": "firebase", "phone_number": "..."}`.
2. Client completes the Firebase phone auth challenge and receives a Firebase ID token.
3. `POST /auth/phone-verify/check` with `{firebase_token}` — marks `phone_verified = true` on the server.

## KYC Wizard

Researchers submit identity verification via a multi-step wizard at `/settings` (or `/researcher/settings`):
1. **ID Front** — upload or capture via `CameraCapture` component
2. **ID Back** — upload or capture via `CameraCapture` component
3. **Live Selfie** — in-browser camera capture with `FaceDetectionOverlay` for liveness guidance
4. Images are compressed client-side (`imageCompression.js`) and sent as base64 to `POST /kyc/verify`.
5. Processing is async (Celery); status is polled via `GET /kyc/me/status`.

## VPN Testing Environment

The researcher VPN page (`/researcher/vpn`) implements a 5-phase interactive flow:
1. **Setup** — display generated credentials (IP, TOTP seed, config file download)
2. **MFA** — confirm TOTP code before activating the session
3. **Compliance** — device compliance checklist (OS, firewall, client version)
4. **Session** — active session dashboard with real-time metrics
5. **Monitoring** — session history, anomaly flags, connection log

Backend supports hybrid VPN access: org-managed credential upload (`/vpn/credentials`) and cypher-managed provisioning (`/vpn/provision`) with optional wg-easy peer config integration.

## Development

```bash
npm install
npm run dev       # Vite dev server at http://localhost:5173
npm run build     # Production build
npm run lint      # ESLint
```

The backend API is expected at `http://localhost:8000`. Update `VITE_API_URL` in `.env.local` to override.

## Deployment

A `vercel.json` is included that rewrites all routes to `index.html` for client-side routing support on Vercel:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

Set `VITE_API_URL` in Vercel project environment variables to point at the backend.

---

*Last updated: 2026-05-18*




---

<a name="file-3-docs-readme-md"></a>

## File: docs/README.md

---

# Cypher Documentation Hub

> **What is Cypher?** A full-stack bug bounty & vulnerability disclosure platform connecting organizations with security researchers. AI-assisted triage, VPN-secured testing, double-entry financial ledger, and 4-role RBAC access control.

---

## 📁 Documentation Structure

```
docs/
│
├── 01_core_system/           # Architecture, database, API, permissions, events
├── 02_platform_modules/      # Researcher, Org, Triage, Admin, Programs, Reports, Payouts
├── 03_ai_and_automation/     # AI pipelines, NLP, duplicate detection, CVSS, failover
├── 04_security_and_vpn/      # Security, VPN, threat model, zero trust, access control
├── 05_realtime_and_events/   # WebSockets, live updates, queue sync, notifications
├── 06_engineering/           # Coding standards, components, testing, deployment, versioning
├── 07_business_and_operations/ # Business model, roadmap, KPIs, compliance, legal
├── 08_flows_and_states/      # State machines for reports, users, programs, VPN, payments, AI
├── 09_observability_and_recovery/ # Logging, monitoring, alerting, backups, health checks
├── 10_troubleshooting/       # Debugging guides, fixes, known issues
└── README.md                 # This file — navigation hub
```

---

## 🚀 Quick Start

| I want to... | Start here |
|---|---|
| Understand the system architecture | [01_core_system/ARCHITECTURE.md](01_core_system/ARCHITECTURE.md) |
| See database tables and relationships | [01_core_system/DATABASE.md](01_core_system/DATABASE.md) |
| Browse API endpoints | [01_core_system/API.md](01_core_system/API.md) |
| View UML diagrams (ERD, sequence, activity) | [01_core_system/UML.md](01_core_system/UML.md) |
| Understand a specific user role | [02_platform_modules/](#-02_platform_modules) |
| Learn how AI triage works | [03_ai_and_automation/AI_PIPELINES.md](03_ai_and_automation/AI_PIPELINES.md) |
| Understand VPN security | [04_security_and_vpn/VPN.md](04_security_and_vpn/VPN.md) |
| Track a report through its lifecycle | [08_flows_and_states/REPORT_STATES.md](08_flows_and_states/REPORT_STATES.md) |
| Fix a bug or issue | [10_troubleshooting/TROUBLESHOOTING.md](10_troubleshooting/TROUBLESHOOTING.md) |

---

## 📂 Folder Details

### 📐 01_core_system
Core architecture and system truth.

| File | Description |
|---|---|
| [ARCHITECTURE.md](01_core_system/ARCHITECTURE.md) | System layers, frontend/backend structure, service communication |
| [DATABASE.md](01_core_system/DATABASE.md) | ERD, entities, relationships, indexes, audit tables |
| [API.md](01_core_system/API.md) | Endpoint structure, authentication, rate limits, error standards |
| [UML.md](01_core_system/UML.md) | All UML diagrams (ERD, component, use case, activity, sequence, communication) |
| [SYSTEM_FLOWS.md](01_core_system/SYSTEM_FLOWS.md) | Researcher, org, report, VPN, payout, triage lifecycles |
| [PERMISSIONS_MATRIX.md](01_core_system/PERMISSIONS_MATRIX.md) | Roles, permissions, access boundaries, admin hierarchy |
| [EVENT_SYSTEM.md](01_core_system/EVENT_SYSTEM.md) | WebSocket events, Redis Pub/Sub channels, notification triggers |
| [DOCUMENTATION_MAP.md](01_core_system/DOCUMENTATION_MAP.md) | Full docs navigation index and dependency mapping |
| [GLOSSARY.md](01_core_system/GLOSSARY.md) | Domain terms and definitions |

---

### 🧩 02_platform_modules
Main business modules — one file per feature area.

| File | Description |
|---|---|
| [RESEARCHER.md](02_platform_modules/RESEARCHER.md) | Onboarding, KYC verification, reputation, VPN access, submissions |
| [ORGANIZATION.md](02_platform_modules/ORGANIZATION.md) | Onboarding, KYB verification, scope setup, bounty management |
| [TRIAGE.md](02_platform_modules/TRIAGE.md) | Report validation, duplicate handling, AI-assisted review, queue management |
| [ADMIN.md](02_platform_modules/ADMIN.md) | Admin powers, emergency controls, moderation, system monitoring |
| [DASHBOARD_ANALYTICS.md](02_platform_modules/DASHBOARD_ANALYTICS.md) | Unified dashboards, KPIs, data analysis, data science, and admin command center |
| [REPUTATION.md](02_platform_modules/REPUTATION.md) | Scoring formulas, trust levels, penalties, reputation decay |
| [PROGRAMS.md](02_platform_modules/PROGRAMS.md) | Program lifecycle, public/private, VPN programs, scope, rewards |
| [REPORTS.md](02_platform_modules/REPORTS.md) | Report structure, evidence handling, PoC requirements, CVSS rules |
| [PAYOUTS.md](02_platform_modules/PAYOUTS.md) | Payout lifecycle, escrow, payment approval, dispute handling |
| [COMMUNICATIONS.md](02_platform_modules/COMMUNICATIONS.md) | Chat, secure messaging, internal comments, notification system |

---

### 🤖 03_ai_and_automation
The AI brain of Cypher.

| File | Description |
|---|---|
| [AI_ML.md](03_ai_and_automation/AI_ML.md) | NVIDIA NIM integration, local ML models, biometric verification |
| [AI_PIPELINES.md](03_ai_and_automation/AI_PIPELINES.md) | End-to-end report analysis flow (NLP → Duplicate → Severity → CVSS → Queue) |
| [NLP_ENGINE.md](03_ai_and_automation/NLP_ENGINE.md) | SentenceTransformer model, embeddings, keyword extraction |
| [DUPLICATE_DETECTION.md](03_ai_and_automation/DUPLICATE_DETECTION.md) | TF-IDF cosine similarity engine |
| [SEVERITY_PREDICTION.md](03_ai_and_automation/SEVERITY_PREDICTION.md) | Local MLP classifier (3-layer, CPU-only) |
| [CVSS_ENGINE.md](03_ai_and_automation/CVSS_ENGINE.md) | Consensus scoring — NIM + NLP + keyword weighted average |
| [AI_CONFIDENCE_SYSTEM.md](03_ai_and_automation/AI_CONFIDENCE_SYSTEM.md) | Confidence thresholds, staff override tracking, calibration |
| [AI_FAILOVER.md](03_ai_and_automation/AI_FAILOVER.md) | Degradation levels (0–3), manual fallback, Redis toggles |

---

### 🔒 04_security_and_vpn
Security infrastructure.

| File | Description |
|---|---|
| [SECURITY.md](04_security_and_vpn/SECURITY.md) | JWT, MFA, RBAC, audit logging, encryption |
| [VPN.md](04_security_and_vpn/VPN.md) | WireGuard architecture, 5-phase gate, split-tunnel, billing |
| [THREAT_MODEL.md](04_security_and_vpn/THREAT_MODEL.md) | STRIDE analysis, risk matrix, critical asset register |
| [INCIDENT_RESPONSE.md](04_security_and_vpn/INCIDENT_RESPONSE.md) | Playbooks for breach, rogue researcher, key rotation |
| [AUDIT_LOGGING.md](04_security_and_vpn/AUDIT_LOGGING.md) | Database audit table schema, immutability rules |
| [ZERO_TRUST.md](04_security_and_vpn/ZERO_TRUST.md) | Device posture checks, network isolation, access tiers |
| [ACCESS_CONTROL.md](04_security_and_vpn/ACCESS_CONTROL.md) | RBAC rules, route guards, resource-level access |
| [SESSION_MANAGEMENT.md](04_security_and_vpn/SESSION_MANAGEMENT.md) | Token lifecycle, concurrent limits, anomaly detection |

---

### ⚡ 05_realtime_and_events
Real-time platform logic.

| File | Description |
|---|---|
| [WEBSOCKETS.md](05_realtime_and_events/WEBSOCKETS.md) | Connection architecture, auth handshake, channel subscriptions |
| [LIVE_UPDATES.md](05_realtime_and_events/LIVE_UPDATES.md) | Event-to-UI mapping, Zustand stores, TanStack cache invalidation |
| [QUEUE_SYNC.md](05_realtime_and_events/QUEUE_SYNC.md) | Triage queue sync, auto-assignment algorithm |
| [ONLINE_STATUS.md](05_realtime_and_events/ONLINE_STATUS.md) | Redis presence keys, heartbeat protocol |
| [NOTIFICATIONS.md](05_realtime_and_events/NOTIFICATIONS.md) | Multi-channel alerts (email, SMS, in-app) |
| [ACTIVITY_FEED.md](05_realtime_and_events/ACTIVITY_FEED.md) | Event log, activity types, retention policies |

---

### 🛠️ 06_engineering
Developer rules and standards.

| File | Description |
|---|---|
| [CONVENTIONS.md](06_engineering/CONVENTIONS.md) | Naming, error handling, commit format |
| [CONTRIBUTING.md](06_engineering/CONTRIBUTING.md) | Development workflow, PR process |
| [TESTING.md](06_engineering/TESTING.md) | Test setup, unit/integration tests |
| [DEPLOYMENT.md](06_engineering/DEPLOYMENT.md) | Local setup, env vars, migrations, production checklist |
| [UI_UX_SYSTEM.md](06_engineering/UI_UX_SYSTEM.md) | Theme architecture, color palette, typography, accessibility |
| [CODING_STANDARDS.md](06_engineering/CODING_STANDARDS.md) | Backend (FastAPI) and frontend (React) coding conventions |
| [COMPONENT_RULES.md](06_engineering/COMPONENT_RULES.md) | React component patterns, categories, testing requirements |
| [VERSIONING.md](06_engineering/VERSIONING.md) | API versioning, Alembic migrations, changelog format |

---

### 📊 07_business_and_operations
Business side.

| File | Description |
|---|---|
| [BUSINESS_MODEL_CANVAS.md](07_business_and_operations/BUSINESS_MODEL_CANVAS.md) | Business model canvas |
| [ROADMAP.md](07_business_and_operations/ROADMAP.md) | Milestone tracking and planned work |
| [DECISIONS.md](07_business_and_operations/DECISIONS.md) | Architecture Decision Records (ADRs) |
| [KPIS.md](07_business_and_operations/KPIS.md) | Platform health, researcher, org, AI, and financial KPIs |
| [COMPLIANCE.md](07_business_and_operations/COMPLIANCE.md) | GDPR, KYC/KYB, data retention, encryption standards |
| [LEGAL.md](07_business_and_operations/LEGAL.md) | NDA contracts, terms of service, safe harbor |

---

### 🔄 08_flows_and_states
**VERY IMPORTANT** — State machines for every major entity.

| File | Description |
|---|---|
| [REPORT_STATES.md](08_flows_and_states/REPORT_STATES.md) | Draft → Submitted → AI Review → Triage → Accepted → Paid |
| [USER_STATES.md](08_flows_and_states/USER_STATES.md) | Researcher + Org account lifecycle + application handshake |
| [PROGRAM_STATES.md](08_flows_and_states/PROGRAM_STATES.md) | Draft → Published → Closed → Archived |
| [VPN_STATES.md](08_flows_and_states/VPN_STATES.md) | 5-phase gate: Provisioning → MFA → Compliance → Active → Revoked |
| [PAYMENT_STATES.md](08_flows_and_states/PAYMENT_STATES.md) | Escrow → Payout → Withdrawal lifecycle |
| [AI_REVIEW_STATES.md](08_flows_and_states/AI_REVIEW_STATES.md) | NLP → Duplicate → NIM → Consensus → Triage Ready |

---

### 🔍 09_observability_and_recovery
Enterprise-grade operations.

| File | Description |
|---|---|
| [OBSERVABILITY.md](09_observability_and_recovery/OBSERVABILITY.md) | Structured logging, request tracing, Redis traces |
| [MONITORING.md](09_observability_and_recovery/MONITORING.md) | System metrics: API, DB, Redis, Celery, VPN |
| [ALERTING.md](09_observability_and_recovery/ALERTING.md) | Alert severity, routing rules, escalation policy |
| [FAILOVER_AND_RECOVERY.md](09_observability_and_recovery/FAILOVER_AND_RECOVERY.md) | Component failure matrix, recovery procedures |
| [BACKUPS.md](09_observability_and_recovery/BACKUPS.md) | pg_dump automation, restore procedures, verification |
| [HEALTH_CHECKS.md](09_observability_and_recovery/HEALTH_CHECKS.md) | `/health` endpoint, startup checks, status levels |
| [PERFORMANCE.md](09_observability_and_recovery/PERFORMANCE.md) | Resource requirements, optimization, scaling strategy |

---

### 🔧 10_troubleshooting
Temporary operational docs.

| File | Description |
|---|---|
| [TROUBLESHOOTING.md](10_troubleshooting/TROUBLESHOOTING.md) | Common issues: admin login, Alembic, ENUM, Redis, CORS |
| [AI_TROUBLESHOOTING.md](10_troubleshooting/AI_TROUBLESHOOTING.md) | AI pipeline debugging guide |
| [BLACK_SCREEN_FIX.md](10_troubleshooting/BLACK_SCREEN_FIX.md) | Frontend blank screen resolution |
| [VPN_TROUBLESHOOTING.md](10_troubleshooting/VPN_TROUBLESHOOTING.md) | VPN connection debugging log |
| [CONTEXT.md](10_troubleshooting/CONTEXT.md) | Project context and known constraints |

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | FastAPI, SQLAlchemy 2.0, Pydantic 2, Alembic |
| **Database** | PostgreSQL |
| **Task Queue** | Celery + Redis |
| **Auth** | JWT, bcrypt, TOTP, Firebase, Resend, Face ID |
| **AI** | NVIDIA NIM (deepseek-r1), SentenceTransformers, scikit-learn, YuNet/SFace |
| **Frontend** | React 19, Vite, React Router 6, Tailwind CSS |
| **State** | Zustand + TanStack Query |
| **3D / Animation** | Three.js, Framer Motion, GSAP |

---

## 👥 User Roles

| Role | Docs |
|---|---|
| **Researcher** | [RESEARCHER.md](02_platform_modules/RESEARCHER.md) |
| **Organization** | [ORGANIZATION.md](02_platform_modules/ORGANIZATION.md) |
| **Triage Staff** | [TRIAGE.md](02_platform_modules/TRIAGE.md) |
| **Admin** | [ADMIN.md](02_platform_modules/ADMIN.md) |

---

*Last updated: 2026-05-20*




---

<a name="file-4-scripts-env-lib-site-packages-imageio-ffmpeg-binaries-readme-md"></a>

## File: scripts/env/Lib/site-packages/imageio_ffmpeg/binaries/README.md

---

Exes are dropped here by the release script.




---

<a name="file-5-scripts-env-lib-site-packages-playwright-driver-readme-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/README.md

---

win_amd64.whl driver package



---

<a name="file-6-scripts-env-lib-site-packages-playwright-driver-package-readme-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/README.md

---

# playwright-core

This package contains the no-browser flavor of [Playwright](http://github.com/microsoft/playwright).




---

<a name="file-7-docs-01-core-system-api-md"></a>

## File: docs/01_core_system/API.md

---

# API.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** API Reference
- **Tags:** `documentation`, `api`, `backend`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-20


> Human-readable API reference. The authoritative interactive docs are at `http://localhost:8000/docs` (Swagger UI) and `http://localhost:8000/redoc`.

All endpoints are prefixed with `http://localhost:8000` in development. Protected routes require `Authorization: Bearer <access_token>` in the request header.

---

## Authentication — `/auth`"""""

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | — | Register a new user (researcher, org_member, staff, admin) |
| `POST` | `/auth/login` | — | Login — returns `access_token` + `refresh_token`; triggers MFA if enabled |
| `POST` | `/auth/login/2fa` | — | Submit MFA credential to complete login and receive tokens. For `TOTP`/`EMAIL` methods: body `{otp_code}`. For `SMS` methods: body `{firebase_token}`. For `FACE_ID`: body `{face_image}` (base64 JPEG) |
| `POST` | `/auth/refresh` | — | Exchange a refresh token for a new access token |
| `POST` | `/auth/verify-email` | — | Confirm email with token sent on registration |
| `POST` | `/auth/resend-verification` | — | Re-send email verification link |
| `POST` | `/auth/forgot-password` | — | Send password reset link to email |
| `POST` | `/auth/reset-password` | — | Set a new password using a reset token |
| `POST` | `/auth/change-password` | Required | Change password while authenticated |
| `POST` | `/auth/logout` | Required | Invalidate refresh token |
| `POST` | `/auth/enable-mfa` | Required | Generate TOTP secret — returns QR code URI |
| `POST` | `/auth/confirm-mfa` | Required | Confirm TOTP setup with first OTP code |
| `POST` | `/auth/enable-mfa/email` | Required | Switch MFA method to email OTP |
| `POST` | `/auth/enable-mfa/sms` | Required | Switch MFA method to SMS OTP (requires verified phone number) |
| `POST` | `/auth/enable-mfa/face` | Required | Enable Face ID 2FA — requires an approved KYC selfie on file |
| `POST` | `/auth/disable-mfa` | Required | Disable MFA |
| `POST` | `/auth/send-mfa-code` | — | Send OTP via email before confirming login. For SMS returns `{"message": "firebase", "phone_number": "..."}` — client should complete verification via Firebase SDK |
| `GET` | `/auth/face-mfa/selfie` | — | Return the KYC selfie as base64 for in-browser face comparison. Protected by MFA session token (`?session_token=`) |
| `POST` | `/auth/phone-verify/send` | Required | Initiate phone number verification. Returns `{"method": "firebase", "phone_number": "..."}` — client completes via Firebase SDK |
| `POST` | `/auth/phone-verify/check` | Required | Verify phone number using Firebase ID token `{firebase_token}`. Sets `user.phone_verified = true` |

---

## Users — `/users`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/users/me` | Required | Get current user profile (includes `user_id`, `phone_verified`, `abuse_score`, and `researcher.researcher_id` for researchers) |
| `PATCH` | `/users/me` | Required | Update profile fields |
| `GET` | `/users/me/skills-interests` | Required | Get researcher skills and interests |
| `PATCH` | `/users/me/skills-interests` | Required | Update skills, technology areas, and vulnerability preferences |
| `GET` | `/users/me/score` | Required (RESEARCHER) | Get current researcher's full scoring breakdown (reputation, accuracy, streak) |
| `POST` | `/users/me/documents` | Required | Upload verification document (type via query param `document_type`) |
| `GET` | `/users/me/documents` | Required | List own uploaded documents |
| `POST` | `/users/me/profile-picture` | Required | Upload profile picture |
| `POST` | `/users/me/certifications/upload` | Required (RESEARCHER) | Upload a certification file — returns `{ file_url }` |
| `GET` | `/users/leaderboard` | — | Public leaderboard of top researchers by reputation score |
| `GET` | `/users/researchers/top` | Required (ORG_MEMBER, ADMIN) | Anonymized leaderboard of researchers sorted by reputation (paginated) |
| `GET` | `/users/{user_id}/profile` | Required (ORG_MEMBER, ADMIN) | Get public profile of a specific user |

---

## Organizations — `/organizations`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/organizations` | Required (ORG_MEMBER) | Create a new organization |
| `GET` | `/organizations/my` | Required (ORG_MEMBER) | Get caller's organization, including `organization_id` |
| `GET` | `/organizations/stats` | Required (ORG_MEMBER) | Get org statistics (programs, reports, payouts, researchers) |
| `GET` | `/organizations/{org_id}` | Required | Get organization details |
| `PATCH` | `/organizations/{org_id}` | Required (ORG_MEMBER) | Update organization details |
| `PATCH` | `/organizations/{org_id}/onboarding` | Required (ORG_MEMBER) | Complete organization onboarding (legal info, billing, tax ID) |
| `POST` | `/organizations/{org_id}/verify-documents` | Required (ORG_MEMBER) | Upload org KYC/verification documents |
| `POST` | `/organizations/{org_id}/invite/email` | Required (ORG_MEMBER) | Invite team member by email (magic link) |
| `POST` | `/organizations/{org_id}/invite/code` | Required (ORG_MEMBER) | Generate a shareable hex invite code |
| `GET` | `/organizations/{org_id}/invitations` | Required (ORG_MEMBER) | List pending invitations |
| `DELETE` | `/organizations/{org_id}/invitations/{invitation_id}` | Required (ORG_MEMBER) | Revoke an invitation |
| `POST` | `/organizations/join` | Required | Join an org via invitation code `{ invitation_code }` |
| `GET` | `/organizations/{org_id}/members` | Required | List organization members |
| `DELETE` | `/organizations/{org_id}/members/{user_id}` | Required (ORG_MEMBER) | Remove a team member |
| `GET` | `/organizations/admin/pending-verification` | Required (ADMIN) | List orgs awaiting document verification |
| `POST` | `/organizations/admin/{org_id}/verify` | Required (ADMIN) | Approve or reject org verification |

---

## Programs — `/programs`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/programs` | — | List programs (PUBLISHED + PUBLIC for public/researchers; org's own programs for ORG_MEMBER; all for ADMIN) |
| `POST` | `/programs` | Required (ORG_MEMBER) | Create a new program (starts as DRAFT) |
| `GET` | `/programs/{program_id}` | — | Get program details including settings and reward config |
| `PATCH` | `/programs/{program_id}` | Required (ORG_MEMBER) | Update program details |
| `PATCH` | `/programs/{program_id}/status` | Required (ORG_MEMBER) | Transition program status (DRAFT→PUBLISHED→CLOSED→ARCHIVED); revokes VPN on CLOSED/ARCHIVED |
| `DELETE` | `/programs/{program_id}` | Required (ORG_MEMBER) | Archive or hard-delete a program |
| `POST` | `/programs/{program_id}/scope` | Required (ORG_MEMBER) | Add a scope entry |
| `GET` | `/programs/{program_id}/scope` | Required | Get program scope (active researchers, org members, and admins only) |
| `POST` | `/programs/{program_id}/invitations` | Required (ORG_MEMBER) | Send a direct program invitation to a researcher by email (PRIVATE programs only) |
| `GET` | `/programs/{program_id}/invitations` | Required (ORG_MEMBER) | List program invitations |

---

## Applications — `/applications`, `/programs/{id}/apply`, `/researcher/applications`, `/org/applications`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/programs/{program_id}/apply` | Required (RESEARCHER) | Apply to a program with an optional cover letter |
| `GET` | `/researcher/applications` | Required (RESEARCHER) | List own applications |
| `GET` | `/org/applications` | Required (ORG_MEMBER) | List all applications across every program owned by the calling org |
| `GET` | `/programs/{program_id}/applications` | Required (ORG_MEMBER) | List anonymized applications for a specific program |
| `POST` | `/programs/{program_id}/direct-invite` | Required (ORG_MEMBER) | Directly invite a researcher by ID to a PRIVATE program (creates application at SELECTED status) |
| `POST` | `/applications/{application_id}/select` | Required (ORG_MEMBER) | Select a researcher (3-way handshake step 1) |
| `POST` | `/applications/{application_id}/cancel-selection` | Required (ORG_MEMBER) | Rescind selection before researcher accepts; resets application to PENDING |
| `POST` | `/applications/{application_id}/accept` | Required (RESEARCHER) | Accept selection (step 2); returns NDA and program terms for review |
| `POST` | `/applications/{application_id}/reject` | Required (ORG_MEMBER, RESEARCHER) | Reject (org) or withdraw (researcher) an application |
| `POST` | `/applications/{application_id}/sign-nda` | Required (RESEARCHER) | Sign NDA — `{ agreed: true }` reveals identity and creates escrow invoice |
| `POST` | `/applications/{application_id}/cancel-escrow` | Required (ORG_MEMBER) | Cancel the escrow hold before paying; withdraws application |
| `GET` | `/applications/{application_id}/nda-details` | Required (RESEARCHER) | Get NDA document details for an ACCEPTED application |

---

## Reports — `/reports`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/reports` | Required (RESEARCHER) | Create a vulnerability report (may include multiple bugs; set `is_draft: true` to save as draft) |
| `GET` | `/reports` | Required | List reports (filtered by role: researcher sees own; org sees program reports; staff/admin see all) |
| `GET` | `/reports/{report_id}` | Required | Get full report with bugs, attachments, triage info, and researcher profile |
| `PATCH` | `/reports/{report_id}` | Required (RESEARCHER) | Edit report while in DRAFT or NEEDS_INFO status |
| `DELETE` | `/reports/{report_id}` | Required (RESEARCHER) | Delete a DRAFT report |
| `PATCH` | `/reports/{report_id}/org-review` | Required (ORG_MEMBER) | Org review decision on an accepted report (ACCEPT releases held payout; REJECT reopens the report for researcher edits and full re-triage) |
| `POST` | `/reports/{report_id}/request-edit` | Required (RESEARCHER) | Request admin permission to edit a locked report |
| `GET` | `/reports/{report_id}/comments` | Required | List comments (staff-only internal comments filtered by role) |
| `POST` | `/reports/{report_id}/attachments` | Required (RESEARCHER) | Upload a file attachment |
| `GET` | `/reports/{report_id}/attachments/{attachment_id}` | Required | Get attachment metadata and download URL |
| `GET` | `/reports/{report_id}/messages` | Required (RESEARCHER) | Get triage message thread for the researcher's own report |
| `POST` | `/reports/{report_id}/messages` | Required (RESEARCHER) | Send a reply in the triage message thread |

---

## Triage — `/triage`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/triage/queue` | Required (STAFF, ADMIN) | List reports pending triage with bug review progress and AI flags |
| `POST` | `/triage/{report_id}/bugs/{bug_id}/review` | Required (STAFF, ADMIN) | Review a single bug (ACCEPTED/REJECTED/DUPLICATE/NEEDS_INFO); accepted bugs now require `final_severity` and an exact `final_bounty_amount` within the program tier range |
| `POST` | `/triage/{report_id}/review` | Required (STAFF, ADMIN) | Finalize the entire report after all bugs are reviewed |
| `POST` | `/triage/{report_id}/set-severity` | Required (STAFF, ADMIN) | Override AI-suggested severity and CVSS score for a bug |
| `GET` | `/triage/{report_id}/similar` | Required (STAFF, ADMIN) | Get similar bugs detected by AI for each bug in the report |
| `GET` | `/triage/{report_id}/executive-summary` | Required (STAFF, ADMIN) | Generate a CISO-level executive summary for the report using NIM AI (cached) |
| `GET` | `/triage/{report_id}/messages` | Required (STAFF, ADMIN) | Get full triage ↔ researcher message thread |
| `POST` | `/triage/{report_id}/messages` | Required (STAFF, ADMIN) | Send a message to the researcher on a report |
| `POST` | `/triage/{report_id}/deploy-ai-verify` | Required (STAFF, ADMIN) | Submit an AI verification request for a specific bug (pending admin approval) |
| `GET` | `/triage/bugs/{bug_id}/remediation` | Required (STAFF, ADMIN) | Generate step-by-step remediation suggestions for a bug using NIM AI (cached) |
| `POST` | `/triage/bugs/{bug_id}/vpn-test` | Required (STAFF, ADMIN) | Trigger AI VPN analysis for a bug's endpoint |
| `GET` | `/triage/bugs/{bug_id}/ai-verification` | Required (STAFF, ADMIN) | Get AI verification result for a bug |
| `GET` | `/triage/team/members` | Required (STAFF, ADMIN) | List all triage staff with current load and stats |
| `PATCH` | `/triage/reports/{report_id}/assign` | Required (ADMIN) | (Re)assign a report to a specific triage staff member |
| `GET` | `/triage/my-stats` | Required (STAFF, ADMIN) | Return performance stats for the calling triage staff member |
| `GET` | `/triage/reports/{report_id}/vpn-activity` | Required (STAFF, ADMIN) | Get VPN sessions for the report's researcher in a ±2-hour window around submission |

---

## Payments — `/payments`

Payment and escrow endpoints for org members. After a researcher signs an NDA their status is `PENDING_ESCROW`; the org must fund escrow (`hold-escrow`) to move the researcher to ACTIVE. For accepted reports, the same final bounty invoice is funded first to unlock full report details, then only released to the researcher wallet after org confirmation or an admin ruling in the researcher's favor.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/payments/pending-escrows` | Required (ORG_MEMBER) | List researchers awaiting escrow funding |
| `POST` | `/payments/hold-escrow` | Required (ORG_MEMBER) | Fund escrow (Mastercard/Visa, Luhn-validated); flips researcher to ACTIVE and generates VPN credentials |
| `POST` | `/payments/down-payment` | Required (ORG_MEMBER) | Fund the current final bounty invoice for an accepted report; creates a HELD payment and unlocks the full report without paying the researcher yet |
| `POST` | `/payments/final-payment` | Required (ORG_MEMBER) | Release a funded invoice to the researcher wallet (legacy/manual path; normal flow is org confirmation on the report) |
| `GET` | `/payments/invoices/{invoice_id}` | Required (ORG_MEMBER, ADMIN) | Get invoice details |

---

## Wallet — `/wallet`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/wallet` | Required (RESEARCHER, ORG_MEMBER) | Get wallet balance and wallet metadata, including `wallet_id` (researchers: personal; org members: org escrow wallet) |
| `GET` | `/wallet/history` | Required (RESEARCHER, ORG_MEMBER) | Get wallet ledger transaction history |
| `POST` | `/wallet/withdraw` | Required (RESEARCHER) | Request a withdrawal (bank transfer or mobile wallet) |

---

## Chatbot Context — `/chatbot/context`

Static helper endpoints for the floating Cypher AI launcher. The frontend sends the latest click context here, the backend stores the latest global payload under a fixed key, forwards it to the external webhook, and exposes one fixed GET route to read the most recent click data.

Production public URL:

`https://www.cypherplatfrom.me/chatbot/context/latest`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/chatbot/context/click` | Required | Store the latest chatbot-launch click payload, then forward the same JSON body to the external chatbot webhook |
| `GET` | `/chatbot/context/latest` | — | Return the latest stored chatbot-launch payload from any user click via one static endpoint |

Expected click payload fields:

```json
{
  "user_id": "uuid-or-null",
  "researcher_id": "uuid-or-null",
  "organization_id": "uuid-or-null",
  "wallet_id": "uuid-or-null",
  "report_id": "uuid-or-null",
  "bug_id": "uuid-or-null",
  "user_type": "RESEARCHER-or-ORG_MEMBER",
  "source_route": "/researcher/dashboard",
  "clicked_at": "2026-05-20T12:34:56Z"
}
```

`GET /chatbot/context/latest` returns the last stored global record in this shape:

```json
{
  "has_data": true,
  "data": {
    "user_id": "uuid-or-null",
    "researcher_id": "uuid-or-null",
    "organization_id": "uuid-or-null",
    "wallet_id": "uuid-or-null",
    "report_id": "uuid-or-null",
    "bug_id": "uuid-or-null",
    "user_type": "RESEARCHER-or-ORG_MEMBER",
    "source_route": "/researcher/dashboard",
    "clicked_at": "2026-05-20T12:34:56Z"
  }
}
```

---

## KYC — `/kyc`

Researcher identity verification pipeline. Rate-limited to `KYC_MAX_SUBMISSIONS_PER_DAY` (default 3) per user per UTC day.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/kyc/verify` | Required (RESEARCHER) | Submit KYC — selfie as base64. Creates report (PROCESSING), enqueues Celery task |
| `GET` | `/kyc/me/status` | Required | Poll own KYC report status |
| `GET` | `/kyc/admin/queue` | Required (ADMIN) | List all KYC reports for admin review |
| `GET` | `/kyc/admin/{report_id}` | Required (ADMIN) | Get a single KYC report with full results and image URLs |
| `PATCH` | `/kyc/admin/{report_id}/review` | Required (ADMIN) | Approve or reject KYC with admin feedback |

---

## Reviews — `/reviews`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/reviews` | Required | Submit a review (1–5 stars) after a report interaction |
| `GET` | `/reviews/{target_id}` | — | Get reviews for a user or organization |
| `POST` | `/reviews/{review_id}/dispute` | Required | File a dispute against a review |

---

## Disputes — `/disputes`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `PATCH` | `/disputes/{dispute_id}/resolve` | Required (ADMIN) | Resolve a dispute with a verdict |

---

## Notifications — `/notifications`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/notifications/` | Required | Get current user's notifications with unread count |
| `PATCH` | `/notifications/{notification_id}/read` | Required | Mark a specific notification as read |
| `POST` | `/notifications/read-all` | Required | Mark all unread notifications as read |

---

## Testing / VPN — `/programs/{id}/testing`

Testing setup and VPN session management for active researchers in a program.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/programs/{program_id}/testing/setup` | Required (RESEARCHER, ORG_MEMBER, ADMIN) | Provision VPN credentials for active researchers; requires KYC for researchers |
| `GET` | `/programs/{program_id}/testing/credentials` | Required (RESEARCHER) | Get VPN credentials and WireGuard config; requires KYC |
| `POST` | `/programs/{program_id}/testing/confirm-mfa` | Required (RESEARCHER) | Confirm TOTP for VPN access `{ otp_code }` — sets `mfa_confirmed = true` |
| `POST` | `/programs/{program_id}/testing/compliance` | Required (RESEARCHER) | Submit device posture — returns Allow/Quarantine/Block decision |
| `POST` | `/programs/{program_id}/testing/session/connect` | Required (RESEARCHER) | Log VPN session connect event; runs anomaly detection |
| `POST` | `/programs/{program_id}/testing/session/disconnect` | Required (RESEARCHER) | Log VPN session disconnect; records bytes and duration |
| `GET` | `/programs/{program_id}/activity-summary` | Required (ORG_MEMBER, ADMIN) | Get anonymized daily activity heatmap for the program (last 14 days) |

---

## Admin — `/admin`

Admin-only endpoints. Require `user_type = ADMIN`.

### Users & Access

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/stats` | Required (ADMIN) | Platform-wide statistics |
| `GET` | `/admin/users` | Required (ADMIN) | List all users with filters (user_type, search, status) |
| `GET` | `/admin/users/high-risk` | Required (ADMIN) | List users with abuse score > 40, ordered by score descending |
| `GET` | `/admin/users/{user_id}/detail` | Required (ADMIN) | Get full user detail including KYC status and recent audit activity |
| `PATCH` | `/admin/users/{user_id}/status` | Required (ADMIN) | Activate or ban a user |
| `PATCH` | `/admin/users/{user_id}/abuse-score` | Required (ADMIN) | Manually adjust a user's abuse score by a delta |
| `PATCH` | `/admin/users/{user_id}/email` | Required (ADMIN) | Change a user's email address (triggers re-verification) |
| `POST` | `/admin/users/{user_id}/verify-email` | Required (ADMIN) | Manually mark a user's email as verified |
| `POST` | `/admin/users/{user_id}/send-password-reset` | Required (ADMIN) | Queue a password reset email for a user |
| `POST` | `/admin/users/{user_id}/disable-mfa` | Required (ADMIN) | Disable MFA for a user |
| `DELETE` | `/admin/users/{user_id}/kyc` | Required (ADMIN) | Remove all KYC data and reports for a user |
| `DELETE` | `/admin/users/{user_id}` | Required (ADMIN) | Soft-delete a user account |

### Documents & Organizations

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/documents` | Required (ADMIN) | List org verification documents (with AI analysis scores) |
| `PATCH` | `/admin/documents/{doc_id}` | Required (ADMIN) | Approve or reject a verification document |
| `GET` | `/admin/organizations` | Required (ADMIN) | List all organizations with filters |

### Reports & Triage

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/reports` | Required (ADMIN) | List all reports with filters (status, severity, search) |
| `PATCH` | `/admin/reports/{report_id}/status` | Required (ADMIN) | Override a report's status |
| `GET` | `/admin/edit-requests` | Required (ADMIN) | List researcher edit permission requests |
| `PATCH` | `/admin/edit-requests/{request_id}` | Required (ADMIN) | Approve or reject an edit permission request; unlocks report on approval |
| `GET` | `/admin/ai-verifications` | Required (ADMIN) | List AI verification requests pending approval |
| `PATCH` | `/admin/ai-verifications/{verification_id}` | Required (ADMIN) | Approve or reject an AI verification request |

### Finance & Disputes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/finance` | Required (ADMIN) | Financial overview — invoices, withdrawals, top orgs/researchers |
| `PATCH` | `/admin/withdrawals/{withdrawal_id}/status` | Required (ADMIN) | Approve or reject a pending withdrawal |
| `GET` | `/admin/disputes` | Required (ADMIN) | List disputes |
| `GET` | `/admin/audit-logs` | Required (ADMIN) | Access audit event log |
| `GET` | `/admin/analytics` | Required (ADMIN) | Detailed platform analytics (reports over time, severity distribution, KYC, program health) |

### Notifications

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/admin/notify` | Required (ADMIN) | Send a platform-wide notification to a target group |

### Staff Management (Super Admin only)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/staff` | Required (SUPER_ADMIN) | List all admin and staff accounts |
| `POST` | `/admin/staff` | Required (SUPER_ADMIN) | Create a new staff member account |

### Platform AI Controls (Super Admin only)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/platform/ai-status` | Required (SUPER_ADMIN) | Get current NVIDIA NIM AI enabled/disabled status |
| `POST` | `/admin/platform/ai-status` | Required (SUPER_ADMIN) | Enable or disable NVIDIA NIM AI analysis platform-wide |

---

## Admin VPN — `/admin/vpn`

VPN management endpoints for admin oversight of all researcher VPN sessions.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/vpn/rbac` | Required (ADMIN) | Get per-role allowed-IPs RBAC access matrix |
| `GET` | `/admin/vpn/sessions` | Required (ADMIN) | List VPN sessions with optional `?anomalies_only=true` filter |
| `GET` | `/admin/vpn/access-review` | Required (ADMIN) | Monthly access review — lists all VPN-provisioned accounts with stale-activity flags |
| `POST` | `/admin/vpn/revoke/{program_researcher_id}` | Required (ADMIN) | Manually deprovision VPN access for a researcher |

---

## Health

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/health` | — | Service health check — returns `{ "status": "ok", "version": "2.0.0" }` |

---

## Error Responses

All errors follow FastAPI's standard format:

```json
{
  "detail": "Human-readable error message"
}
```

| Status | Meaning |
|--------|---------|
| `400` | Bad request / invalid input |
| `401` | Unauthenticated (missing or expired token) |
| `402` | Payment required (e.g. down payment gate not met) |
| `403` | Forbidden (wrong role or resource ownership) |
| `404` | Resource not found |
| `409` | Conflict (duplicate, already exists, terminal state) |
| `422` | Pydantic validation error (request body schema mismatch) |
| `429` | Rate limit exceeded |
| `503` | Service unavailable (Celery/Redis/external service down) |

---

## Related

- [README.md](README.md) — quick start and project overview
- [ARCHITECTURE.md](ARCHITECTURE.md) — system design and data flow
- [DATABASE.md](DATABASE.md) — full table reference and state machines

---

*Last updated: 2026-04-26*




---

<a name="file-8-docs-01-core-system-architecture-md"></a>

## File: docs/01_core_system/ARCHITECTURE.md

---

# System Architecture Document

## Document Metadata
- **Type:** Architecture & System
- **Tags:** `documentation`, `architecture`, `cypher`, `system-design`
- **Relationships:** Defines structural and execution layers of the full-stack Cypher platform.
- **Related Links:** [README](../README.md), [UML](UML.md), [AI_ML](AI_ML.md), [VPN](VPN.md), [REPUTATION](REPUTATION.md)
- **Last Updated:** 2026-05-20

---

## 1. System Overview

Cypher is a full-stack, AI-powered bug bounty and vulnerability disclosure platform connecting security researchers with organizations. It orchestrates the complete lifecycle: researcher onboarding, company KYB verification, private program application (3-Way Onboarding Handshake), NDA execution, escrow funding, VPN-secured testing, report submission, AI-assisted triage, reputation calculation, and bounty payouts.

### Architectural Core Metrics
*   **User Roles:** 4 (Researcher, Organization Member, Triage Staff, Administrator/Super Administrator).
*   **Database Tables:** 30+ managed tables.
*   **Backend Design:** Modular Layered Monolith (FastAPI + SQLALchemy 2.0).
*   **Async Operations:** Distributed queue processing via Celery and Redis.
*   **Frontend Design:** Single Page Application (React 19 + Zustand + TanStack Query + Tailwind CSS).

---

## 2. High-Level System Architecture

The client communicates with the backend API exclusively over HTTPS using JSON payloads. Long-running or intensive workloads (AI model inference, OCR document extraction, face biometrics matching, reputation recalculation) are pushed to Celery task queues to maintain responsive HTTP request/response loops.

```mermaid
graph TB
    subgraph Client["Browser — SPA (cypher-frontend)"]
        React["React 19 + Vite"]
        Zustand["Zustand Stores<br/>(auth, ui, theme)"]
        TQ["TanStack Query<br/>(server state cache)"]
        FaceAPI["face-api.js<br/>(browser liveness)"]
        ThreeJS["Three.js<br/>(3D landing globe)"]
    end

    subgraph API["FastAPI Web Server — Port 8000 (cypher-backend)"]
        Routers["15 Routers<br/>(HTTP Controller Layer)"]
        Services["16 Services<br/>(Business Logic Layer)"]
        Models["SQLAlchemy 2.0<br/>(ORM Domain Models)"]
        Deps["dependencies.py<br/>(JWT auth & dependency injection)"]
    end

    subgraph Workers["Celery Work Queue Processors"]
        ET["email_tasks (verification, notifications)"]
        FT["finance_tasks (reputation, billing, withdrawals)"]
        KT["kyc_tasks (OCR, face matching, verification)"]
        DT["doc_tasks (KYB AI vision analysis)"]
        AT["ai_tasks (NIM vuln scoring, decay beats)"]
    end

    subgraph Data["Infrastructure Data Stores"]
        PG[("PostgreSQL Database")]
        Redis[("Redis Cache & Broker")]
        FS["Local Filesystem<br/>(uploads/ documents & attachments)"]
    end

    subgraph External["External Integrations"]
        Firebase["Firebase Phone Auth"]
        SMTP["SMTP / Resend API"]
        NIM["NVIDIA NIM API"]
        Gemini["Google Gemini AI"]
        Firebase["Firebase Admin SDK"]
    end

    React -->|"HTTPS + JWT Bearer"| Routers
    Routers --> Deps
    Routers --> Services
    Services --> Models --> PG
    Services -->|"enqueue job"| Redis
    Redis --> Workers
    Workers --> PG
    Workers --> FS
    Workers --> SMTP
    UI --> Firebase
    AT --> NIM
    DT --> Gemini
    API -->|"StaticFiles /uploads"| FS
    React --> FaceAPI
    React --> ThreeJS
```

---

## 3. Directory Map & Folder Architecture

The codebase is divided into two primary subdirectories: `cypher-frontend` (client-side SPA) and `cypher-backend` (API, task queue, and local ML models).

```
cypher/
├── README.md                      # Root documentation and startup guide
├── docs/                          # Detailed architecture, guides, and manuals
│   ├── ARCHITECTURE.md            # [This File] Main system structure reference
│   ├── UML.md                     # Use Cases, Activity, Sequence, and ERD diagrams
│   ├── VPN.md                     # VPN setups, subnets, and gates
│   ├── AI_ML.md                   # NIM LLMs, local BERT/MLP, duplicate TF-IDF
│   ├── REPUTATION.md              # Points calculation formulas and metrics
│   ├── RESEARCHER.md              # Researcher workflow and page manual
│   ├── ORGANIZATION.md            # Org workflow and page manual
│   ├── TRIAGE.md                  # Triage queue and review manual
│   └── ADMIN.md                   # Admin portal and Super Admin controls
├── cypher-frontend/               # React 19 Frontend SPA
│   ├── package.json               # Frontend dependencies & npm script definitions
│   ├── vercel.json                # Vercel deployment routes and SPA overrides
│   ├── tailwind.config.js         # Styling configurations
│   ├── vite.config.js             # Vite building pipeline config
│   ├── public/                    # Static assets
│   │   └── models/                # Local face-api.js weights (face detection)
│   └── src/                       # Application source code
│       ├── App.jsx                # Global router and providers
│       ├── main.jsx               # Entrypoint rendering to index.html
│       ├── index.css              # Styling baseline and utility overrides
│       ├── api/                   # HTTP client configs (Axios intercepts)
│       ├── components/            # Shared, reusable PremiumUI elements
│       ├── layouts/               # Shared sidebar, nav header, and role frames
│       ├── store/                 # Zustand global client-side state stores
│       ├── utils/                 # Utility helpers (face detectors, string formatting)
│       └── pages/                 # Role-divided page components
│           ├── public/            # Landing, About, FAQ, Program Catalog
│           ├── auth/              # Login, Registration, MFA checks
│           ├── researcher/        # Leaderboards, Submissions, KYC, Wallet, VPN
│           ├── org/               # Program Configs, Applications, Payments, Reports
│           ├── triage/            # Queue lists, Team Load metrics, AI logs
│           └── admin/             # Verification gates, Users, Audits, VPN Controls
└── cypher-backend/                # FastAPI Backend Monolith
    ├── requirements.txt           # Python backend dependencies
    ├── alembic.ini                # Alembic database migration config
    ├── railway.toml               # Railway cloud deployment overrides
    ├── app/                       # Python packages
    │   ├── main.py                # FastAPI app initialization, middleware, routes
    │   ├── config.py              # Environment configuration & Settings schema
    │   ├── database.py            # PostgreSQL engine setup, session factories
    │   ├── dependencies.py        # Shared endpoint decorators (auth check)
    │   ├── models/                # SQLAlchemy ORM declarations
    │   ├── schemas/               # Pydantic serializer/deserializer contracts
    │   ├── routers/               # HTTP router controller endpoints
    │   ├── services/              # Business logic layer
    │   │   └── face_models/       # Local YuNet/SFace ONNX weight models
    │   ├── tasks/                 # Async task runner tasks (Celery workers)
    │   │   └── celery_app.py      # Celery connection parameters & configurations
    │   └── utils/                 # Cryptography helpers, custom uuid decorators
    └── ML_Cypher/                 # Local Severity NLP Machine Learning
        ├── advanced_severity_classifier.py  # Local inference cached logic
        ├── train_advanced_model.py          # Training pipeline & class balancing
        ├── data/                  # CSV datasets and embeddings cache
        └── models/                # Saved classifier model binaries (.joblib)
```

---

## 4. Layered Architecture (Backend)

The backend follows a clean, layered architectural pattern. Each layer is strictly decoupled, flowing dependencies in a single direction.

```mermaid
graph LR
    subgraph Presentation["Presentation Layer (HTTP/REST)"]
        R1["auth.py (Router)"]
        R2["reports.py (Router)"]
        R3["triage.py (Router)"]
        R4["payments.py (Router)"]
    end

    subgraph Business["Service Layer (Business Logic)"]
        S1["auth_service.py"]
        S2["scoring_service.py"]
        S3["ai_service.py"]
        S4["vpn_service.py"]
    end

    subgraph Domain["Domain Layer (Entities)"]
        M1["user.py (Model)"]
        M2["report.py (Model)"]
        M3["triage.py (Model)"]
        M4["finance.py (Model)"]
    end

    subgraph Infrastructure["Infrastructure Layer"]
        DB[("PostgreSQL DB")]
        RD[("Redis Store")]
        FS2["Filesystem storage"]
    end

    Presentation --> Business
    Business --> Domain
    Domain --> Infrastructure
```

### Backend Execution Flow Constraints
1.  **Routers:** Handle HTTP parsing, CORS headers, Pydantic parsing/validation, and serialization. **Zero business logic** resides here; they directly delegate execution to services and return formatted responses.
2.  **Services:** Contain state machine flows, business rules, cryptographic operations, transactions, and calls to external third-party tools.
3.  **Models:** Declarative SQLAlchemy 2.0 ORM class structures map PostgreSQL columns. Models are clean objects devoid of processing logic.
4.  **Tasks:** Workers execute Celery tasks asynchronously outside the API cycle, using Redis as an intermediary queue.

---

## 5. Frontend Architecture & State Management

The frontend React application is structured to support smooth visual experiences, role separation, and high-performance server query caching.

### Client-Side Architecture Blueprint
```mermaid
graph TB
    subgraph Root["Root App Component"]
        EB["ErrorBoundary (WSoD Safety)"]
        AP["AnimationProvider (Framer Motion)"]
        TA["ThemeApplier (System/Dark/Light)"]
        IR["InitialRouter (React Router 6)"]
    end

    subgraph Views["Views & Routing Guards"]
        PUB["Public Page Routing (Explore, FAQ)"]
        AUTH["Authentication Portal"]
        RES["Protected Researcher Portal"]
        ORG["Protected Organization Portal"]
        TRI["Protected Triage Portal"]
        ADM["Protected Admin Portal"]
    end

    subgraph State["State Containers"]
        AS["authStore (Zustand JWT)"]
        US["uiStore (Sidebar/Modals)"]
        TS["themeStore (Dark Preference)"]
        TQS["TanStack Query Cache (Server State)"]
    end

    subgraph Styling["Design Frameworks"]
        TW["Tailwind Utility CSS"]
        GL["Glassmorphic overlays"]
        FM["Framer Motion animations"]
    end

    IR --> Views
    Views -->|"ProtectedRoute Guards"| State
    State --> Styling
```

### Client-Side State Partitioning
*   **authStore (`src/store/authStore.js`):** Manages current logged-in user profiles, tokens, role matrices, and login/logout methods.
*   **uiStore (`src/store/uiStore.js`):** Handles sidebar states (desktop collapsed vs. mobile overlay), generic notification indicators, and active modal overlays.
*   **themeStore (`src/store/themeStore.js`):** Persists user selection (dark mode, light mode, or system preferences) directly to browser `localStorage` and applies matching tailwind classes to the body document.
*   **TanStack Query Cache:** Automatically holds server response caches, controls query invalidation thresholds, and handles automatic stale-while-revalidate data loading.

---

## 6. Database Strategy & UUID Handling

Cypher employs a production-grade relational database design in PostgreSQL.

*   **Schema Control:** Managed exclusively by Alembic. Manual table mutations are forbidden.
*   **Optimized IDs:** Primary and foreign keys use the native `UUID` type. To support database performance, UUIDs are formatted and processed as binary payloads during communication, utilizing string representations (`bin_to_uuid()` and `uuid_to_bin()`) in API layers and Pydantic schemas.
*   **Double-Entry Ledger Architecture:** Financial balances are never updated directly. A ledger-entry record must be written (`CREDIT` or `DEBIT` values tied to a wallet record), and transactions are committed as atomic blocks. The balance is computed at runtime as the sum of ledger entries to ensure audit reliability.

---

## 7. Technology Stack Inventory

### Core Programming Languages
*   **Frontend:** JavaScript (ES6+), HTML5, Vanilla CSS.
*   **Backend:** Python 3.10+ (Asynchronous ASGI).
*   **Database Scripts:** SQL.

### Package & Library Dependencies

| Domain | Technology / Library | Version | Role in Platform |
| :--- | :--- | :--- | :--- |
| **Frontend Base** | **React** | 19.x | Component lifecycle rendering |
| **Frontend Bundler** | **Vite** | Latest | HMR dev server & production building |
| **Frontend Routing** | **React Router DOM** | 6.x | Role-based layout navigation |
| **Styling Engine** | **Tailwind CSS** | v3.x | Styling framework |
| **Animations** | **Framer Motion** | Latest | Micro-interactions and screen transitions |
| **Interactive 3D** | **Three.js** | Latest | 3D Interactive Globe on home landing |
| **Client State** | **Zustand** | Latest | Lightweight client-side store |
| **Server State** | **TanStack Query** | Latest | Server state cache and caching invalidation |
| **Form Management** | **React Hook Form + Zod**| Latest | Input parsing & client schema checking |
| **Client Biometrics** | **face-api.js** | Latest | TensorFlow.js face liveness scanning |
| **Backend Core** | **FastAPI** | Latest | High performance async API routing |
| **Backend server** | **Uvicorn** | Latest | ASGI web server |
| **Database ORM** | **SQLAlchemy** | 2.0.x | Async DB relational querying |
| **DB Migrations** | **Alembic** | Latest | Version-controlled schema migrations |
| **Database** | **PostgreSQL** | 15+ | Relational structured storage |
| **Task Queue** | **Celery** | Latest | Distributed async task execution |
| **Message Broker** | **Redis** | Latest | Task queue caching & runtime settings |
| **PDF Extraction** | **PyMuPDF** | Latest | Converts PDF documents to images for Vision AI |
| **Local ML Base** | **scikit-learn** | Latest | SGD and Multi-Layer Perceptron pipelines |
| **Text Embedder** | **SentenceTransformers** | Latest | Dense text vectors via all-MiniLM-L6-v2 |
| **Local OCR** | **EasyOCR** | Latest | Text extraction from identification cards |
| **Local Biometrics** | **OpenCV ONNX (YuNet/SFace)** | — | Face recognition & MFA comparison |
| **MFA Firebase** | **Firebase Admin SDK** | Latest | Verification of mobile OTP tokens |
| **Phone MFA / Verification** | **Firebase Admin SDK** | Latest | Verification of Firebase phone tokens for SMS login and phone verification |
| **Transactional Email**| **Resend API / SMTP** | — | Password resets and platform alerts |
| **AI Inference** | **NVIDIA NIM API** | Latest | Llama cloud models (OpenAI SDK compatible) |
| **AI Vision Backup** | **Google Gemini API** | Latest | Backup vision analyzer for KYB verification |




---

<a name="file-9-docs-01-core-system-database-md"></a>

## File: docs/01_core_system/DATABASE.md

---

# DATABASE.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Architecture & System
- **Tags:** `documentation`, `database`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


## 1. Overview

- **Engine**: PostgreSQL
- **ORM**: SQLAlchemy 2.0 (declarative base)
- **Migrations**: Alembic — all schema changes go through migration scripts, never manual ALTER TABLE
- **Driver**: psycopg2-binary
- **Connection**: configured via `DATABASE_URL` environment variable
- **Transactions**: managed by SQLAlchemy sessions; services own commit/rollback

---

## 2. Design Decisions

- **UUIDs**: All primary keys use the `UUIDType` TypeDecorator from `uuid_helpers.py`. On PostgreSQL this maps to the native `uuid` type; `bin_to_uuid()` is a pass-through. Always use `UUIDType` for PK/FK columns and `bin_to_uuid()` when returning IDs in Pydantic schemas.
- **Double-entry ledger**: All financial movements are recorded as `ledger_entry` rows (CREDIT + DEBIT pairs). Wallet balances are derived from ledger sums, not stored directly.
- **Soft deletes**: Not universally applied; hard deletes are used for most resources. Audit log captures the old state before deletion.
- **Audit trail**: `audit_log` table records every sensitive mutation with `user_id`, `action`, `ip_address`, `old_payload`, `new_payload`, `timestamp`.
- **State machines**: Several tables have a `status` column that follows a strict allowed transition graph (documented below). Transitions enforced in service layer.
- **Encrypted fields**: Sensitive columns (e.g., report account credentials, NDA files) stored encrypted via AES-256 (`cryptography` library). Decryption happens in the service layer, never in models.

---

## 3. Table Reference

### Identity & User Management

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `user` | Core user entity | `user_id` (uuid PK), `email`, `password_hash`, `full_name`, `username`, `phone_number`, `user_type` (RESEARCHER/ORG_MEMBER/STAFF/ADMIN), `is_verified`, `is_active`, `mfa_enabled`, `mfa_method` (TOTP/EMAIL/SMS/FACE_ID), `totp_secret`, `email_otp_code`, `email_otp_expires_at`, `phone_otp_code`, `phone_otp_expires_at`, `phone_verified`, `mfa_otp_attempts`, `mfa_otp_locked_until`, `notification_preference` (EMAIL/SMS/BOTH/NONE), `abuse_score`, `last_login`, `created_at`, `updated_at`, `deleted_at` |
| `researcher` | Researcher profile | `researcher_id` (PK), `user_id` (FK→user), `bio`, `country`, `profile_pic_url`, `expertise_area`, `hacking_activity_frequency`, `experience_level`, `opportunity_types` (JSON), `skills_json` (JSON), `skills_bio` (text), `technology_skills` (JSON), `asset_types` (JSON), `vulnerability_types` (JSON), `certifications` (JSON), `reputation_score`, `total_earnings`, `date_of_birth`, `nationality`, `kyc_address`, `id_number` (encrypted), `onboarding_completed`, `open_to_collaboration` |
| `staff` | Staff members | `staff_id` (PK), `user_id` (FK→user), `staff_type` (TRIAGE/SUPPORT/MODERATOR), `hire_date`, `is_active`, `current_load`, `total_reviewed` |
| `admin` | Admin accounts | `admin_id` (PK), `user_id` (FK→user), `admin_level` (SUPER_ADMIN/ADMIN/MODERATOR) |

**Relationships**: `user` is the root entity. `researcher`, `staff`, `admin` each have a 1:1 FK to `user.user_id` based on `user_type`.

**Note on `mfa_method`**: The `FACE_ID` value was added after initial schema creation via migration `c1d2e3f4a5b6`. The upgrade is guarded against duplicate values to allow safe re-runs.

**Note on KYC status**: There is no `kyc_status` column on the `user` table. A researcher's KYC status is derived at runtime from the most recent `kyc_verification_report.overall_status` row for that user.

---

### Organizations

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `organization` | Company running bounty programs | `organization_id` (PK), `owner_id` (FK→user), `name`, `description`, `website`, `industry`, `country`, `verified_status` (PENDING/SUBMITTED/VERIFIED/REJECTED), `reputation_score`, `onboarding_completed`, `legal_company_name`, `billing_contact_email`, `tax_id`, `logo_url`, `registration_number` (encrypted), `registered_address`, `legal_representative_name` |
| `organization_member` | Users belonging to an org | `member_id` (int PK), `organization_id` (FK→organization), `user_id` (FK→user), `is_owner` (bool), `is_active`, `joined_at` |
| `org_invitation` | Pending org membership invites | `invitation_id` (PK), `organization_id` (FK→organization), `recipient_email`, `hex_code` (unique), `token` (unique), `role_assigned`, `status` (PENDING/ACCEPTED/EXPIRED/REVOKED), `expires_at`, `created_by` (FK→user) |

---

### Programs

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `program` | Bug bounty program | `program_id` (PK), `organization_id` (FK→organization), `title`, `description`, `program_type` (string, default `"WEB"`), `tags` (JSON), `start_date`, `end_date`, `status` (DRAFT/PUBLISHED/CLOSED/ARCHIVED), `visibility` (PUBLIC/PRIVATE), `created_at`, `updated_at` |
| `program_setting` | Program-level policy flags | `setting_id` (PK), `program_id` (FK→program, unique), `reward_range`, `disclosure_policy`, `testing_limitation`, `allow_duplicates`, `allow_public_disclosure` |
| `program_reward_config` | Tiered bounty ranges | `config_id` (PK), `program_id` (FK→program, unique), `low_bounty_min`, `low_bounty_max`, `medium_bounty_min`, `medium_bounty_max`, `high_bounty_min`, `high_bounty_max`, `critical_bounty_min`, `critical_bounty_max` |
| `scope` | In/out-of-scope assets | `scope_id` (PK), `program_id` (FK→program), `asset_identifier`, `instruction_notes`, `is_in_scope` |
| `program_invitation` | Direct researcher invitations | `invitation_id` (PK), `program_id`, `invited_researcher_id` (FK→researcher, nullable), `invited_email`, `invitation_token` (unique), `status` (PENDING/ACCEPTED/EXPIRED/REVOKED), `expires_at` |

---

### Applications & Participation

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `application` | Researcher program application | `application_id` (PK), `program_id` (FK→program), `researcher_id` (FK→researcher), `cover_letter`, `status` (PENDING/SELECTED/ACCEPTED/REJECTED/WITHDRAWN), `created_at`, `reviewed_at`, `reviewed_by_user_id` (FK→user), `notes` |
| `program_researcher` | Active program participants | `program_researcher_id` (PK), `program_id`, `researcher_id`, `joined_at`, `status` (PENDING/PENDING_ESCROW/ACTIVE/COMPLETED/SUSPENDED), `nda_status` (NOT_SENT/SENT/SIGNED/DECLINED), `nda_file_path`, `nda_signed_at`, `vpn_username`, `assigned_ip_address`, `vpn_password`, `testing_totp_secret`, `mfa_confirmed`, `identity_revealed`, `signer_ip`, `document_hash` |

**Note**: `program_researcher` is created when a researcher accepts selection. It stores cypher-managed VPN access fields; org-managed credentials are stored in `vpn_credential`. Status becomes `ACTIVE` after NDA is signed and escrow is funded.

---

### Reports & Bugs

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `vulnerability_report` | Report container | `report_id` (PK), `researcher_id` (FK→researcher), `program_id` (FK→program), `title`, `overview`, `total_bugs_submitted`, `account_details` (AES-256 encrypted, LargeBinary), `is_locked`, `assigned_staff_id` (FK→staff, nullable), `retriage_round`, `latest_org_feedback`, `status` (DRAFT/SUBMITTED/IN_REVIEW/NEEDS_INFO/ACCEPTED/REJECTED/RESOLVED/DISPUTED), `created_at`, `submitted_at`, `updated_at` |
| `bug` | Individual vulnerability | `bug_id` (PK), `report_id` (FK→vulnerability_report), `bug_title`, `bug_type`, `bug_summary`, `bug_description`, `asset_domain`, `asset_identifier`, `affected_component`, `vulnerable_parameter`, `reproduction_steps`, `poc_details`, `impact`, `recommendation`, `endpoint_url`, `cwe_type`, `reported_severity` (NONE/LOW/MEDIUM/HIGH/CRITICAL), `final_severity`, `final_cvss_score`, `final_bounty_amount`, `status` (NEW/IN_REVIEW/CONFIRMED/FIXED/WONT_FIX/DUPLICATE), `contributed_to_training`, `created_at`, `finalized_at` |
| `attachment` | Report file uploads | `attachment_id` (PK), `report_id` (FK→vulnerability_report), `file_name`, `file_path`, `file_size`, `file_type`, `uploaded_at` |
| `report_comment` | Comments on reports | `comment_id` (PK), `report_id` (FK→vulnerability_report), `triage_team_id` (FK→triage_team, nullable), `comment_text`, `audience` (PUBLIC/INTERNAL), `created_at` |

---

### Triage & Analysis

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `triage` | AI analysis + staff decision per bug | `triage_id` (PK), `bug_id` (FK→bug, unique), `triage_team_id` (FK→triage_team, nullable), `ai_similarity` (float), `ai_cvss`, `ai_severity` (NONE/LOW/MEDIUM/HIGH/CRITICAL), `ai_summary`, `triage_comment`, `triage_decision` (ACCEPTED/REJECTED/DUPLICATE/NEEDS_INFO), `similar_bug_ids` (JSON), `review_status` (PENDING/COMPLETED), `reviewed_at`, `created_at` |
| `triage_team` | Team groupings | `triage_team_id` (PK), `team_name` |
| `similar_bug` | Duplicate/similar bug links | `id` (uuid PK), `triage_id` (FK→triage), `similar_bug_id` (FK→bug), `similarity_score` (float), `created_at` |
| `triage_message` | Real-time messaging between triage staff and researchers on a report | `message_id` (uuid PK), `report_id` (FK→vulnerability_report, indexed), `sender_id` (FK→user), `content` (text), `is_from_triage` (bool), `is_read` (bool), `created_at` |
| `edit_permission_request` | Researcher requests to edit a locked report | `request_id` (PK), `report_id` (FK→vulnerability_report), `researcher_id` (FK→researcher), `status` (PENDING/APPROVED/REJECTED), `reason`, `admin_note`, `reviewed_by` (FK→user), `created_at`, `reviewed_at` |
| `cypher_ai_verification` | Admin-gated AI re-verification run on a bug | `verification_id` (PK), `bug_id` (FK→bug), `requested_by_staff_id` (FK→user), `approved_by_admin_id` (FK→user, nullable), `status` (PENDING_ADMIN_APPROVAL/APPROVED/RUNNING/COMPLETED/FAILED/REJECTED), `result` (VERIFIED/FAILED/ERROR, nullable), `result_response_snippet`, `error_message`, `created_at`, `approved_at`, `completed_at` |
| `internal_team` | Internal staff departments | `internal_team_id` (PK), `team_name`, `department` |

---

### Finance

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `wallet` | Balance ledger per entity | `wallet_id` (PK), `user_id` (FK→user, nullable), `organization_id` (FK→organization, nullable), `current_balance` (DECIMAL 15,2), `currency_code` (FK→currency), `last_updated_at`, `is_active` |
| `ledger_entry` | Double-entry transaction log | `ledger_id` (PK), `wallet_id` (FK→wallet), `entry_type` (CREDIT/DEBIT), `amount`, `reference_type` (BOUNTY_PAYOUT/WITHDRAWAL/PLATFORM_FEE/DEPOSIT), `reference_id`, `balance_after`, `created_at` |
| `invoice` | Aggregated billing per report/program | `invoice_id` (PK), `organization_id`, `program_id`, `researcher_id` (FK→researcher, nullable), `report_id` (FK→vulnerability_report, nullable), `total_bug_count`, `accepted_bug_count`, `total_bounty_amount`, `researcher_bounty_amount`, `currency`, `status` (DRAFT/SENT/PAID/OVERDUE/CANCELLED). For accepted reports, triage prepares a DRAFT final-bounty invoice; org funding moves it to the unlock/held state; payout release later marks it PAID. |
| `payment` | Payment records | `payment_id` (PK), `invoice_id` (FK→invoice), `amount`, `currency`, `payment_method` (CREDIT_CARD/BANK_TRANSFER/IBAN), `card_type` (VISA/MASTERCARD/AMEX), `status` (PENDING/HELD/COMPLETED/FAILED/REFUNDED), `transaction_reference`, `created_at`, `due_date`. `HELD` means the org funded the invoice and unlocked the full report, but the researcher wallet is still untouched. |
| `bounty_payout` | Per-bug bounty allocation | `payout_id` (PK), `bug_id` (FK→bug), `invoice_id`, `researcher_id`, `researcher_amount`, `platform_fee`, `currency`, `created_at` |
| `withdrawal` | Researcher withdrawal requests | `withdrawal_id` (PK), `wallet_id` (FK→wallet), `amount`, `currency`, `method` (BANK_TRANSFER/MOBILE_WALLET), `account_details` (encrypted JSON text), `status` (PENDING/PROCESSING/COMPLETED/FAILED/CANCELLED), `created_at`, `processed_at` |
| `currency` | Currency reference | `currency_code` (PK, e.g. USD), `name`, `symbol` |

---

### Notifications

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `notification` | In-app user notifications | `notification_id` (PK), `user_id` (FK→user, CASCADE DELETE), `title`, `message`, `notification_type` (SYSTEM/ALERT/ACTION_REQUIRED/MESSAGE), `is_read`, `created_at` |

---

### Reviews & Disputes

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `review` | Ratings/reviews | `review_id` (PK), `report_id` (FK→vulnerability_report), `reviewer_user_id` (FK→user), `rating` (1-5), `comment`, `review_type` (RESEARCHER_REVIEWED/ORGANIZATION_REVIEWED), `created_at`, `is_disputed`, `dispute_resolved` |
| `dispute` | Escalation records | `dispute_id` (PK), `created_by_user_id` (FK→user), `report_id` (FK→vulnerability_report, nullable), `review_id` (FK→review, nullable), `reason`, `status` (PENDING/UNDER_REVIEW/RESOLVED/CLOSED), `admin_verdict` (RESOLVED_RESEARCHER/RESOLVED_ORGANIZATION/CLOSED), `resolution_note`, `resolved_by_admin_id` (FK→admin), `resolved_at` |

---

### Security & Audit

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `audit_log` | Event audit trail | `log_id` (uuid PK), `user_id` (FK→user, nullable), `action`, `target_entity`, `target_entity_id`, `ip_address`, `user_agent`, `old_payload` (JSON), `new_payload` (JSON), `timestamp` |
| `rate_limit` | Per-action rate tracking | `user_id` (FK→user, PK), `action_type` (PK), `attempt_count`, `last_attempt` |
| `abuse_score` | User abuse tracking | `user_id` (FK→user, PK), `score`, `reason`, `updated_at` |
| `vpn_session_log` | Full VPN session audit trail per tunnel connection | `session_id` (PK), `user_id` (FK→user), `program_researcher_id` (FK→program_researcher, nullable), `vpn_username`, `source_ip`, `assigned_vpn_ip`, `connected_at`, `disconnected_at`, `duration_seconds`, `bytes_transferred`, `anomaly_flags` (JSON), `mfa_verified`, `compliance_status` |
| `vpn_device_compliance` | Most-recent device posture check per researcher×program | `compliance_id` (PK), `user_id` (FK→user), `program_researcher_id` (FK→program_researcher, nullable), `compliant`, `failed_checks` (JSON), `remediation`, `raw_posture` (JSON), `evaluated_at`, `os_name`, `client_version` |
| `verification_document` | KYC docs for orgs | `document_id` (PK), `user_id` (FK→user), `file_path`, `document_type` (PASSPORT/NATIONAL_ID/BUSINESS_REG/OTHER), `verification_status` (PENDING/APPROVED/REJECTED), `verified_by_user_id` (FK→user), `verified_at` (renamed from `submitted_at`), `admin_feedback`, `user_description`, `ai_analysis_score` (GOOD/MODERATE/BAD), `ai_analysis_feedback`, `capture_method` (FILE_UPLOAD/GUIDED_CAMERA), `kyc_report_id` (FK→kyc_verification_report) |

### Researcher KYC Identity Verification

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `kyc_verification_report` | Researcher identity KYC | `report_id` (PK), `user_id` (FK→user, indexed), `id_front_path`, `id_back_path`, `selfie_path`, `id_front_b64` (text — base64 for remote Celery worker), `id_back_b64` (text — base64 for remote Celery worker), `ocr_extracted_data` (JSON), `face_match_confidence` (float 0–100), `validation_results` (JSON), `overall_status` (PROCESSING/PENDING_ADMIN_REVIEW/APPROVED/REJECTED), `submitted_at`, `reviewed_at`, `reviewed_by_user_id` (FK→user), `admin_feedback`, `admin_override_reason` |

---

## 4. State Machines

### `program.status`
```
DRAFT → PUBLISHED → CLOSED → ARCHIVED
         ↑_____|  (can reopen)
```

### `application.status`
```
PENDING → SELECTED → ACCEPTED
       → REJECTED
PENDING → WITHDRAWN  (researcher withdraws before selection)
SELECTED → WITHDRAWN (researcher declines selection)
```

### `program_researcher.status`
```
PENDING → PENDING_ESCROW (NDA signed) → ACTIVE (escrow funded) → COMPLETED
                                                                → SUSPENDED
```

### `program_researcher.nda_status`
```
NOT_SENT → SENT → SIGNED
                → DECLINED
```

### `vulnerability_report.status`
```
DRAFT → SUBMITTED → IN_REVIEW → ACCEPTED → RESOLVED
                              → REJECTED
                              → DISPUTED
                              → NEEDS_INFO
```

### `triage.review_status` / `triage.triage_decision`
```
review_status: PENDING → COMPLETED
triage_decision (nullable): → ACCEPTED | REJECTED | DUPLICATE | NEEDS_INFO
```

### `cypher_ai_verification.status`
```
PENDING_ADMIN_APPROVAL → APPROVED → RUNNING → COMPLETED
                                             → FAILED
                       → REJECTED
```

### `invoice.status`
```
DRAFT → SENT → PAID
              → OVERDUE
              → CANCELLED
```

Accepted-report meaning:
- `DRAFT`: triage prepared or refreshed the latest final-bounty invoice
- `SENT` + payment `HELD`: org funded the invoice and can see full report details
- `PAID` + payment `COMPLETED`: researcher payout released

### `withdrawal.status`
```
PENDING → PROCESSING → COMPLETED
                     → FAILED
        → CANCELLED
```

### `dispute.status`
```
PENDING → UNDER_REVIEW → RESOLVED
                       → CLOSED
```

### `kyc_verification_report.overall_status`
```
PROCESSING → PENDING_ADMIN_REVIEW → APPROVED
                                  → REJECTED
```

---

## 5. Special Patterns

### Double-Entry Ledger
Every financial movement creates two `ledger_entry` rows: one DEBIT (source) and one CREDIT (destination). Wallet balance = SUM of all CREDIT entries - SUM of all DEBIT entries for that wallet. No `balance` column is updated directly — always derived.

### RBAC via user_type + role columns
Access control uses two layers:
1. `user.user_type` — broad role (RESEARCHER, ORG_MEMBER, STAFF, ADMIN)
2. Role-specific columns: `staff.staff_type`, `admin.admin_level`, `organization_member.is_owner`

Route-level guards check `user_type`; fine-grained logic checks the sub-role.

### Audit Trail
Every sensitive write operation calls `audit.py` helpers which insert an `audit_log` row capturing the before/after state as JSON. This enables full forensic reconstruction of any record's history.

### KYC Base64 Storage
`kyc_verification_report` stores `id_front_b64` and `id_back_b64` in addition to file paths. This allows the Celery worker (potentially running on a separate Railway service without shared filesystem access) to retrieve image data directly from the database for OCR and face-match processing.

---

## 6. Migration History

| Revision | Down-revision | Date | Description |
|----------|--------------|------|-------------|
| `a351b1c66924` | *(root)* | 2026-03-17 | Full initial PostgreSQL schema |
| `b2f4a8c91e37` | `a351b1c66924` | 2026-03-24 | KYC pipeline: `kyc_verification_report` table, `capture_method` + `kyc_report_id` on `verification_document`, KYC fields on `researcher` and `organization` |
| `b8b205da78a7` | `b2f4a8c91e37` | 2026-04-04 | Escrow changes |
| `d0e4bdc8a55d` | `b8b205da78a7` | 2026-04-04 | Add AI analysis fields to `verification_document` (`ai_analysis_score`, `ai_analysis_feedback`, `user_description`) |
| `e1f2a3b4c5d6` | `d0e4bdc8a55d` | 2026-04-10 | VPN Session Log (`vpn_session_log`) and Device Compliance (`vpn_device_compliance`) tables |
| `e4f1a2b3c4d5` | `d0e4bdc8a55d` | 2026-04-10 | Add researcher skills/interests fields (`technology_skills`, `certifications`, `skills_bio`, etc.) |
| `68012f07e2dc` | `e4f1a2b3c4d5` | 2026-04-11 | Add onboarding fields (`onboarding_completed`, `open_to_collaboration`) to `researcher` |
| `db8a5fc7aefa` | `68012f07e2dc`, `e1f2a3b4c5d6` | 2026-04-11 | Merge heads |
| `b1124db5db25` | `db8a5fc7aefa` | 2026-04-11 | Org onboarding and team management setup |
| `f3a1b2c4d5e6` | `db8a5fc7aefa` | 2026-04-14 | Add `id_front_b64` and `id_back_b64` columns to `kyc_verification_report` |
| `6cef4127d104` | `b1124db5db25`, `f3a1b2c4d5e6` | 2026-04-15 | Merge heads before locked-vault |
| `0ce99e9688e0` | `6cef4127d104` | 2026-04-15 | Locked vault, AI verification (`cypher_ai_verification`), MLOps tables |
| `c1d2e3f4a5b6` | `0ce99e9688e0` | 2026-04-15 | Add `FACE_ID` value to `mfamethod` enum |
| `208c953974ec` | `c1d2e3f4a5b6` | 2026-04-17 | Triage team assignment |
| `8eb6326a5362` | `208c953974ec` | 2026-04-18 | Add VPN fields (`vpn_username`, `assigned_ip_address`) to `program_researcher` |
| `a7f3c2e1d4b9` | `8eb6326a5362` | 2026-04-19 | Add `triage_message` table |
| `c9a0b1d2e3f4` | `a7f3c2e1d4b9` | 2026-04-25 | Add `asset_identifier` column to `bug` |
| `d1e2f3a4b5c6` | `c9a0b1d2e3f4` | 2026-04-25 | Add `program_type` and `tags` columns to `program` |

---

*Last updated: 2026-05-09*




---

<a name="file-10-docs-01-core-system-documentation-map-md"></a>

## File: docs/01_core_system/DOCUMENTATION_MAP.md

---

# Documentation Map & Directory Guide

## Document Metadata
- **Type:** Documentation Navigation Guide
- **Tags:** `docs-map`, `onboarding`, `directory`, `reference`
- **Relationships:** Indexes all files inside the `docs/` folder and root `README.md`.
- **Related Links:** [README](../README.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## 🗺️ Navigation Map

This document serves as the master index and directory guide for the Cypher platform documentation. It explains what each markdown file does, identifies which files are new, and highlights the **most valuable and frequently changing (variable) files** so any developer, researcher, or administrator can immediately understand the platform layout.

---

## 🌟 Most Valuable & Variable (Dynamic) Files
If you are new to the codebase or need to check active developments, focus on these files first. They represent the core logic and the parts of the system that change most frequently:

1.  **[docs/ROADMAP.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ROADMAP.md) (Highly Variable):** Tracks the implementation status of platform phases, current features, and future goals. This is updated with every release milestone.
2.  **[docs/ARCHITECTURE.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ARCHITECTURE.md) (Core Reference):** The master blueprint of the monorepo. It details code layers, state directories, dynamic loading flows, and library dependencies.
3.  **[docs/REPUTATION.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/REPUTATION.md) (Core Algorithms - *NEW*):** Contains the mathematical reputation equations, point systems, and streaks. Any change to reward rules requires updating this file.
4.  **[docs/AI_ML.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/AI_ML.md) (Core AI Logic - *NEW*):** Explains the NVIDIA NIM integrations and local ML classifier training processes.
5.  **[docs/API.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/API.md) (Highly Variable):** The complete listing of REST routes, JWT authorization guards, and error responses. Updated when endpoints are added or modified.

---

## 📂 Documentation Directory Breakdown

### 1. Core System Guides (Platform Internals)
These documents explain the operational and algorithmic mechanics of Cypher:

*   **[docs/ARCHITECTURE.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ARCHITECTURE.md):** 
    *   *Purpose:* High-level system blocks, folder layouts, and external service links.
    *   *Read this if:* You are setting up the codebase structure or adding new packages.
*   **[docs/UML.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/UML.md):** 
    *   *Purpose:* Visual diagrams including Entity-Relationship (ERD), Component layout, Use Cases, Activity pipelines, Communication maps, and Sequence diagrams.
    *   *Read this if:* You need a visual understanding of the data flows and database mappings.
*   **[docs/VPN.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/VPN.md):** 
    *   *Purpose:* VPN configuration details, WireGuard subnets, 5-phase connection security gates, and machine compliance checklist rules.
    *   *Read this if:* You are working on targeting networks or auditing secure connection logs.
*   **[docs/AI_ML.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/AI_ML.md) (*NEW*):** 
    *   *Purpose:* Guides on prompt sanitization, NIM models, local BERT/MLP training caches, ONNX face matches, and TF-IDF duplicate checkers.
    *   *Read this if:* You are adjusting classification models, adding LLMs, or debugging biometric logins.
*   **[docs/REPUTATION.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/REPUTATION.md) (*NEW*):** 
    *   *Purpose:* Gamification rules, researcher point formulas, multiplier modifiers, and company maturity star indexes.
    *   *Read this if:* You are modifying leaderboard scores, streak rules, or penalty points.
*   **[docs/DATABASE.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/DATABASE.md):** 
    *   *Purpose:* Relational database table schemas, state machines (for reports, program visibility, and transactions), and double-entry ledger designs.
    *   *Read this if:* You are creating Alembic migrations or mutating columns.
*   **[docs/API.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/API.md):** 
    *   *Purpose:* Complete REST API controller endpoints and Pydantic validator models.
    *   *Read this if:* You are integrating frontend routes with backend controllers.

---

### 2. Role-Based Manuals (User Journeys)
These manuals explain the platform workflows from the perspective of each specific user type:

*   **[docs/RESEARCHER.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/RESEARCHER.md) (*NEW*):** 
    *   *Purpose:* Guides on how researchers submit documents, pass face liveness KYC, apply to programs, download WireGuard files, submit bugs, and request payouts.
*   **[docs/ORGANIZATION.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ORGANIZATION.md) (*NEW*):** 
    *   *Purpose:* Instructions for companies to complete KYB vision scans, configure program rewards, fund escrow wallets, accept submissions, and trigger final payouts.
*   **[docs/TRIAGE.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/TRIAGE.md) (*NEW*):** 
    *   *Purpose:* Manual for triage staff to balance queues, inspect duplicate warning banners, select triage actions, and utilize AI remediations.
*   **[docs/ADMIN.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ADMIN.md) (*NEW*):** 
    *   *Purpose:* Manual for administrators to verify profiles, block accounts, trace audit logs, confirm payouts, and toggle NIM switches via the command center.

---

### 3. Developer References & Platform Conventions
Operational and contribution guidelines for team developers:

*   **[docs/SECURITY.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/SECURITY.md):** Security architectures, JWT algorithms, MFA methods, RBAC configurations, and field encryptions.
*   **[docs/TESTING.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/TESTING.md):** Instructions for running unit tests, integration assertions, and browser tests.
*   **[docs/DEPLOYMENT.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/DEPLOYMENT.md):** Environment files, migrations, port routing, and cloud deployment checklist rules.
*   **[docs/CONTRIBUTING.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/CONTRIBUTING.md):** Branch workflow patterns, code check rules, and commit message formats.
*   **[docs/TROUBLESHOOTING.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/TROUBLESHOOTING.md):** Fixes for database locks, seed data failures, Celery worker hangs, and CORS errors.
*   **[docs/GLOSSARY.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/GLOSSARY.md):** Dictionary explaining domain jargon (e.g. 3-way handshake, escrow down-payment, triage consensus, double-entry ledger).
*   **[docs/DECISIONS.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/DECISIONS.md):** Architecture Decision Records (ADRs) tracking design changes.
*   **[docs/CONVENTIONS.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/CONVENTIONS.md):** Coding styles, directory naming conventions, and file rule setups.
*   **[docs/CONTEXT.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/CONTEXT.md):** Scope definitions, target parameters, and initial project assumptions.
*   **[docs/ROADMAP.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ROADMAP.md):** Milestone checklists and feature planning stages.




---

<a name="file-11-docs-01-core-system-event-system-md"></a>

## File: docs/01_core_system/EVENT_SYSTEM.md

---

# WebSockets & Event System Architecture

## Document Metadata
- **Type:** Technical Event & Realtime Reference
- **Tags:** `websockets`, `events`, `pub-sub`, `redis`, `realtime`
- **Related Links:** [ARCHITECTURE.md](ARCHITECTURE.md), [WEBSOCKETS.md](../05_realtime_and_events/WEBSOCKETS.md)
- **Last Updated:** 2026-05-20

---

## 📡 1. Overview
The Cypher platform employs an event-driven real-time communication stack. It coordinates instant updates across dashboard queues, messaging threads, system alerts, and online statuses.

```mermaid
graph TD
    Client[Browser Client] <-->|WebSocket Connection| WS[FastAPI WebSocket Router]
    WS <-->|Pub/Sub Subscribe| Redis[Redis Broker / Channel Registry]
    Worker[Celery Task Worker] -->|Publish Event| Redis
    API[FastAPI REST Router] -->|Publish Event| Redis
```

---

## 🌐 2. Redis Pub/Sub Channels
Cypher partitions WebSocket message routing using dedicated Redis channel namespaces:

| Channel Pattern | Subscriber | Description |
|---|---|---|
| `user:{user_id}:notifications` | Targeted User | Delivers in-app alerts, KYC updates, and payout approvals. |
| `org:{org_id}:activity` | Org Members | Live feeds of researcher applications, report submits, and payment status updates. |
| `triage:queue` | Triage Staff | Feeds live report submissions and auto-assignment events directly to triage panels. |
| `report:{report_id}:chat` | Chat Participants | Real-time chat messages between researchers and org triage members. |
| `system:presence` | Triage / Admins | Real-time presence logs tracking active connections. |

---

## 📄 3. Event Types & Payload Schemas

### A. Notification Event
Delivered on `user:{user_id}:notifications`.
```json
{
  "event": "notification",
  "payload": {
    "id": "u48b29c0-1122-3344-5566-778899aabbcc",
    "title": "Report Accepted",
    "message": "Your report on SQL injection has been verified and accepted.",
    "type": "success",
    "timestamp": "2026-05-20T18:33:00Z"
  }
}
```

### B. Triage Queue Sync Event
Delivered on `triage:queue` when a report moves queues.
```json
{
  "event": "queue_update",
  "payload": {
    "report_id": "r77b39c0-2233-4455-6677-8899aabbccdd",
    "action": "ASSIGNED",
    "assigned_to": "staff_member_uuid",
    "severity": "CRITICAL",
    "timestamp": "2026-05-20T18:33:05Z"
  }
}
```

### C. Presence Event
Delivered on `system:presence` when a user connects/disconnects.
```json
{
  "event": "presence",
  "payload": {
    "user_id": "u12b29c0-9988-7766-5544-332211aabbcc",
    "status": "ONLINE",
    "role": "researcher",
    "timestamp": "2026-05-20T18:33:10Z"
  }
}
```

---

## ⚡ 4. Real-time Trigger Rules
The event engine fires updates automatically on the following database model mutations:

1.  **Report Submission:** Triggers an `event_triage_alert` to update the triage dashboard counters.
2.  **KYC Approval:** Pushes a high-priority system notification to the researcher to download WireGuard configurations.
3.  **Chat Thread Message:** Pushes message payloads to both the researcher and organization staff, bypassing database polls.
4.  **Escrow Payout Release:** Updates the researcher's wallet layout and the organization's debit ledger in real-time.




---

<a name="file-12-docs-01-core-system-glossary-md"></a>

## File: docs/01_core_system/GLOSSARY.md

---

# GLOSSARY.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `glossary`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> Domain-specific terms used throughout the codebase and documentation. Useful for new contributors unfamiliar with bug bounty platform conventions.

---

## Platform Roles

**Researcher**
A security professional who browses programs, submits vulnerability reports, and earns bounty payouts. Must complete identity KYC before becoming fully active on a program. Maps to `user.user_type = RESEARCHER` + a `researcher` profile row.

**Org Member**
An employee of an organization running a bug bounty program. Creates and manages programs, reviews researcher applications, and authorizes bounty payments. Maps to `user.user_type = ORG_MEMBER` + membership in an `organization`.

**Staff / Triage**
Platform employees who review incoming vulnerability reports and make triage decisions. Has access to the triage queue and AI analysis results. Maps to `user.user_type = STAFF` + a `staff` row with `staff_type = TRIAGE`.

**Admin**
Platform administrators who verify organizations, review researcher KYC, resolve disputes, and access audit logs. Maps to `user.user_type = ADMIN` + an `admin` row.

---

## Application & Onboarding

**3-Way Handshake**
The three-step process a researcher goes through to become active on a program:
1. Org selects the researcher (`application.status = SELECTED`)
2. Researcher accepts the selection (`status = ACCEPTED`)
3. Researcher signs the NDA → status moves toward `ACTIVE` after escrow is funded

Until all three steps complete, the researcher cannot submit reports.

**NDA (Non-Disclosure Agreement)**
A legal document the researcher must sign before accessing program details and VPN credentials. Stored at `program_researcher.nda_file_path`. Signing is tracked via `nda_status` (NOT_SENT → SENT → SIGNED).

**PENDING_ESCROW**
A `program_researcher.status` value indicating the researcher has signed the NDA but the organization has not yet funded the escrow. The researcher cannot submit reports until escrow is funded and status moves to `ACTIVE`.

**Escrow**
A held payment the organization deposits before a researcher begins testing. Funded via `POST /payments/hold-escrow`. Ensures the org can pay the bounty before the researcher does the work. Triggers the researcher's status to become `ACTIVE` and generates VPN credentials.

**Onboarding**
- **Researcher onboarding:** Multi-step wizard where a new researcher fills in skills, expertise areas, vulnerability types, technology preferences, and collaboration preferences. Sets `researcher.onboarding_completed = True`.
- **Org onboarding:** Organization fills in legal company name, billing contact, tax ID, and logo. Sets `organization.onboarding_completed = True`.

---

## Programs

**Program Status Lifecycle**
```
DRAFT → PUBLISHED → CLOSED → ARCHIVED
```
- `DRAFT`: being set up by org; not visible to researchers
- `PUBLISHED`: live and accepting applications/reports
- `CLOSED`: no new reports accepted; existing reports still processed
- `ARCHIVED`: fully inactive; historical record only

**Scope**
The list of assets (domains, IPs, mobile apps, APIs) that are in-scope or out-of-scope for testing. Defined per program via the `scope` table. Each entry has `asset_identifier` and `is_in_scope`.

**Reward Config**
Per-program bounty ranges by severity (LOW/MEDIUM/HIGH/CRITICAL). Stored in `program_reward_config` as min/max pairs per tier (e.g. `critical_bounty_min`, `critical_bounty_max`).

**Private Program**
A program with `visibility = PRIVATE`. Not listed publicly; researchers join only via direct invitation token.

---

## Reports & Bugs

**Vulnerability Report**
The top-level container for a researcher's submission. One report can contain multiple individual bugs. Status tracks the overall review lifecycle (DRAFT → SUBMITTED → IN_REVIEW → ACCEPTED/REJECTED/RESOLVED/DISPUTED).

**Bug**
An individual vulnerability within a report. Has its own severity, CVSS score, description, reproduction steps, and status (NEW → CONFIRMED → FIXED, etc.). Triage and bounty payouts operate at the bug level, not the report level.

**Severity**
Classification of a bug's impact: `NONE`, `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`. Researchers submit a `reported_severity`; triage staff set the `final_severity` which determines the bounty tier.

**CVSS Score**
Common Vulnerability Scoring System score (0.0–10.0). AI-suggested via keyword analysis in `finance_tasks.py`; staff can override. Stored as `final_cvss_score` on the `bug` row.

**Attachment**
A file (screenshot, proof-of-concept, video) uploaded alongside a report to support the bug claim. Stored under `uploads/attachments/`.

---

## Triage

**Triage**
The review process where staff (or AI) assess a submitted bug. Each bug gets one `triage` row containing the AI analysis and the staff's final decision.

**Triage Decision**
The staff's verdict on a bug: `ACCEPTED`, `REJECTED`, `DUPLICATE`, or `NEEDS_INFO`.

**AI Similarity Score**
A TF-IDF cosine similarity score (0.0–1.0) comparing a new bug's description against all existing confirmed bugs. Generated by Celery via `finance_tasks.py` using scikit-learn. Used to detect duplicate reports.

**AI Severity**
An AI-suggested severity level derived from CVSS keyword matching. Visible to triage staff as a starting point — always overridable.

**Duplicate**
A bug that matches an already-reported vulnerability (similarity above threshold). Triage staff mark these as `DUPLICATE`. Linked via the `similar_bug` table.

---

## Finance

**Double-Entry Ledger**
All financial movements are recorded as pairs of `ledger_entry` rows (one DEBIT, one CREDIT). Wallet balances are never stored directly — they are always computed as `SUM(CREDIT) - SUM(DEBIT)` for a wallet. Prevents balance corruption from partial writes.

**Platform Fee**
10% of every bounty payout (`PLATFORM_FEE_PERCENT = 10.0`). Deducted automatically. Researcher receives 90%; the platform keeps 10%.

**Down Payment**
A 20% advance payment an organization records against an accepted report (`POST /payments/down-payment`). Creates a `HELD` invoice. The remaining 80% is released via the final payment.

**Final Payment**
Releases the full bounty to the researcher's wallet for all confirmed bugs in an invoice (`POST /payments/final-payment`). Triggers Celery tasks for ledger entries and reputation recalculation.

**Invoice**
An aggregated billing document for a report/program interaction. Tracks total bug count, accepted bug count, total bounty, researcher share, and status (DRAFT → SENT → PAID).

**Withdrawal**
A researcher's request to move funds from their platform wallet to an external account (bank transfer or mobile wallet). Processed asynchronously by Celery. Status: PENDING → PROCESSING → COMPLETED/FAILED/CANCELLED.

---

## KYC (Know Your Customer)

**Researcher KYC**
Identity verification for researchers. Involves uploading ID front, ID back, and a live selfie. Processed by the `kyc_tasks.py` Celery pipeline (OCR + face match + cross-validation). Reviewed by admin before approval. Tracked in `kyc_verification_report`.

**Org KYC / KYB (Know Your Business)**
Document verification for organizations. Org uploads business registration documents. Gemini AI provides a preliminary `GOOD/MODERATE/BAD` score. Admin makes the final VERIFIED/REJECTED decision. Tracked in `verification_document`.

**OCR**
Optical Character Recognition. Used in the researcher KYC pipeline to extract fields (name, date of birth, ID number, nationality, expiry) from uploaded ID document images. Powered by EasyOCR when `KYC_ENABLE_REAL_OCR = true`.

**Face Match Confidence**
A percentage (0–100) indicating how closely the selfie matches the ID document photo. Must exceed `KYC_FACE_MATCH_THRESHOLD` (default 85.0) to pass automated review. Powered by face_recognition/DeepFace when real OCR is enabled.

---

## VPN & Testing Environment

**VPN Credentials**
Program access details used by researchers to test in-scope assets. In cypher-managed mode they are generated and stored on `program_researcher`; in org-managed mode they are uploaded and encrypted in `vpn_credential`.

**Testing Setup**
The sequence a researcher follows to activate their VPN session: provision credentials → confirm MFA → submit device compliance posture → connect session. Tracked via `vpn_session_log` and `vpn_device_compliance`.

**Device Compliance / Posture**
A check that the researcher's device meets security requirements before granting VPN access: antivirus up-to-date, OS patched, disk encryption enabled, firewall active. Result is Allow / Quarantine / Block.

**Anomaly Flag**
A rule triggered during VPN session analysis (e.g. connection outside business hours 08:00–20:00 UTC, or data transfer exceeding 1 GB). Stored as JSON in `vpn_session_log.anomaly_flags`.

---

## Auth & Security

**MFA (Multi-Factor Authentication)**
A second verification step after password login. Four methods: TOTP (authenticator app), Email OTP, SMS (Firebase phone auth), WhatsApp (Firebase phone auth). Email OTPs expire after 5 minutes. Phone-based methods use Firebase ID tokens with their own TTL. Five failed attempts trigger a 15-minute lockout.

**TOTP (Time-Based One-Time Password)**
A 6-digit code generated by an authenticator app (Google Authenticator, Authy) using a shared secret. The platform issues the secret via `POST /auth/enable-mfa` and verifies codes with `pyotp`.

**Refresh Token**
A 7-day token stored as an `httponly` cookie. Used to obtain a new access token without re-logging in (`POST /auth/refresh`). Invalidated on logout.

**Access Token**
A 30-minute JWT Bearer token sent in the `Authorization` header. Contains `{sub: user_id, exp: timestamp, type: "access"}`.

**Audit Log**
An append-only record of every sensitive action in the system (auth events, admin decisions, financial transactions). Written via `write_audit()` in `utils/audit.py`. Never modified after creation.

**Abuse Score**
A numeric counter on the `user` table tracking policy violations. Used for moderation decisions.

---

## Related

- [DATABASE.md](DATABASE.md) — full table schemas including all status enums
- [ARCHITECTURE.md](ARCHITECTURE.md) — how these concepts map to code layers
- [CONTEXT.md](CONTEXT.md) — business rules and decisions behind these concepts

---

*Last updated: 2026-05-09 — auto-generated by md-sync.*




---

<a name="file-13-docs-01-core-system-permissions-matrix-md"></a>

## File: docs/01_core_system/PERMISSIONS_MATRIX.md

---

# Role-Based Access Control (RBAC) & Permissions Matrix

## Document Metadata
- **Type:** Security Policy & Permissions Reference
- **Tags:** `security`, `rbac`, `roles`, `permissions`, `matrix`
- **Related Links:** [SECURITY.md](../04_security_and_vpn/SECURITY.md), [API.md](API.md)
- **Last Updated:** 2026-05-20

---

## 🔑 1. User Roles Overview

The Cypher platform implements a strict Role-Based Access Control (RBAC) hierarchy. There are four primary roles, each map to specific permissions and operations:

| Role Name | Database Key | Description |
|---|---|---|
| **Researcher** | `researcher` | External security analysts who discover and report vulnerabilities. |
| **Org Member** | `org_member` | Internal security or business staff of a registered bounty-running company. |
| **Triage Staff** | `staff` | Platform employees who review reports, screen duplicates, and adjust CVSS ratings. |
| **Platform Admin** | `admin` | Global administrative control over user locks, KYB/KYC documents, and wallet withdrawals. |

---

## 📊 2. Global Permissions Matrix

The table below outlines endpoint groups and the role permissions required to interact with them:

| Module / Endpoint Group | Researcher | Org Member | Triage Staff | Platform Admin |
|---|:---:|:---:|:---:|:---:|
| **KYC Submission** | 🟢 Write / View | ❌ Denied | ❌ Denied | 🟢 View All / Approve |
| **KYB Submission** | ❌ Denied | 🟢 Write / View | ❌ Denied | 🟢 View All / Approve |
| **Vulnerability Reports** | 🟢 Create / View Own | 🟢 View Approved | 🟢 View All / Edit | 🟢 View All / Edit |
| **Triage Queue** | ❌ Denied | ❌ Denied | 🟢 Full Access | 🟢 Full Access |
| **Program Creation** | ❌ Denied | 🟢 Full Access | ❌ Denied | 🟢 View All / Manage |
| **Escrow Authorization** | ❌ Denied | 🟢 Authorize | ❌ Denied | ❌ Denied |
| **VPN Sessions** | 🟢 Request / Peer | ❌ Denied | 🟢 View Logs | 🟢 Monitor / Terminate |
| **Withdrawal Approvals** | 🟢 Create Request | ❌ Denied | ❌ Denied | 🟢 Approve / Decline |
| **Redis Command Center** | ❌ Denied | ❌ Denied | ❌ Denied | 🟢 Full Control |
| **Audit Logs** | ❌ Denied | ❌ Denied | ❌ Denied | 🟢 View Only |

---

## 🏢 3. Sub-Role Hierarchies

### A. Organization Permissions Hierarchy
Within an organization scope, users have internal hierarchy tags:
1.  **Org Owner:** Full rights to add/invite members, remove members, launch programs, fund escrows, and authorize payouts.
2.  **Org Manager:** Can review reports, communicate in threads, and edit program draft details. Cannot execute escrow releases or remove members.

### B. Admin Hierarchy
1.  **Super Admin:** Can manage admin accounts, delete records, view plain audit tables, and edit systemic coefficients.
2.  **Triage Admin (Staff):** Can override NLP classifications, manage triage assignment weights, and resolve organization disputes.

---

## 🔒 4. Access Boundaries & Route Decoration

The FastAPI backend uses dependency injection to enforce role criteria. 

### A. Role Enforcement Decorators
In `cypher-backend/app/dependencies.py`, the following dependencies restrict route access:
*   `require_role("role_name")`: Validates that the active JWT possesses the exact role token.
*   `require_verified_user()`: Validates that the user's status is `ACTIVE` and they have completed KYC verification.

```python
# Example: Admin Command Center Route Guard
@router.post("/admin/redis/toggle-nim", dependencies=[Depends(require_role("admin"))])
async def toggle_nim_integration(enabled: bool, db: Session = Depends(get_db)):
    # Admin-only operations...
```

---

## 🚫 5. Account Suspension & Ban Flow
When an administrator bans or locks an account:
1.  The user's database status is switched to `SUSPENDED` or `BANNED`.
2.  Active JWT tokens are instantly blacklisted in Redis.
3.  Any open VPN sessions are immediately revoked at the WireGuard routing table level.




---

<a name="file-14-docs-01-core-system-system-flows-md"></a>

## File: docs/01_core_system/SYSTEM_FLOWS.md

---

# System Flows & Lifecycles Reference

## Document Metadata
- **Type:** Technical Flow Reference
- **Tags:** `flows`, `lifecycles`, `sequencing`, `diagrams`
- **Related Links:** [UML.md](UML.md), [DATABASE.md](DATABASE.md), [ARCHITECTURE.md](ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## 🧑‍💻 1. Researcher Lifecycle
The researcher lifecycle represents the stages a researcher moves through on the platform, from registration to active reporting.

```mermaid
graph TD
    A[1. Registration] --> B[2. Profile Onboarding]
    B --> C[3. KYC Verification Upload]
    C --> D{Admin KYC Review}
    D -->|Rejected| E[4a. Rejected - Request Corrections]
    E --> C
    D -->|Approved| F[4b. Verified - Status ACTIVE]
    F --> G[5. Browse Bounty Programs]
    G --> H[6. Apply to Program & Sign NDA]
    H --> I[7. VPN Session Access Granted]
    I --> J[8. Vulnerability Submission]
```

*   **Key Transitions:**
    *   `Profile Setup`: Researcher selects skills and wallet payout details.
    *   `KYC Phase`: Face liveness check and identification OCR upload.
    *   `NDA Phase`: Interactive browser signing block.

---

## 🏢 2. Organization Lifecycle
The stages an organization moves through, from registration to launching bounty programs.

```mermaid
graph TD
    A[1. Register Org & Account] --> B[2. Complete Profile & Invites]
    B --> C[3. KYB Verification Upload]
    C --> D{Admin Document Review}
    D -->|Rejected| E[4a. Fix Documents]
    E --> C
    D -->|Approved| F[4b. Verified - Status ACTIVE]
    F --> G[5. Fund Escrow Wallet]
    G --> H[6. Launch Public / Private Program]
    H --> I[7. Review Application Handshakes]
    I --> J[8. Review Submitted Triage Reports]
```

*   **Key Transitions:**
    *   `KYB verification`: Verification of commercial registration, tax cards, and utility bills.
    *   `Funding Escrow`: Deposition of target bounties into a double-entry ledger before starting public programs.

---

## 🐛 3. Report Lifecycle
The core flow of a submitted vulnerability report through validation, triage review, and payout.

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> SUBMITTED : Researcher submits report
    SUBMITTED --> AI_ANALYSIS : Async Celery analysis started
    AI_ANALYSIS --> IN_TRIAGE : Similarity & NIM evaluation completed
    IN_TRIAGE --> NEEDS_INFO : Triage staff requests proof-of-concept (PoC)
    NEEDS_INFO --> IN_TRIAGE : Researcher updates evidence
    IN_TRIAGE --> ACCEPTED : Triage staff confirms valid bug
    IN_TRIAGE --> REJECTED : Triage staff marks out-of-scope / invalid
    IN_TRIAGE --> DUPLICATE : Triage staff links duplicate report ID
    ACCEPTED --> PENDING_PAYMENT : Awaiting Org release authorization
    PENDING_PAYMENT --> PAID : Double-entry ledger debit & credit triggered
```

---

## 🔒 4. VPN Lifecycle
The secure access cycle for researchers accessing organization scopes via split-tunnel WireGuard connection portals.

```mermaid
sequenceDiagram
    autonumber
    actor Researcher
    participant ClientApp as Browser Client
    participant API as FastAPI Backend
    participant VPN as WireGuard Server
    participant Posture as Compliance Scanner

    Researcher ->> ClientApp: Request VPN Session
    ClientApp ->> API: Request Config (POST /vpn/session)
    API ->> API: Verify JWT & NDA Signed
    API ->> VPN: Generate WireGuard Profile
    VPN -->> API: Config File (.conf)
    API -->> ClientApp: Return config download
    Researcher ->> Posture: Run local device compliance scan
    Posture -->> API: Send report (Anti-virus, Disk Encryption, OS check)
    alt Compliant
        API ->> VPN: Activate peer config in routing table
        Researcher ->> VPN: Establish tunnel (handshake)
        Note over Researcher, VPN: VPN Session ACTIVE (limited routing)
    else Non-Compliant
        API -->> ClientApp: Alert non-compliance & lock routing
    end
```

---

## 💸 5. Payout Lifecycle
The multi-step financial flow that manages the platform double-entry escrow funds.

```mermaid
graph LR
    A[Escrow Funded] --> B[Report Accepted]
    B --> C{Org Payment Release}
    C -->|Yes| D[Transfer Escrow -> Wallet]
    C -->|No - Dispute| E[Triage Admin Intervention]
    E -->|Rule in favor of Researcher| D
    E -->|Rule in favor of Org| F[Release funds back to Org Escrow]
    D --> G[Researcher Requests Withdrawal]
    G --> H{Admin Final Signoff}
    H -->|Approve| I[Credit Ledger Payout / Execute Fiat-crypto Transfer]
```

---

## 🛡️ 6. Triage Lifecycle
The review queue process mapping out how staff handles submissions:

```mermaid
graph TD
    A[Report Submitted] --> B[Fetch Similar Bug Corpus]
    B --> C[Run TF-IDF Cosine Similarity checks]
    C --> D{Similarity > 80%?}
    D -->|Yes| E[Mark as DUPLICATE candidate]
    D -->|No| F[Run NVIDIA NIM Severity Estimator]
    F --> G[Generate AI CVSS Proposal]
    G --> H[Staff Review Dashboard Panel]
    H --> I{Staff Action}
    I -->|Accept| J[Accepted - Forward to Org]
    I -->|Reject| K[Rejected - Notify Researcher]
```




---

<a name="file-15-docs-01-core-system-uml-md"></a>

## File: docs/01_core_system/UML.md

---

# UML Diagrams

## Document Metadata
- **Type:** Architecture & System
- **Tags:** `documentation`, `uml`, `cypher`
- **Relationships:** Depends on platform context and complements architecture references.
- **Related Links:** [README](../README.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## Entity-Relationship Diagram (Core Tables)

The platform's main database domains and their relationships.

```mermaid
erDiagram
    USER {
        uuid user_id PK
        string email
        string password_hash
        string full_name
        string username
        enum user_type
        bool is_verified
        bool is_active
        bool mfa_enabled
        enum mfa_method
        bool phone_verified
    }
    RESEARCHER {
        uuid researcher_id PK
        uuid user_id FK
        string alias
        float reputation_score
        decimal total_earnings
    }
    STAFF {
        uuid staff_id PK
        uuid user_id FK
        enum staff_type
        string department
    }
    ADMIN {
        uuid admin_id PK
        uuid user_id FK
        enum admin_level
    }
    ORGANIZATION {
        uuid organization_id PK
        uuid owner_id FK
        string name
        enum verified_status
        bool onboarding_completed
    }
    ORGANIZATION_MEMBER {
        int member_id PK
        uuid organization_id FK
        uuid user_id FK
        bool is_owner
        bool is_active
    }
    PROGRAM {
        uuid program_id PK
        uuid org_id FK
        string title
        enum status
        enum visibility
        string program_type
        json tags
    }
    SCOPE {
        uuid scope_id PK
        uuid program_id FK
        string asset_type
        string asset_value
        bool is_in_scope
    }
    PROGRAM_REWARD_CONFIG {
        uuid program_id FK
        decimal critical_bounty_min
        decimal critical_bounty_max
        decimal high_bounty_min
        decimal high_bounty_max
        decimal medium_bounty_min
        decimal medium_bounty_max
        decimal low_bounty_min
        decimal low_bounty_max
    }
    APPLICATION {
        uuid application_id PK
        uuid program_id FK
        uuid researcher_id FK
        enum status
        text cover_letter
    }
    PROGRAM_RESEARCHER {
        uuid program_id FK
        uuid researcher_id FK
        enum nda_status
        enum status
        string vpn_username
        string vpn_password
        string assigned_ip_address
        string testing_totp_secret
        bool mfa_confirmed
    }
    VULNERABILITY_REPORT {
        uuid report_id PK
        uuid program_id FK
        uuid researcher_id FK
        string title
        enum status
    }
    BUG {
        uuid bug_id PK
        uuid report_id FK
        string title
        enum bug_type
        enum severity
        float cvss_score
        float final_cvss_score
        enum status
    }
    ATTACHMENT {
        uuid attachment_id PK
        uuid report_id FK
        uuid bug_id FK
        string file_path
    }
    TRIAGE {
        uuid triage_id PK
        uuid bug_id FK
        uuid triage_team_id FK
        float ai_similarity
        string ai_cvss
        enum ai_severity
        text ai_summary
        enum triage_decision
        enum review_status
    }
    TRIAGE_MESSAGE {
        uuid message_id PK
        uuid report_id FK
        uuid sender_id FK
        text content
        bool is_from_triage
        bool is_read
        datetime created_at
    }
    CYPHER_AI_VERIFICATION {
        uuid verification_id PK
        uuid bug_id FK
        uuid requested_by_staff_id FK
        uuid approved_by_admin_id FK
        enum status
        enum result
        text result_response_snippet
        datetime created_at
        datetime approved_at
        datetime completed_at
    }
    SIMILAR_BUG {
        uuid id PK
        uuid triage_id FK
        uuid similar_bug_id FK
        float similarity_score
        datetime created_at
    }
    WALLET {
        uuid wallet_id PK
        uuid user_id FK
        uuid organization_id FK
        decimal current_balance
    }
    LEDGER_ENTRY {
        uuid ledger_id PK
        uuid wallet_id FK
        enum entry_type
        decimal amount
        enum reference_type
        decimal balance_after
    }
    INVOICE {
        uuid invoice_id PK
        uuid program_id FK
        uuid organization_id FK
        uuid researcher_id FK
        uuid report_id FK
        decimal total_bounty_amount
        enum status
    }
    PAYMENT {
        uuid payment_id PK
        uuid invoice_id FK
        decimal amount
        enum payment_method
        enum status
    }
    BOUNTY_PAYOUT {
        uuid payout_id PK
        uuid bug_id FK
        uuid invoice_id FK
        uuid researcher_id FK
        decimal researcher_amount
        decimal platform_fee
    }
    WITHDRAWAL {
        uuid withdrawal_id PK
        uuid researcher_id FK
        decimal amount
        enum method
        enum status
    }
    KYC_VERIFICATION_REPORT {
        uuid report_id PK
        uuid user_id FK
        string id_front_path
        string id_back_path
        string selfie_path
        float face_match_confidence
        enum overall_status
    }
    VERIFICATION_DOCUMENT {
        uuid document_id PK
        uuid user_id FK
        enum document_type
        enum verification_status
        string ai_analysis_score
        text ai_analysis_feedback
    }
    REVIEW {
        uuid review_id PK
        uuid report_id FK
        uuid reviewer_user_id FK
        int rating
        enum review_type
        bool is_disputed
    }
    DISPUTE {
        uuid dispute_id PK
        uuid created_by_user_id FK
        uuid report_id FK
        uuid review_id FK
        enum status
        enum admin_verdict
    }
    AUDIT_LOG {
        uuid id PK
        uuid user_id FK
        string action
        string resource_type
        json old_payload
        json new_payload
    }

    USER ||--o| RESEARCHER : "is a"
    USER ||--o| STAFF : "is a"
    USER ||--o| ADMIN : "is a"
    USER ||--o{ ORGANIZATION_MEMBER : "belongs to"
    ORGANIZATION ||--o{ ORGANIZATION_MEMBER : "has"
    ORGANIZATION ||--o{ PROGRAM : "owns"
    PROGRAM ||--o{ SCOPE : "defines"
    PROGRAM ||--o| PROGRAM_REWARD_CONFIG : "configures"
    PROGRAM ||--o{ APPLICATION : "receives"
    RESEARCHER ||--o{ APPLICATION : "submits"
    APPLICATION ||--o| PROGRAM_RESEARCHER : "leads to"
    PROGRAM ||--o{ VULNERABILITY_REPORT : "contains"
    RESEARCHER ||--o{ VULNERABILITY_REPORT : "submits"
    VULNERABILITY_REPORT ||--o{ BUG : "has"
    VULNERABILITY_REPORT ||--o{ ATTACHMENT : "has"
    VULNERABILITY_REPORT ||--o{ TRIAGE_MESSAGE : "has"
    BUG ||--o| TRIAGE : "analyzed by"
    BUG ||--o{ CYPHER_AI_VERIFICATION : "verified by"
    TRIAGE ||--o{ SIMILAR_BUG : "links"
    WALLET ||--o{ LEDGER_ENTRY : "tracks"
    INVOICE ||--o{ PAYMENT : "paid via"
    INVOICE ||--o{ BOUNTY_PAYOUT : "distributes"
    BUG ||--o{ BOUNTY_PAYOUT : "earns"
    RESEARCHER ||--o{ WITHDRAWAL : "requests"
    USER ||--o{ KYC_VERIFICATION_REPORT : "submits"
    USER ||--o{ VERIFICATION_DOCUMENT : "uploads"
    USER ||--o{ REVIEW : "gives"
    USER ||--o{ DISPUTE : "raises"
```

---

## Component Diagram

Top-level component boundaries showing package layers and network connections.

```mermaid
graph TB
    subgraph Browser["Browser (SPA Client)"]
        React["React 19 + Vite"]
        Zustand["Zustand\n(auth / UI state)"]
        TQ["TanStack Query\n(server state)"]
        Axios["axios.js\n(JWT interceptor)"]
    end

    subgraph API["FastAPI (port 8000 Web Server)"]
        Routers["Routers\n(HTTP layer)"]
        Services["Services\n(business logic)"]
        Models["SQLAlchemy Models"]
        Deps["dependencies.py\n(get_current_user)"]
    end

    subgraph Workers["Celery Work Queue Processors"]
        EmailTask["email_tasks.py"]
        FinanceTask["finance_tasks.py"]
        KYCTask["kyc_tasks.py"]
        DocTask["doc_tasks.py"]
        AITask["ai_tasks.py"]
    end

    subgraph Storage["Data Stores"]
        PG[("PostgreSQL\n(primary store)")]
        Redis[("Redis\n(broker + results)")]
        FS["Local Filesystem\nuploads/"]
    end

    subgraph External["External Services"]
        Firebase["Firebase\n(Phone Auth)"]
        SMTP["SMTP\n(email)"]
        Gemini["Google Gemini AI\n(document analysis)"]
        NIM["NVIDIA NIM\n(vulnerability AI)"]
    end

    React --> Axios
    Axios -->|"HTTPS + JWT Bearer"| Routers
    Routers --> Deps
    Routers --> Services
    Services --> Models
    Models --> PG
    Services -->|"enqueue tasks"| Redis
    Redis --> Workers
    Workers --> PG
    Workers --> FS
    UI --> Firebase
    Workers --> SMTP
    DocTask --> Gemini
    AITask --> NIM
    FS -->|"StaticFiles /static"| API
```

---

## Use Case Diagram

System capabilities and operations partitioned by role constraints.

```mermaid
graph TD
    subgraph Roles["System Actors"]
        Researcher["Researcher"]
        Org["Org Member"]
        Triage["Triage Staff"]
        Admin["Admin / Super Admin"]
    end

    subgraph ResearcherActions["Researcher Operations"]
        UC_R1["Complete Profile / KYC Upload"]
        UC_R2["Apply to Program (NDA Setup)"]
        UC_R3["Access target via WireGuard VPN"]
        UC_R4["Submit Vulnerability Report (PDFs)"]
        UC_R5["Request Balance Withdrawal"]
    end

    subgraph OrgActions["Organization Operations"]
        UC_O1["Create Program / Configure Reward Matrix"]
        UC_O2["Approve Onboarding Handshake"]
        UC_O3["Hold Escrow Invoice Payment"]
        UC_O4["Authorize Final Bounty Payout"]
        UC_O5["Raise Rating Dispute"]
    end

    subgraph TriageActions["Triage Queue Operations"]
        UC_T1["Inspect Triage Queue"]
        UC_T2["Run similarity checks & AI summaries"]
        UC_T3["Override AI Severity / Accept report"]
        UC_T4["Request AI Remediation Suggestions"]
    end

    subgraph AdminActions["Administration Operations"]
        UC_A1["Approve Researcher KYC & Org KYB"]
        UC_A2["Manage user status & Ban spammers"]
        UC_A3["Resolve disputes"]
        UC_A4["Super Admin: Toggle NVIDIA NIM flags"]
    end

    Researcher --> UC_R1
    Researcher --> UC_R2
    Researcher --> UC_R3
    Researcher --> UC_R4
    Researcher --> UC_R5

    Org --> UC_O1
    Org --> UC_O2
    Org --> UC_O3
    Org --> UC_O4
    Org --> UC_O5

    Triage --> UC_T1
    Triage --> UC_T2
    Triage --> UC_T3
    Triage --> UC_T4

    Admin --> UC_A1
    Admin --> UC_A2
    Admin --> UC_A3
    Admin --> UC_A4
```

---

## Activity Diagram (Vulnerability Triage Pipeline)

Flowchart mapping report submission, duplicate checks, NLP, NVIDIA NIM consensus scoring, and triage review.

```mermaid
flowchart TD
    Start([Researcher Submits Report]) --> CheckTarget{Program Active?}
    CheckTarget -->|No| RejectReport([Reject Submission])
    CheckTarget -->|Yes| InsertDB[Insert Vulnerability Report & Bug records]
    
    InsertDB --> EnqueueCelery[Enqueue Celery ai_tasks.analyze_report_ai]
    EnqueueCelery --> RunTFIDF[Run local TF-IDF similarity match vs accepted program bugs]
    
    RunTFIDF --> CheckSimilarity{Similarity Score > 0.80?}
    CheckSimilarity -->|Yes| FlagDuplicate[Link bugs via Similar_Bug records & Flag as Duplicate]
    CheckSimilarity -->|No| ProceedTriage[Proceed with Scoring]
    FlagDuplicate --> ProceedTriage
    
    ProceedTriage --> CheckNIMToggle{Redis nim_enabled?}
    
    CheckNIMToggle -->|Yes| NIMCall[Call meta/llama-3.3-70b-instruct for CVSS / Severity]
    CheckNIMToggle -->|No| LocalNLP[Call local BERT embedder & MLPClassifier]
    
    NIMCall --> ReconcileCVSS[Reconcile CVSS score into Severity Tier]
    LocalNLP --> ReconcileCVSS
    
    ReconcileCVSS --> WriteTriage[Write Triage Record & Update Bug status to IN_TRIAGE]
    
    WriteTriage --> StaffReview{Triage Staff Decision}
    
    StaffReview -->|Reject / Duplicate| MarkRejected[Update bug status to REJECTED / DUPLICATE]
    StaffReview -->|Needs Info| MarkNeedsInfo[Update bug status to NEEDS_INFO & notify researcher]
    StaffReview -->|Accept| MarkAccepted[Update bug status to ACCEPTED & notify Organization]
    
    MarkAccepted --> OrgConfirm{Organization Accept & Pay?}
    OrgConfirm -->|Yes| Payout[Debit Org / Credit Researcher via Ledger]
    OrgConfirm -->|No - Dispute| DisputeResolve[Admin reviews dispute and issues final verdict]
```

---

## Communication Diagram

System component linkages and chronological messaging path routing.

```mermaid
graph TD
    ResearcherClient["1: Researcher Client"]
    FastAPIApp["2: FastAPI Web Server"]
    PostgresDB[("3: PostgreSQL DB")]
    RedisQueue[("4: Redis Message Broker")]
    CeleryWorker["5: Celery Task Worker"]
    NIMApi["6: NVIDIA NIM API"]
    StaffClient["7: Triage Staff Client"]

    ResearcherClient -->|1. Submit Report POST /reports| FastAPIApp
    FastAPIApp -->|2. Query user/program context| PostgresDB
    FastAPIApp -->|3. Save report and bugs| PostgresDB
    FastAPIApp -->|4. Push analyze job to queue| RedisQueue
    RedisQueue -->|5. Deliver job payload| CeleryWorker
    CeleryWorker -->|6. Check duplicate corpus| PostgresDB
    CeleryWorker -->|7. Query CVSS/Severity analysis| NIMApi
    CeleryWorker -->|8. Record triage result| PostgresDB
    StaffClient -->|9. Pull triage queue GET /triage| FastAPIApp
    FastAPIApp -->|10. Read triage annotations| PostgresDB
```

---

## Sequence Diagram — Researcher Submits Vulnerability Report

```mermaid
sequenceDiagram
    participant R as Researcher (Browser)
    participant API as FastAPI
    participant DB as PostgreSQL
    participant Q as Redis (Celery)
    participant W as Celery Worker

    R->>API: POST /reports (JWT Bearer)
    API->>API: get_current_user → validate JWT
    API->>DB: load user, check ACTIVE status in program
    API->>DB: INSERT vulnerability_report + bug rows
    API->>DB: INSERT attachments (if any)
    API->>Q: enqueue analyze_report task
    API-->>R: 210 Created {report_id}

    Note over Q,W: Async (seconds later)
    W->>DB: load report + all bugs
    W->>W: TF-IDF similarity vs existing bugs
    W->>W: CVSS keyword scoring
    W->>DB: INSERT triage record (ai_severity, ai_similarity_score)
    W->>DB: INSERT similar_bug links (if duplicates found)
    Note over DB: Report now visible in triage queue
```

---

## Sequence Diagram — Researcher KYC Verification

```mermaid
sequenceDiagram
    participant R as Researcher (Browser)
    participant API as FastAPI
    participant DB as PostgreSQL
    participant Q as Redis (Celery)
    participant W as Celery Worker
    participant Admin as Admin (Browser)

    R->>API: POST /kyc/verify (base64 selfie)
    API->>DB: INSERT kyc_verification_report (status=PROCESSING)
    API->>Q: enqueue process_kyc_report task
    API-->>R: 201 Created

    Note over Q,W: Async
    W->>W: ocr_service — extract ID fields (EasyOCR)
    W->>W: face_service — face match confidence
    W->>W: kyc_service.validate_kyc_data — cross-validate vs profile
    W->>DB: UPDATE kyc_verification_report (status=PENDING_ADMIN_REVIEW, results)

    R->>API: GET /kyc/me/status
    API-->>R: {status: "PENDING_ADMIN_REVIEW"}

    Admin->>API: PATCH /kyc/admin/{report_id}/review
    API->>DB: UPDATE kyc_verification_report (status=APPROVED or REJECTED)
    API-->>Admin: 200 OK
```

---

## Sequence Diagram — Escrow Payment & Program Start

```mermaid
sequenceDiagram
    participant Org as Org Member (Browser)
    participant API as FastAPI
    participant Bank as Mock Bank API
    participant DB as PostgreSQL
    participant R as Researcher (Browser)

    Note over DB: Researcher status = PENDING_ESCROW after NDA signed
    Org->>API: GET /payments/pending-escrows
    API-->>Org: [{invoice_id, researcher, amount}]

    Org->>API: POST /payments/hold-escrow {invoice_id, card details}
    API->>API: Luhn validation + Mastercard check
    API->>Bank: Authorize escrow hold
    Bank-->>API: success + hold reference
    API->>DB: INSERT payment (status=HELD)
    API->>DB: UPDATE invoice (status=SENT)
    API->>DB: CREDIT org wallet via ledger_entry
    API->>DB: UPDATE program_researcher.status = ACTIVE
    API->>DB: Set vpn_username + assigned_ip_address
    API-->>Org: {hold_reference, amount}

    Note over API: Email sent to researcher
    R->>API: [can now submit reports]
```

---

## Sequence Diagram — Face ID MFA Setup & Login

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant API as FastAPI
    participant DB as PostgreSQL
    participant FS as Filesystem
    participant Face as face_service (ONNX)

    Note over U,API: ── Setup Flow ──
    U->>API: POST /auth/enable-mfa/face (JWT Bearer)
    API->>DB: load user + kyc_verification_report (selfie_path)
    API->>DB: UPDATE user.mfa_method = FACE_ID, mfa_enabled = true
    API-->>U: 200 OK {message: "Face ID MFA enabled"}

    Note over U,API: ── Login Flow ──
    U->>API: POST /auth/login {email, password}
    API->>DB: verify credentials, load user
    API->>DB: INSERT session_token (short-lived, mfa_pending=true)
    API-->>U: 200 {session_token, mfa_required: true, mfa_method: "FACE_ID"}

    U->>API: POST /auth/send-mfa-code {session_token}
    API-->>U: 200 {message: "Capture your face to continue"}

    U->>API: GET /auth/face-mfa/selfie (session_token)
    API->>DB: resolve user from session_token
    API->>DB: load kyc_verification_report.selfie_path
    API-->>U: 200 {has_reference: true}

    Note over U: User opens camera, captures live frame
    U->>API: POST /auth/login/2fa {session_token, face_image (base64)}
    API->>FS: save temporary live frame to uploads/
    API->>Face: compare_faces(ref_path=selfie_path, live_path=tmp_path)
    Face->>Face: YuNet detect → landmarks → SFace embed → cosine similarity
    Face-->>API: score (0–100)
    API->>FS: delete temporary live frame
    alt score >= FACE_MFA_THRESHOLD (60)
        API->>DB: DELETE session_token
        API->>DB: UPDATE user.last_login
        API-->>U: 200 {access_token, token_type: "bearer"}
    else score < threshold
        API->>DB: increment mfa_otp_attempts (lockout after 5)
        API-->>U: 401 {detail: "Face match failed"}
    end
```

---

## Sequence Diagram — NVIDIA NIM AI Vulnerability Analysis

```mermaid
sequenceDiagram
    participant R as Researcher (Browser)
    participant API as FastAPI
    participant DB as PostgreSQL
    participant Q as Redis (Celery)
    participant W as Celery Worker
    participant NIM as NVIDIA NIM API
    participant Triage as Triage Staff (Browser)

    Note over R,API: ── Report Submission & AI Analysis ──
    R->>API: POST /reports (bug details)
    API->>DB: INSERT vulnerability_report + bug rows
    API->>Q: enqueue ai_tasks.analyze_report_ai(report_id)
    API-->>R: 201 Created {report_id}

    Note over Q,W: Async Celery task
    W->>DB: load report + bugs
    W->>W: TF-IDF similarity check vs existing bug corpus
    W->>DB: INSERT similar_bug links (similarity_score)
    W->>W: nvidia_nim_service._sanitize(bug description)
    W->>NIM: POST /chat/completions (meta/llama-3.3-70b-instruct)\nanalyze_vulnerability(bug_type, description, cwe)
    Note over NIM: Retry up to 3x with exponential backoff\n30s timeout per attempt
    NIM-->>W: {severity, cvss_estimate, attack_vector, impact, reasoning, confidence}
    W->>W: _validate_vuln_response() — clamp + type-check
    W->>DB: UPDATE triage (ai_severity, ai_cvss, ai_similarity, ai_summary)
    W->>DB: UPDATE bug.status → IN_TRIAGE
    Note over DB: Bug appears in triage queue with AI annotations

    Note over Triage,API: ── Triage Reviews Report ──
    Triage->>API: GET /triage/{report_id}/executive-summary
    API->>DB: load report + all bugs summary text
    API->>NIM: generate_executive_summary(title, bugs_summary)\n(meta/llama-3.2-3b-instruct)
    NIM-->>API: 3-5 sentence business-level summary
    API-->>Triage: {summary}

    Triage->>API: GET /triage/bugs/{bug_id}/remediation
    API->>DB: load bug (type, description, cwe, code_context)
    API->>NIM: suggest_remediation(bug_type, description, cwe)\n(meta/llama-3.1-405b-instruct)
    NIM-->>API: numbered remediation guide + code snippet
    API-->>Triage: {remediation}

    Note over Triage,API: ── AI Verification Request ──
    Triage->>API: POST /triage/bugs/{bug_id}/ai-verify
    API->>DB: INSERT cypher_ai_verification (status=PENDING_ADMIN_APPROVAL)
    API-->>Triage: 202 Accepted

    Note over API: Admin approves → status=RUNNING
    W->>NIM: Re-analyze with full context (deepseek-r1)
    NIM-->>W: detailed verification result
    W->>DB: UPDATE cypher_ai_verification (status=COMPLETED, result, snippet)
```

---

## Sequence Diagram — VPN Secure Testing Session (5 Phases)

```mermaid
sequenceDiagram
    participant R as Researcher (Browser)
    participant API as FastAPI
    participant DB as PostgreSQL
    participant VPN as vpn_service
    participant Admin as Admin (Browser)

    Note over R,API: ── Phase 1: Provision VPN Credentials ──
    R->>API: POST /programs/{id}/testing/setup (JWT Bearer)
    API->>API: G5 gate — check user.is_verified (KYC required)
    API->>DB: load program_researcher (status=ACTIVE)
    API->>VPN: generate_vpn_credentials(researcher_id, program_id, used_ips)
    VPN-->>API: {vpn_username, assigned_ip_address}
    API->>VPN: generate_totp_secret()
    VPN-->>API: testing_totp_secret
    API->>DB: UPDATE program_researcher (vpn_username, vpn_password,\nassigned_ip_address, testing_totp_secret, mfa_confirmed=false)
    API-->>R: 200 {provisioned: 1}

    R->>API: GET /programs/{id}/testing/credentials
    API->>VPN: generate_wireguard_config(assigned_ip, role, program_allowed_ips)
    API->>VPN: get_totp_uri(secret, username, program_title)
    API-->>R: {vpn_username, vpn_password, vpn_config (.conf),\ntotp_uri, mfa_confirmed: false}

    Note over R,API: ── Phase 2: MFA Confirmation ──
    Note over R: Researcher scans totp_uri in authenticator app
    R->>API: POST /programs/{id}/testing/confirm-mfa {otp_code}
    API->>VPN: verify_totp(testing_totp_secret, otp_code)
    VPN-->>API: valid / invalid
    API->>DB: UPDATE program_researcher.mfa_confirmed = true
    API-->>R: 200 {mfa_confirmed: true}

    Note over R,API: ── Phase 3: Device Compliance Posture ──
    R->>API: POST /programs/{id}/testing/compliance\n{antivirus, os_patch, disk_encryption, firewall}
    API->>VPN: evaluate_device_compliance(posture_dict)
    VPN-->>API: {compliant, failed_checks, remediation: Allow/Quarantine/Block}
    API->>DB: UPSERT vpn_device_compliance (result, evaluated_at)
    alt remediation == Block
        API-->>R: 403 Device blocked — non-compliant
    else Allow or Quarantine
        API-->>R: 200 {compliant, remediation}
    end

    Note over Admin,API: ── Phase 4: RBAC Access Matrix (Admin) ──
    Admin->>API: GET /admin/vpn/rbac
    API->>VPN: ROLE_ALLOWED_IPS matrix (split-tunnel CIDRs per role)
    API-->>Admin: {access_matrix: [{role, allowed_ips, description}]}

    Note over R,API: ── Phase 5: Session Connect & Anomaly Detection ──
    R->>API: POST /programs/{id}/testing/session/connect {source_ip}
    API->>DB: check mfa_confirmed == true (Phase 2 gate)
    API->>DB: check compliance.remediation != Block (Phase 3 gate)
    API->>DB: load past sessions → known_ips, active_sessions
    API->>VPN: detect_anomalies(current_ip, time, known_ips, active_sessions)
    VPN-->>API: [] or [{rule, severity, detail}]
    API->>DB: close zombie sessions (disconnected_at = now)
    API->>DB: INSERT vpn_session_log (connected_at, source_ip,\nassigned_vpn_ip, anomaly_flags, mfa_verified)
    API-->>R: 200 {session_id, assigned_vpn_ip, anomalies}

    Note over R: Researcher performs testing over WireGuard tunnel

    R->>API: POST /programs/{id}/testing/session/disconnect\n{session_id, bytes_transferred}
    API->>DB: UPDATE vpn_session_log (disconnected_at, duration_seconds,\nbytes_transferred)
    API->>API: flag HIGH_DATA_TRANSFER anomaly if bytes >= 1 GB
    API->>DB: UPDATE anomaly_flags if triggered
    API-->>R: 200 {duration_seconds, bytes_transferred}
```

---

## State Diagram — Organization Verification

```mermaid
stateDiagram-v2
    [*] --> PENDING : organization created (register)

    PENDING --> SUBMITTED : owner completes onboarding\n+ submits verification documents\n(POST /orgs/{id}/documents)

    SUBMITTED --> VERIFIED : admin approves all documents\n(POST /admin/orgs/{id}/verify)\nNIM vision score = GOOD
    SUBMITTED --> REJECTED : admin rejects one or more documents\n(POST /admin/orgs/{id}/reject)\nNIM vision score = BAD

    REJECTED --> SUBMITTED : owner re-submits corrected documents

    VERIFIED --> [*] : org may publish programs
```

---

## State Diagram — Vulnerability Report States

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> SUBMITTED : researcher submits
    SUBMITTED --> IN_REVIEW : triage picks up
    IN_REVIEW --> ACCEPTED : triage accepts
    IN_REVIEW --> REJECTED : triage rejects
    IN_REVIEW --> NEEDS_INFO : more details needed
    IN_REVIEW --> DISPUTED : researcher disputes
    ACCEPTED --> RESOLVED : org pays bounty
    DISPUTED --> IN_REVIEW : admin reopens
```

---

## State Diagram — Program States

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PUBLISHED : org publishes
    PUBLISHED --> CLOSED : org closes
    CLOSED --> PUBLISHED : org reopens
    CLOSED --> ARCHIVED : permanent archive
```

---

## State Diagram — Application & Handshake States

```mermaid
stateDiagram-v2
    [*] --> PENDING : researcher applies
    PENDING --> SELECTED : org selects
    PENDING --> REJECTED : org rejects
    PENDING --> WITHDRAWN : researcher cancels
    SELECTED --> ACCEPTED : researcher accepts
    SELECTED --> WITHDRAWN : researcher declines
    ACCEPTED --> NDA_SIGNED : researcher signs NDA
    NDA_SIGNED --> PENDING_ESCROW : awaiting escrow funding
    PENDING_ESCROW --> ACTIVE : escrow payment hold authorized
    ACTIVE --> COMPLETED : engagement completed
    ACTIVE --> SUSPENDED : safety compliance violation
```




---

<a name="file-16-docs-02-platform-modules-admin-md"></a>

## File: docs/02_platform_modules/ADMIN.md

---

# Administrator Portal Manual

## Document Metadata
- **Type:** User & Workflow Manual
- **Tags:** `admin`, `super-admin`, `moderation`, `audit-logs`, `ai-management`, `finance`
- **Relationships:** Defines client page routes and backend capabilities for the Admin/Super Admin user roles.
- **Related Links:** [UML](UML.md), [AI_ML](AI_ML.md), [VPN](VPN.md), [REPUTATION](REPUTATION.md)
- **Last Updated:** 2026-05-20

---

## 1. KYC Onboarding & KYB Company Approvals

Administrators act as the final verification gate for researcher identities and company workspace registrations.

*   **Page Route:** `/admin/verifications`
*   **Verification Queues:**
    *   **Researcher KYC Reviews:**
        1.  The dashboard displays pending KYC verification reports.
        2.  Admins review government ID scans, selfie snapshots, and EasyOCR data side-by-side.
        3.  View YuNet/SFace ONNX matching scores (cosine distance).
        4.  **Action:** Click **Approve** to verify the researcher, enabling program applications and VPN access. Click **Reject** and provide a reason (e.g., "Blurry photo", "Name mismatch") to reset the researcher's onboarding wizard.
    *   **Organization KYB Reviews:**
        1.  Displays pending KYB verification documents.
        2.  Admins inspect company documents alongside the NVIDIA NIM Vision review score (`GOOD`, `MODERATE`, `BAD`).
        3.  **Action:** Click **Approve** to verify the company workspace, allowing them to fund escrows and publish private programs.

---

## 2. Platform Moderation & Safety Center

*   **Page Route:** `/admin/moderation`
*   **User Directory Lookup:** Admins search, filter, and inspect profiles for researchers, organization members, and staff.
*   **Safety Actions:**
    *   **Lock Accounts:** Toggle the `is_active` flag to instantly ban/unban users.
    *   **Abuse Score Tracking:** View safety violations in the `abuse_score` table. Admins can manually add abuse points or clear history flags.
    *   **Chained Audit Logs:** Inspect system-wide events in the `audit_log` table. Logs record timestamps, IP addresses, resources modified, and before/after payloads to ensure system integrity.

---

## 3. Financial Oversight & Withdrawal Processing

Administrators manage system payouts and monitor wallet balances.

*   **Page Route:** `/admin/finance`
*   **Withdrawal Processing:**
    *   Review pending researcher withdrawal requests.
    *   Once the transfer is executed (via bank wire or USDT crypto wallet), click **Approve Withdrawal**. This action marks the `WITHDRAWAL` status as `COMPLETED` and locks the transaction.
    *   If details are incorrect, click **Reject Withdrawal**. This action credits the researcher's wallet balance.
*   **Invoice & Ledger Audit:** Track system-wide invoices, payments, platform fees, and total escrow amounts currently held in organization wallets.

---

## 4. Super Admin settings & AI Controls

Super Administrators have access to global configuration panels to manage staff and control the platform's AI models.

*   **Page Route:** `/admin/command-center`
*   **Key Controls:**

```mermaid
graph TD
    A[Super Admin Dashboard] --> B[Redis AI Kill Switch]
    A --> C[Staff Load Alignments]
    A --> D[AI Verification Approval]
    
    B -->|Toggle 0| E[Disable NVIDIA NIM API Calls]
    B -->|Toggle 1| F[Enable NIM API Calls]
    
    D -->|Approve job| G[Run DeepSeek Verification Sandbox]
```

*   **Redis AI Kill-Switch:** Toggle the Redis key `platform:nim_enabled` to turn off LLM features in case of API latency issues or cost overruns.
*   **AI Verification Queue:** Approve and monitor automated verification jobs (`cypher_ai_verification`) that run DeepSeek models to analyze submitted bugs.
*   **Staff Load Management:** View assigned queues for triage staff, configure load-balancing rules, and adjust department scopes.

---

## 5. Dispute Resolution Center

*   **Page Route:** `/admin/disputes`
*   **Rating Disputes:** Review organization requests to dispute low rating stars. Admins evaluate chat history and decide whether to reinstate or delete the review.
*   **Triage Disputes:** Review cases where researchers dispute rejected findings, issuing final verdicts.




---

<a name="file-17-docs-02-platform-modules-communications-md"></a>

## File: docs/02_platform_modules/COMMUNICATIONS.md

---

# Communications — Messaging, Comments & Notification System

## Document Metadata
- **Type:** Module Reference
- **Tags:** `communications`, `chat`, `messaging`, `comments`, `notifications`
- **Related Links:** [NOTIFICATIONS.md](../05_realtime_and_events/NOTIFICATIONS.md), [WEBSOCKETS.md](../05_realtime_and_events/WEBSOCKETS.md)
- **Last Updated:** 2026-05-20

---

## 1. Communication Channels

```mermaid
graph TD
    RC[Report Comments] --> Thread[Threaded Discussion]
    IC[Internal Comments] --> Staff[Staff-Only Thread]
    Chat[Report Chat] --> WS[Real-Time WebSocket]
    Notif[System Notifications] --> Multi[Email + SMS + In-App]
```

---

## 2. Report Comments (Threaded)

Report threads allow structured conversation between researcher, org, and triage staff:

| Visibility | Participants | Use Case |
|---|---|---|
| **Public Thread** | Researcher + Org + Staff | Questions, clarifications, PoC updates |
| **Internal Thread** | Org + Staff only | Private review notes, hidden from researcher |

### Comment Schema
```json
{
  "id": "uuid",
  "report_id": "uuid",
  "author_id": "uuid",
  "author_role": "researcher",
  "content": "Updated PoC with video demonstrating the exploit.",
  "is_internal": false,
  "attachments": ["file-uuid-1"],
  "created_at": "2026-05-20T18:45:00Z",
  "edited_at": null
}
```

### Rules
- Comments support Markdown formatting
- Attachments follow same size/type rules as report attachments
- Editing allowed within 15 minutes of posting
- Deletion not allowed (soft-delete with `[Comment Removed]` placeholder)

---

## 3. Secure Messaging Rules

| Rule | Description |
|---|---|
| **No PII Sharing** | System warns if message contains patterns matching emails, phone numbers |
| **No External Links** | Links to external sites are flagged (allowed only in PoC context) |
| **Rate Limiting** | Max 30 messages per hour per user per report thread |
| **Content Filtering** | Basic profanity filter on public threads |
| **Audit Trail** | All messages logged in audit_logs table |

---

## 4. Notification Triggers from Communications

| Event | Notification Channels |
|---|---|
| New comment on your report | In-app + Email |
| Reply to your comment | In-app |
| Internal note added (staff) | In-app (staff only) |
| Researcher needs more info (staff request) | In-app + Email |
| Report status changed | In-app + Email |

---

## 5. Read/Unread Tracking

| Field | Description |
|---|---|
| `notification_id` | UUID of the notification |
| `user_id` | Target user |
| `read` | Boolean — false by default |
| `read_at` | Timestamp when user opened/clicked |

### API Endpoints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/notifications` | List notifications (paginated, newest first) |
| `GET` | `/notifications/unread/count` | Get unread count for badge |
| `PATCH` | `/notifications/{id}/read` | Mark single notification as read |
| `PATCH` | `/notifications/read-all` | Mark all notifications as read |

---

## 6. Email Templates

| Template | Trigger | Variables |
|---|---|---|
| `report_submitted` | New report submitted | `{researcher_name, report_title, program_name}` |
| `report_status_changed` | Status transition | `{report_title, old_status, new_status}` |
| `kyc_approved` | Admin approves KYC | `{user_name}` |
| `payout_completed` | Bounty credited | `{amount, report_title}` |
| `password_reset` | Reset requested | `{reset_link, expiry}` |
| `mfa_code` | MFA verification | `{code, expiry_minutes}` |




---

<a name="file-18-docs-02-platform-modules-dashboard-analytics-md"></a>

## File: docs/02_platform_modules/DASHBOARD_ANALYTICS.md

---

# Unified Dashboard, Analytics & Data Science Manual

## Document Metadata
- **Type:** Analytics, Product Intelligence & UX Specification
- **Tags:** `dashboard`, `analytics`, `data-science`, `researcher`, `organization`, `triage`, `admin`, `command-center`
- **Relationships:** Defines the shared dashboard layer used across all role-based portals, plus the all-in-one Admin Command Center.
- **Related Links:** [RESEARCHER.md](RESEARCHER.md), [ORGANIZATION.md](ORGANIZATION.md), [TRIAGE.md](TRIAGE.md), [ADMIN.md](ADMIN.md), [AI_PIPELINES.md](../03_ai_and_automation/AI_PIPELINES.md), [KPIS.md](../07_business_and_operations/KPIS.md)
- **Last Updated:** 2026-05-20

---

## 1. Purpose

This document defines one unified analytics and dashboard strategy for the Cypher platform.

The goal is to make the data understandable and actionable for:

*   **Researchers** who need to track performance, earnings, reputation, and program progress.
*   **Organizations** who need to track security posture, program health, payouts, and response speed.
*   **Triage Staff** who need to manage queue pressure, SLA risk, duplicates, and AI-assisted review quality.
*   **Administrators** who need a full operational command center covering safety, finance, AI, staff load, compliance, and platform health.

This file is the single source of truth for how **data analysis**, **data science**, and **dashboard UX** should work together.

---

## 2. Core Design Principle

Every dashboard in Cypher should answer four questions:

1.  **What is happening now?**
2.  **Why is it happening?**
3.  **What is likely to happen next?**
4.  **What action should the user take?**

That means each role dashboard should combine:

*   **Operational Metrics:** counts, statuses, queues, balances, approval states.
*   **Analytical Metrics:** trends, averages, ratios, conversion rates, distributions.
*   **Data Science Insights:** predictions, anomaly detection, similarity detection, confidence scores, ranking logic.
*   **Action Triggers:** links, approvals, escalation buttons, filters, alerts, and recommended next steps.

---

## 3. Shared Dashboard Architecture

```mermaid
graph TD
    A[PostgreSQL Core Data] --> B[Analytics Views / Aggregations]
    A --> C[Operational APIs]
    A --> D[ML Feature Builders]

    D --> E[Prediction Services]
    E --> F[Severity / Duplicate / Confidence Scores]

    B --> G[Role Dashboards]
    C --> G
    F --> G

    G --> H[Researcher Dashboard]
    G --> I[Organization Dashboard]
    G --> J[Triage Dashboard]
    G --> K[Admin Command Center]
```

### Shared Input Data

*   User and role records
*   KYC and KYB verification records
*   Program applications and activation states
*   Reports, duplicates, severity outcomes, and payout states
*   AI pipeline outputs and confidence values
*   Wallet, escrow, fees, and withdrawal ledgers
*   Notifications, disputes, moderation actions, and audit logs
*   VPN provisioning and compliance states

### Shared Dashboard Capabilities

*   Global date range filters
*   Saved views by role
*   Drill-down from KPI card to table view
*   Trend lines over daily, weekly, monthly windows
*   Export to CSV or PDF for authorized roles
*   Realtime counters for queues, incidents, and urgent approvals

---

## 4. Data Analysis Layer

The analytics layer should calculate consistent platform metrics rather than letting each page invent its own logic.

### Common KPI Types

*   **Volume Metrics:** total reports, active programs, queued reviews, withdrawals, disputes.
*   **Velocity Metrics:** average time to first response, triage completion time, payout completion time, KYB/KYC approval time.
*   **Quality Metrics:** accepted rate, false-positive rate, duplicate rate, SLA compliance rate, AI-human agreement rate.
*   **Financial Metrics:** escrow held, payouts released, fees earned, withdrawal volume, average bounty by severity.
*   **Trust Metrics:** reputation growth, verification completion, dispute frequency, abuse score movement.

### Common Aggregation Windows

*   Last 24 hours
*   Last 7 days
*   Last 30 days
*   Current quarter
*   All time

### Core Comparative Views

*   Current period vs previous period
*   Program vs platform average
*   Team member vs team average
*   AI recommendation vs final human decision

---

## 5. Data Science Layer

Cypher should not stop at descriptive analytics. The dashboard layer should expose practical data science outputs that help users act faster and better.

### Data Science Use Cases

*   **Severity Prediction:** predict likely final severity from report content and metadata.
*   **Duplicate Detection:** highlight similar historical reports using embedding and TF-IDF similarity.
*   **Confidence Scoring:** estimate whether the AI decision is reliable enough for auto-routing or requires human review.
*   **Abuse / Fraud Monitoring:** flag suspicious submission patterns, rating abuse, fake identities, or payout anomalies.
*   **Queue Forecasting:** estimate triage congestion and SLA breach risk.
*   **Researcher Ranking:** rank researchers using acceptance quality, impact, consistency, and trust.
*   **Organization Maturity Scoring:** estimate org responsiveness, remediation discipline, and payout fairness.

### Rules for Showing Data Science Outputs

*   Never show a prediction without also showing a confidence score.
*   Never replace the human final decision for high-risk workflows.
*   Every model output should include a reason summary or feature explanation when possible.
*   Admin and triage users should be able to compare AI output with final human outcome.
*   Low-confidence outputs should trigger review workflows, not silent automation.

---

## 6. Researcher Dashboard

*   **Primary Route:** `/researcher/dashboard`
*   **Goal:** help researchers understand progress, quality, earnings, and next opportunities.

### Main Dashboard Cards

*   Total submitted reports
*   Accepted reports
*   Duplicate reports
*   Current reputation score
*   Wallet balance
*   Pending payouts
*   Active program slots
*   VPN-enabled private programs

### Charts and Views

*   Report outcomes by month
*   Earnings by month and severity
*   Acceptance rate trend
*   Reputation trend over time
*   Program application pipeline:
    *   Applied
    *   Selected
    *   NDA pending
    *   Escrow pending
    *   Active

### Data Science Panels

*   Personal performance benchmark against platform average
*   Predicted report quality signals before final submission
*   Skill area insights:
    *   web
    *   api
    *   mobile
    *   network
*   Recommended programs based on past accepted report categories

### Required Actions

*   Complete KYC
*   Fix reports in `NEEDS_INFO`
*   Claim pending payout steps
*   Finish VPN compliance steps

---

## 7. Organization Dashboard

*   **Primary Route:** `/org/dashboard`
*   **Goal:** help organizations understand security program performance, triage efficiency, cost, and remediation effectiveness.

### Main Dashboard Cards

*   Total active programs
*   Open reports
*   Accepted vulnerabilities
*   Average time to triage
*   Average time to payout
*   Escrow balance
*   Total paid bounties
*   Organization rating / maturity score

### Charts and Views

*   Reports by severity over time
*   Report source by program
*   Mean time to acknowledge and resolve
*   Payout spend by month
*   Scope hotspot analysis by asset or domain

### Data Science Panels

*   Vulnerability trend forecast by asset type
*   Recurring weakness categories by CWE cluster
*   AI-generated remediation theme summary
*   Program health score based on:
    *   response speed
    *   payout fairness
    *   dispute frequency
    *   researcher retention

### Required Actions

*   Approve pending reports
*   Release payout on accepted findings
*   Review repeated vulnerable assets
*   Rebalance reward ranges if severity mix changes

---

## 8. Triage Dashboard

*   **Primary Route:** `/triage/dashboard`
*   **Goal:** help triage teams control queue pressure, validate decisions, and use AI safely.

### Main Dashboard Cards

*   Reports waiting in queue
*   Reports near SLA breach
*   Average triage time
*   Duplicate suspicion count
*   AI-human agreement rate
*   Rejected report count
*   Needs-info backlog
*   Staff workload distribution

### Charts and Views

*   Queue inflow vs resolved volume
*   Severity distribution by week
*   Duplicate rate by vulnerability class
*   SLA breach trend
*   Staff assignment load map

### Data Science Panels

*   Duplicate clustering and nearest-match candidates
*   Severity confidence heatmap
*   Escalation recommendations for low-confidence reports
*   Forecasted queue overload risk for next 24 to 72 hours

### Required Actions

*   Reassign overloaded reviewers
*   Prioritize critical and high-confidence findings
*   Manually review low-confidence AI verdicts
*   Investigate unusual duplicate clusters

---

## 9. Admin Command Center

*   **Primary Route:** `/admin/command-center`
*   **Goal:** provide one all-in-one control room for platform intelligence, operations, safety, finance, AI, and governance.

This is the highest-privilege dashboard in the platform and should merge data from every role.

### Main Command Center Cards

*   Total platform users by role
*   Pending KYC and KYB reviews
*   Open moderation cases
*   Active disputes
*   Triage queue pressure
*   AI system status
*   Total escrow held
*   Pending withdrawals
*   VPN active sessions
*   Critical alerts

### Core Command Center Sections

#### A. Platform Operations

*   Daily active researchers
*   Daily active organizations
*   New registrations
*   Verification funnel completion
*   Role-based activity heatmap

#### B. Security & Safety

*   Abuse score spikes
*   Banned or locked accounts
*   VPN access anomalies
*   Suspicious login patterns
*   Audit log anomaly alerts

#### C. AI & Automation

*   NVIDIA NIM availability
*   Gemini fallback usage rate
*   AI confidence distribution
*   Human override rate
*   Verification job queue depth
*   Kill-switch state: `platform:nim_enabled`

#### D. Finance & Escrow

*   Escrow currently held
*   Released payouts
*   Withdrawal pending total
*   Fee revenue trend
*   Failed payment or reconciliation anomalies

#### E. Triage & Program Health

*   Queue backlog by severity
*   Team load balance map
*   Program acceptance and rejection rates
*   Duplicate pressure index
*   Program-level risk hotspots

#### F. Executive Intelligence

*   Platform-wide KPI summary
*   Top researchers by validated impact
*   Top organizations by maturity score
*   Revenue and payout trend summary
*   Critical decisions requiring admin action today

### Admin Action Controls

*   Approve or reject KYC and KYB cases
*   Lock or unlock accounts
*   Approve AI verification jobs
*   Toggle AI kill-switch
*   Reassign staff queues
*   Approve or reject withdrawals
*   Open dispute review
*   Drill into audit logs and raw evidence

---

## 10. Recommended Dashboard Widgets

Every role dashboard should be built from reusable widgets.

### Standard Widget Types

*   KPI summary cards
*   Time-series line charts
*   Severity or status stacked bars
*   Donut charts for outcome distributions
*   Leaderboards and ranked tables
*   Heatmaps for workload or risk
*   Alert banners for urgent actions
*   AI insight cards with confidence and explanation
*   Drill-down tables with sorting and filters

### Widget Rules

*   Top row should answer current state.
*   Middle sections should explain trends and causes.
*   Bottom sections should list detailed records and actions.
*   Every visualization must map clearly to a business decision.
*   Avoid decorative charts with no operational action.

---

## 11. Access Control Rules

Not every role should see every metric.

| Dashboard Area | Researcher | Organization | Triage | Admin |
|---|---|---|---|---|
| Personal performance | Yes | No | No | Yes |
| Program health | Limited | Yes | Yes | Yes |
| Triage queue internals | No | Limited | Yes | Yes |
| AI confidence internals | No | Limited | Yes | Yes |
| Financial ledger totals | Personal only | Org only | No | Yes |
| Moderation and abuse analytics | No | No | Limited | Yes |
| Global platform analytics | No | No | Limited | Yes |

---

## 12. Data Quality Requirements

Bad analytics will damage trust faster than missing analytics.

### Required Rules

*   KPI definitions must be consistent across frontend and backend.
*   Every chart should state the date range and aggregation unit.
*   Late-arriving async task data must be labeled as delayed if needed.
*   Real-time counters should degrade gracefully when Redis or workers are unavailable.
*   AI metrics must distinguish between:
    *   predicted
    *   approved
    *   overridden
    *   failed

---

## 13. Suggested Backend Analytics Endpoints

These are recommended API patterns for a clean dashboard system.

*   `GET /analytics/researcher/overview`
*   `GET /analytics/org/overview`
*   `GET /analytics/triage/overview`
*   `GET /analytics/admin/command-center`
*   `GET /analytics/reports/trends`
*   `GET /analytics/finance/summary`
*   `GET /analytics/ai/performance`
*   `GET /analytics/security/anomalies`
*   `GET /analytics/programs/health`

Each endpoint should support:

*   `date_from`
*   `date_to`
*   `program_id`
*   `severity`
*   `status`
*   `role_scope`
*   pagination for record tables

---

## 14. Suggested Frontend Route Map

*   `/researcher/dashboard`
*   `/org/dashboard`
*   `/triage/dashboard`
*   `/admin/dashboard`
*   `/admin/command-center`
*   `/admin/analytics/ai`
*   `/admin/analytics/finance`
*   `/admin/analytics/security`
*   `/admin/analytics/programs`

---

## 15. Final Product Direction

Cypher should treat dashboards as a decision system, not just a reporting layer.

The ideal final experience is:

*   **Researchers** see how to improve quality and earnings.
*   **Organizations** see how secure and responsive their programs are.
*   **Triage Staff** see how to keep queue quality high and SLA risk low.
*   **Admins** see the entire platform in one command center with clear operational controls.

If implemented correctly, this single dashboard strategy becomes the platform's intelligence layer across product, operations, finance, trust, and AI.




---

<a name="file-19-docs-02-platform-modules-organization-md"></a>

## File: docs/02_platform_modules/ORGANIZATION.md

---

# Organization Portal Manual

## Document Metadata
- **Type:** User & Workflow Manual
- **Tags:** `organization`, `kyb`, `bounty-escrow`, `payouts`, `program-scope`
- **Relationships:** Defines client page routes and backend capabilities for the Organization Member user role.
- **Related Links:** [UML](UML.md), [VPN](VPN.md), [REPUTATION](REPUTATION.md)
- **Last Updated:** 2026-05-20

---

## 1. Registration, Team Invites & KYB Verification

To host programs and interact with researchers, companies must register their workspace and pass the **Know Your Business (KYB)** document verification gate.

### 🏢 Organization Setup & Team Management
*   **Page Route:** `/org/settings/team`
*   **Purpose:** Registers the company name and structure. Owners can invite members using unique registration links or email invitations (managed in the `org_invitation` table). Member permissions are governed by role flags (e.g., `is_owner`, `is_active` in `organization_member`).

### 📄 KYB Verification Pipeline
*   **Page Route:** `/org/onboarding/verify`
*   **The Document Analysis Workflow:**
    1.  **Document Upload:** The organization uploads legal company credentials (business license, tax registry certificates).
    2.  **Visual AI Pre-Screening:** The uploaded files (PDF or images) are parsed by backend workers. PDF pages are rasterized to images via PyMuPDF. An async Celery task (`doc_tasks`) calls the NVIDIA NIM Vision model (`meta/llama-3.2-11b-vision-instruct`) with the document stream.
    3.  **Fallback Check:** If NVIDIA NIM is offline, the task automatically routes the payload to Google Gemini (`GEMINI_API_KEY`). If Gemini is also unavailable, the document score defaults to `MODERATE` for manual inspection.
    4.  **Grading:** The AI returns a completeness score (`GOOD`, `MODERATE`, `BAD`) and a concise summary critique.
    5.  **Admin Review:** A platform administrator inspects the AI summary and the source documents. Once approved, the organization's status updates to `VERIFIED`, unlocking program publishing.

---

## 2. Program Setup & Scope Management

*   **Page Route:** `/org/programs/new` or `/org/programs/{id}/edit`
*   **Asset Scopes:** Organizations define the technical boundaries of their security tests.
    *   **In-Scope:** Targeted assets (e.g., API subdomains, web targets, mobile package identifiers).
    *   **Out-of-Scope:** Excluded resources (e.g., third-party providers, staging environments).
*   **Reward Configuration:** Organizations set bounty ranges for each severity tier:
    *   **Critical:** Minimum to maximum USD bounty (e.g., $5,000 - $10,000).
    *   **High:** USD bounty boundaries (e.g., $2,000 - $4,999).
    *   **Medium:** USD bounty boundaries (e.g., $500 - $1,999).
    *   **Low:** USD bounty boundaries (e.g., $100 - $499).
*   **Bounty Multipliers:** Can adjust reward matrices based on program visibility (Public vs. Private target constraints).

---

## 3. Escrow Funding & Payments

To ensure researchers are guaranteed compensation for valid vulnerability discoveries, Cypher enforces a **Bounty Escrow Model**.

*   **Page Route:** `/org/payments/escrow`
*   **Mechanics:**
    1.  **Researcher Selection:** When an organization selects a researcher, the slot moves to `PENDING_ESCROW` status.
    2.  **Payment Hold:** The organization initiates a payment hold matching the slot's baseline bounty value via `/payments/hold-escrow`.
    3.  **Payment Processing:** The system validates card details (standard Luhn algorithm verification) and charges the organization's account.
    4.  **Ledger Update:** The transaction creates a payment record (status `HELD`) and credits the organization's wallet ledger balance.
    5.  **Activation:** The researcher's slot transitions to `ACTIVE`, opening WireGuard VPN target pathways.

---

## 4. Report Review, Verification & Payout Authorization

Once researchers submit vulnerabilities and they pass the triage queue, the organization is notified to review the findings.

*   **Page Route:** `/org/reports/{id}`
*   **Key Actions:**
    *   **Collaboration Chat:** Organizations discuss findings directly with triage staff or the researcher using the report's built-in message logs.
    *   **Remediation Suggestion:** Triage staff can share the NVIDIA NIM-suggested code fixes with the organization to accelerate remediation.
    *   **AI Code Verification:** Organizations can view details of admin-approved `cypher_ai_verification` checks, which execute code sandboxes or LLM checks to verify bugs.
    *   **Final Payout:** Once the organization confirms a bug is valid, they click **Authorize Payout**. This triggers the `/payments/final-payment` API:
        1.  The payment status changes from `HELD` to `RELEASED`.
        2.  A `DEBIT` ledger entry is applied to the Organization's wallet balance.
        3.  A `CREDIT` ledger entry is applied to the Researcher's wallet balance (minus the platform platform fee).
        4.  The bug status updates to `RESOLVED`.

---

## 5. Organization Review & Disputes

*   **Page Route:** `/org/reviews`
*   **Feedback Rating:** Displays researcher feedback and rating scores (1 to 5 stars). Ratings directly influence the organization's public **Maturity Index**.
*   **Disputing Reviews:** If an organization receives an unfair or retaliatory rating, they can click **Dispute Review** to create a `DISPUTE` record. This action flags the review and temporarily excludes it from the organization's star calculation while it is reviewed by a platform admin.




---

<a name="file-20-docs-02-platform-modules-payouts-md"></a>

## File: docs/02_platform_modules/PAYOUTS.md

---

# Payouts — Escrow, Bounty Payments & Finance Logging

## Document Metadata
- **Type:** Module Reference
- **Tags:** `payouts`, `escrow`, `finance`, `ledger`, `payments`
- **Related Links:** [PAYMENT_STATES.md](../08_flows_and_states/PAYMENT_STATES.md), [ORGANIZATION.md](ORGANIZATION.md)
- **Last Updated:** 2026-05-20

---

## 1. Payout Lifecycle

```mermaid
graph TD
    Fund[Org Funds Escrow] --> Accept[Report Accepted by Triage]
    Accept --> Notify[Org Notified to Authorize]
    Notify --> OTP[Org Confirms via OTP]
    OTP --> Debit[Debit Org Escrow Wallet]
    Debit --> Credit[Credit Researcher Wallet - 10% fee]
    Credit --> Fee[Credit Platform Fee Wallet]
    Credit --> Available[Researcher Can Withdraw]
    Available --> Request[Withdrawal Request]
    Request --> AdminOK{Admin Approves?}
    AdminOK -->|Yes| Transfer[Execute Transfer]
    AdminOK -->|No| Reject[Rejection + Reason]
```

---

## 2. Double-Entry Ledger System

Every financial transaction writes two or more immutable ledger rows:

```sql
-- Report payout: $1,000 bounty, 10% platform fee
INSERT INTO ledger_entries (wallet_id, type, amount, ref_type, ref_id) VALUES
  ('org_wallet_uuid',        'DEBIT',  1000.00, 'bounty_payout', 'payout_uuid'),
  ('researcher_wallet_uuid', 'CREDIT',  900.00, 'bounty_payout', 'payout_uuid'),
  ('platform_wallet_uuid',   'CREDIT',  100.00, 'platform_fee',  'payout_uuid');
```

### Balance Computation
```sql
SELECT 
  SUM(CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END) -
  SUM(CASE WHEN type = 'DEBIT' THEN amount ELSE 0 END) AS balance
FROM ledger_entries
WHERE wallet_id = :wallet_id;
```

- **Balances are never stored as columns** — always computed from ledger entries.
- **Ledger rows are immutable** — refunds create compensating entries, never delete.

---

## 3. Escrow Management

| Operation | Description |
|---|---|
| **Fund Escrow** | Org deposits funds via invoice — credited to org escrow wallet |
| **Hold** | When program launches, funds are reserved (not yet spent) |
| **Release** | On report acceptance + org authorization — funds move to researcher |
| **Refund** | If program closes with unused funds — compensating credit back to org |

### Escrow Authorization Flow
1. Report accepted by triage staff
2. Org receives notification with payout amount
3. Org clicks "Authorize Payout" — redirected to OTP confirmation page
4. Org enters OTP code (email or SMS)
5. System executes ledger transaction
6. Researcher wallet credited (minus platform fee)

---

## 4. Platform Fee Structure

| Fee Type | Rate | Applied To |
|---|---|---|
| **Bounty Commission** | 10% | Every bounty payout |
| **Withdrawal Fee** | 0% | No fee on withdrawals (currently) |
| **Escrow Deposit Fee** | 0% | No fee on deposits (currently) |

Fee percentage is configurable via `PLATFORM_FEE_PERCENT` environment variable.

---

## 5. Invoice System

Each financial event generates an invoice record:

| Field | Description |
|---|---|
| `invoice_id` | Unique UUID |
| `type` | `ESCROW_DEPOSIT`, `BOUNTY_PAYOUT`, `WITHDRAWAL`, `REFUND` |
| `amount` | Transaction amount |
| `currency` | `USD` (default) |
| `status` | `PENDING`, `PAID`, `CANCELLED` |
| `issued_to` | User or org UUID |
| `pdf_url` | Generated PDF invoice download link |

---

## 6. Dispute Handling

```mermaid
graph TD
    Dispute[Dispute Filed] --> Admin[Admin Reviews]
    Admin --> Evidence[Review Report + Chat + Audit Logs]
    Evidence --> Decision{Admin Decision}
    Decision -->|Researcher Wins| Pay[Execute Payout]
    Decision -->|Org Wins| Refund[Return to Org Escrow]
    Decision -->|Split| Split[Partial Payout + Partial Refund]
```

### Dispute Resolution Timeline
- Disputes must be filed within 7 days of report acceptance
- Admin has 14 days to resolve
- If unresolved after 14 days → auto-escalation to super admin




---

<a name="file-21-docs-02-platform-modules-programs-md"></a>

## File: docs/02_platform_modules/PROGRAMS.md

---

# Programs — Bug Bounty Program Management

## Document Metadata
- **Type:** Module Reference
- **Tags:** `programs`, `bounty`, `scope`, `rewards`, `lifecycle`
- **Related Links:** [PROGRAM_STATES.md](../08_flows_and_states/PROGRAM_STATES.md), [ORGANIZATION.md](ORGANIZATION.md)
- **Last Updated:** 2026-05-20

---

## 1. Program Lifecycle

```mermaid
graph TD
    Create[Org Creates Program] --> Config[Configure Scope + Rewards]
    Config --> Submit[Submit for Admin Review]
    Submit --> Approve{Admin Approves?}
    Approve -->|Yes| Publish[Program Published]
    Approve -->|No| Revise[Return for Corrections]
    Revise --> Config
    Publish --> Active[Accepting Applications]
    Active --> Close[Org Closes Program]
    Close --> Archive[Archived]
```

---

## 2. Program Types

| Type | Visibility | Access | VPN Required |
|---|---|---|---|
| **Public** | Listed on Explore page | Any verified researcher can apply | Optional |
| **Private (Invite-Only)** | Hidden from search | Org manually invites researchers | Optional |
| **VPN-Required** | Listed or private | Researcher must pass 5-phase VPN gate | Yes |

---

## 3. Program Configuration

### Scope Definition
```json
{
  "in_scope": [
    { "asset": "*.acme.com", "type": "web_application" },
    { "asset": "api.acme.com", "type": "api" },
    { "asset": "10.0.0.0/24", "type": "network" }
  ],
  "out_of_scope": [
    { "asset": "admin.acme.com", "reason": "Production admin panel" },
    { "asset": "legacy.acme.com", "reason": "Deprecated system" }
  ],
  "allowed_testing": ["sql_injection", "xss", "broken_auth", "idor", "ssrf"],
  "forbidden_testing": ["dos", "ddos", "physical", "social_engineering"]
}
```

### Reward Structure
| Severity | Min Bounty | Max Bounty | Default |
|---|---|---|---|
| CRITICAL | $500 | $50,000 | $5,000 |
| HIGH | $250 | $25,000 | $2,000 |
| MEDIUM | $100 | $10,000 | $500 |
| LOW | $50 | $5,000 | $100 |
| INFORMATIONAL | $0 | $500 | $0 |

Organizations configure their own reward ranges within platform minimums.

---

## 4. Program Settings

| Setting | Type | Description |
|---|---|---|
| `max_researchers` | Integer | Maximum concurrent researchers (0 = unlimited) |
| `auto_accept_applications` | Boolean | Skip manual review of applications |
| `require_nda` | Boolean | Require NDA signing before access |
| `require_vpn` | Boolean | Require VPN session for testing |
| `response_sla_hours` | Integer | Max hours to respond to submissions |
| `program_start_date` | Date | When program opens |
| `program_end_date` | Date | When program auto-expires |
| `escrow_required` | Boolean | Require escrow funding before publishing |

---

## 5. Application Handshake (3-Way)

```mermaid
sequenceDiagram
    autonumber
    actor R as Researcher
    participant P as Platform
    actor O as Organization

    R ->> P: Apply to Program
    P ->> O: Application Notification
    O ->> P: Select / Reject Researcher
    P ->> R: Selection Notification
    R ->> P: Accept + Sign NDA
    P ->> O: NDA Signed Notification
    O ->> P: Fund Escrow
    P ->> R: Access Granted (VPN Config if needed)
```




---

<a name="file-22-docs-02-platform-modules-reports-md"></a>

## File: docs/02_platform_modules/REPORTS.md

---

# Reports — Vulnerability Report Management

## Document Metadata
- **Type:** Module Reference
- **Tags:** `reports`, `vulnerability`, `submission`, `cvss`, `evidence`
- **Related Links:** [REPORT_STATES.md](../08_flows_and_states/REPORT_STATES.md), [AI_PIPELINES.md](../03_ai_and_automation/AI_PIPELINES.md)
- **Last Updated:** 2026-05-20

---

## 1. Report Structure

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | String | Yes | Short vulnerability title |
| `description` | Text | Yes | Detailed description of the vulnerability |
| `vulnerability_type` | Enum | Yes | Category (SQLi, XSS, IDOR, etc.) |
| `severity` | Enum | No | Researcher's suggested severity (AI overrides) |
| `poc` | Text | Yes | Proof of Concept — step-by-step reproduction |
| `impact` | Text | Yes | Business impact assessment |
| `affected_url` | String | Yes | URL or IP where vulnerability exists |
| `attachments` | File[] | No | Screenshots, videos, logs (max 10MB each) |
| `program_id` | UUID | Yes | Target bounty program |

---

## 2. Submission Flow

```mermaid
graph TD
    Draft[Save as Draft] --> Edit[Edit Report]
    Edit --> Draft
    Edit --> Submit[Submit Report]
    Submit --> Validate{Validation}
    Validate -->|Fail| Error[Show validation errors]
    Validate -->|Pass| Queue[Enqueue for AI Pipeline]
    Queue --> AI[AI Analysis]
    AI --> Triage[Triage Queue]
```

### Validation Rules
- Title: 10–200 characters
- Description: minimum 50 characters
- PoC: minimum 30 characters
- At least one affected URL
- Program must be in PUBLISHED state
- Researcher must have ACTIVE application for the program

---

## 3. Evidence Handling

### Attachments
| Type | Max Size | Allowed Extensions |
|---|---|---|
| Images | 10 MB | `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp` |
| Videos | 50 MB | `.mp4`, `.webm`, `.mov` |
| Documents | 10 MB | `.pdf`, `.txt`, `.md` |
| Archives | 20 MB | `.zip` (scanned for malware) |

### Storage
- Files saved to `cypher-backend/uploads/reports/{report_id}/`
- Filenames sanitized and UUIDs assigned to prevent path traversal
- Files served via authenticated API endpoint — never directly accessible

---

## 4. CVSS Scoring Rules

Reports receive CVSS scores from three sources:

| Source | Weight | Notes |
|---|---|---|
| **Researcher Suggestion** | 0.0 (informational) | Shown but not used in calculations |
| **AI Pipeline** | Weighted consensus | NIM + MLP + Keywords |
| **Triage Staff** | Final authority | Can override any AI score |

### Severity → Bounty Mapping
The report's final severity determines the payout range from the program's reward structure:

| Final Severity | CVSS Range | Payout Tier |
|---|---|---|
| CRITICAL | 9.0 – 10.0 | Maximum bounty tier |
| HIGH | 7.0 – 8.9 | High bounty tier |
| MEDIUM | 4.0 – 6.9 | Medium bounty tier |
| LOW | 0.1 – 3.9 | Low bounty tier |
| INFORMATIONAL | 0.0 | No bounty (recognition only) |

---

## 5. Report Comments

Threaded communication between researcher, org, and triage staff:

| Field | Description |
|---|---|
| `author_id` | Comment author |
| `content` | Markdown-formatted text |
| `is_internal` | If true, visible only to org + staff (hidden from researcher) |
| `attachments` | Additional evidence files |
| `created_at` | Timestamp |

---

## 6. Report Lifecycle Summary

See [REPORT_STATES.md](../08_flows_and_states/REPORT_STATES.md) for the complete state machine diagram.




---

<a name="file-23-docs-02-platform-modules-reputation-md"></a>

## File: docs/02_platform_modules/REPUTATION.md

---

# Reputation & Ranking Mechanics

## Document Metadata
- **Type:** Documentation & Guides
- **Tags:** `reputation`, `scoring`, `leaderboard`, `gamification`
- **Relationships:** Governed by `scoring_service.py` and `reputation_service.py`.
- **Related Links:** [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## 1. Researcher Reputation (Points & Ranking)

Researcher reputation is a multi-dimensional score tracked in `researcher.reputation_score`. It drives the global leaderboard, determines access tiers, and rewards high-quality, consistent contributions.

### 🛡️ The Core Formula
For every accepted (confirmed) bug report, points are calculated using the following formula:

$$Final\ Points = (Base \times Difficulty \times FirstBlood \times Streak) \times Accuracy \times Trust \times DiminishingReturns - Penalties$$

### 📊 Calculation Components

#### A. Base Points & Severity Multipliers
Bugs are scored according to their final severity determined during triage. Severity multipliers ensure that critical and complex vulnerability findings are rewarded far more than low-severity findings.

| Severity | Base Points | Difficulty Multiplier | Total Base Points |
| :--- | :--- | :--- | :--- |
| **CRITICAL** | 200 | 3.0x | **600 pts** |
| **HIGH** | 100 | 2.0x | **200 pts** |
| **MEDIUM** | 50 | 1.5x | **75 pts** |
| **LOW** | 20 | 1.0x | **20 pts** |
| **NONE (Informational)** | 5 | 1.0x | **5 pts** |

#### B. First Blood Bonus (1.5x)
*   **Trigger:** Awarded to the **first** researcher to report a valid bug of a given severity level (or higher) in a specific bounty program.
*   **Purpose:** Rewards speed, deep reconnaissance, and prompt submission.

#### C. Streak Bonus (1.0x – 1.3x)
*   **Trigger:** Rewards continuous active participation. For every consecutive week in which the researcher has at least one accepted vulnerability report, they receive a **+5% streak bonus**.
*   **Cap:** The streak bonus is capped at **+30%** (1.3x multiplier) after 6 active weeks. A single week without an accepted submission resets the streak to 0%.

#### D. Signal-to-Noise Ratio (Accuracy Multiplier)
*   **Formula:** `Accepted Reports / Total Submissions`
*   **Range:** **0.5x to 1.4x**
*   **Logic:**
    *   Researchers with 100% accuracy are rewarded with a **1.4x multiplier** on their earned points.
    *   High-volume spam or low-quality submissions dilute the researcher's ranking. If accuracy drops below 50%, the multiplier scales down to **0.5x**, significantly reducing all earned points.

#### E. Trust Multiplier (1.2x)
*   **Trigger:** Enforced when a researcher successfully completes **KYC (Know Your Customer) Verification**.
*   **Bonus:** A permanent **+20% bonus** (+1.2x) applied to all points gained on the platform.

#### F. Diminishing Returns (DR)
*   **Formula:** $0.85^{(n-1)}$ (with a hard floor of **0.30**) where $n$ is the count of accepted bugs of the same severity in a single program.
*   **Purpose:** Prevents researchers from "farming" duplicate or simple variants of the same bug type to artificially inflate leaderboard status.

#### G. Penalties (Direct Deductions)
Point deductions are applied immediately when submissions are rejected with negative tags:
*   **Duplicate Report:** `-10 pts`
*   **Invalid / Not Applicable Report:** `-20 pts`
*   **Spam Submission:** `-50 pts` (triggered by multiple low-quality or automatic submissions in a short window)

#### H. Monthly Inactivity Decay
*   **Trigger:** Executed via a monthly scheduled Celery beat task (`apply_decay_task`).
*   **Decay rate:** If a researcher goes **more than 30 days** without submitting a valid report, they lose **2% of their total accumulated score** each month until they resume active submissions.

---

## 2. Badge Tiers (Researcher)

Reputation points translate directly into platform status and unlock progressively more lucrative benefits:

| Tier | Points Range | Platform Privileges & Benefits |
| :--- | :--- | :--- |
| **Bronze** | `0 - 250` | Standard access to all public vulnerability disclosure programs. |
| **Silver** | `251 - 500` | Early access to private, invite-only program applications. |
| **Gold** | `501 - 1,000` | Custom profile themes, priority triage processing, and priority support. |
| **Platinum** | `1,001+` | Exclusive access to high-value "Elite" programs, private VPN subnets, and swag eligibility. |

---

## 3. Organization Reputation (Maturity Index)

Organization reputation is rated on a **0.00 to 5.00 Star** scale and stored in `organization.reputation_score`. It is calculated as the arithmetic mean of ratings submitted by researchers.

### ⭐ Core Rating Formula

$$Org\ Reputation = \frac{\sum (Researcher\ Ratings)}{Total\ Reviews}$$

### 🗝️ Rules & Protections
1.  **Valid Reviews Only:** Reviews can only be submitted by a researcher after a report has been officially **Resolved & Paid**.
2.  **Dispute Protection:** If an organization flags a researcher's review as "Disputed" due to disagreement or unfair rating, it is excluded from the average calculation. An admin must review the dispute. Once resolved, the review is either reinstated or permanently discarded.
3.  **Real-Time Processing:** The score is re-evaluated by the `recalculate_reputation` Celery task on every review submit/update.
4.  **Internal Security Maturity Index (Grades A to F):**
    Aside from the public star rating, an internal maturity index is calculated for organizations, factoring in:
    *   **MTTR (Mean Time to Respond):** How long on average it takes the organization to triage a submitted bug.
    *   **Payout Consistency:** The frequency and speed of funding the program's wallet and paying out resolved bounties.
    *   **Qualitative Feedback:** Keyword analysis of researcher comments.

---

## 4. Technical Implementation Summary

| Component | Researcher Reputation | Organization Reputation |
| :--- | :--- | :--- |
| **Database Attribute** | `researcher.reputation_score` | `organization.reputation_score` |
| **Service Layer File** | [scoring_service.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/app/services/scoring_service.py) | [reputation_service.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/app/services/reputation_service.py) |
| **Background Celery Tasks** | `award_bug_points_task`, `apply_penalty_task`, `apply_decay_task` | `recalculate_reputation` |
| **Storage Unit** | Integer Points | Decimal (0.00 - 5.00) Stars |
| **Exclusion Rules** | None | Out-of-scope/unfunded reviews, active disputes |




---

<a name="file-24-docs-02-platform-modules-researcher-md"></a>

## File: docs/02_platform_modules/RESEARCHER.md

---

# Researcher Portal Manual

## Document Metadata
- **Type:** User & Workflow Manual
- **Tags:** `researcher`, `kyc`, `vpn-access`, `reports`, `wallet`
- **Relationships:** Defines client page routes and backend capabilities for the Researcher user role.
- **Related Links:** [UML](UML.md), [VPN](VPN.md), [REPUTATION](REPUTATION.md)
- **Last Updated:** 2026-05-20

---

## 1. Onboarding & KYC Identity Pipeline

To maintain target integrity and prevent fraud, all researchers must complete the **Know Your Customer (KYC)** pipeline before applying to private programs or connecting to WireGuard VPNs.

### 👤 Onboarding Profile Wizard
*   **Page Route:** `/researcher/onboarding`
*   **Purpose:** Initializes the researcher profile. Here, the researcher enters their public alias, biography, technical skillset categories (Web Apps, Network, Mobile, Reverse Engineering, Cryptography), and links their GitHub or LinkedIn portfolios.

### 🆔 KYC Verification Gate
*   **Page Route:** `/researcher/onboarding/kyc`
*   **Flow Steps:**
    1.  **Identity Documents:** The researcher uploads high-resolution image captures of their government-issued ID (Front and Back).
    2.  **Liveness Verification:** The researcher opens their web camera. The browser loads model weights from `/public/models/` for `face-api.js` (TensorFlow.js). A real-time face liveness scan runs locally to confirm a face is present, aligned, and centered before a photo snapshot can be taken.
    3.  **Extraction (OCR):** When submitted, an async Celery task (`process_kyc_report`) runs the backend `ocr_service.py` (EasyOCR) to extract metadata (Full Name, Date of Birth, and ID Serial Number).
    4.  **Face Matching:** The backend YuNet ONNX model locates the faces in the government ID card and the live webcam selfie. The SFace ONNX model converts them to 128-dimensional vectors and performs a cosine-similarity check.
    5.  **Cross-Validation:** `kyc_service.py` cross-checks the OCR-extracted full name and date of birth against the researcher's registered account profile.
    6.  **Human Gate:** The report goes to `PENDING_ADMIN_REVIEW`. Once an administrator approves, the researcher earns the **Verified Badge** and a permanent **+20% reputation points multiplier**.

---

## 2. Program Application & Handshake Lifecycle

Researchers browse and apply to bug bounty programs through the platform catalog.

```mermaid
graph LR
    A[Browse Programs] --> B[Submit Application]
    B -->|1. Handshake| C[Org Selects Researcher]
    C -->|2. Handshake| D[Researcher Accepts]
    D -->|3. Handshake| E[Sign NDA]
    E --> F[Awaiting Org Escrow Fund]
    F --> G[Status Active & VPN Enabled]
```

### 🤝 The 3-Way Onboarding Handshake
1.  **Application:** The researcher submits an application to a program at `/programs/{id}` containing a tailored cover letter detailing their testing methodologies and experiences.
2.  **Selection:** The organization reviews applications and transitions selected candidates to `SELECTED` status.
3.  **Handshake Acceptance:** The researcher receives a notification and navigates to `/researcher/applications` to accept the invitation.
4.  **NDA execution:** The researcher signs the legal Non-Disclosure Agreement (NDA) on-screen, locking the record.
5.  **Activation:** Once the organization funds the escrow account balance for that researcher slot, the researcher's status becomes `ACTIVE`, and the VPN setup panel unlocks.

---

## 3. VPN Provisioning & Compliance Setup

Target infrastructure for private programs is accessed strictly through a split-tunnel WireGuard VPN.

*   **Page Route:** `/researcher/programs/{id}/vpn`
*   **Setup Phases:**
    1.  **Credential Setup:** Click **Provision Credentials** to request sub-net parameters from `vpn_service.py`. The backend assigns a unique peer IP from the `10.100.0.0/16` pool and issues a custom username/password.
    2.  **VPN Target 2FA:** A TOTP secret and QR code URI are displayed. The researcher must scan this URI into their Authenticator app (e.g., Google Authenticator) and enter a valid OTP code to verify MFA.
    3.  **Posture Compliance:** The researcher submits their local machine compliance configuration details:
        *   Disk Encryption: Active (BitLocker/FileVault).
        *   OS Update: Active (Patched within last 30 days).
        *   Antivirus Engine: Running.
        *   Firewall: Enabled.
    4.  **Configuration Download:** Once MFA and Posture Checks pass, the researcher can download their personalized WireGuard configuration file (`cypher-vpn.conf`) and connect.

---

## 4. Vulnerability Reporting & File Rules

*   **Page Route:** `/researcher/reports/new`
*   **Submission Details:**
    *   **Core Fields:** Bug Title, Vulnerability Type, Severity, CVSS 3.1 self-assessment, vulnerable endpoint/parameter, step-by-step reproduction steps, proof of concept, impact analysis, and remediation recommendations.
    *   **Scope validation:** The target asset is validated against the program's defined in-scope assets (`SCOPE` tables) in `reports_service.py` to prevent out-of-scope submissions.
    *   **Evidence Files (Attachments):**
        *   Allowed types: Images (`.png`, `.jpg`, `.jpeg`, `.gif`) and PDF documents (`.pdf`).
        *   File type validation is enforced on the backend via `python-magic` checking binary file signatures, rather than relying on extension headers.
        *   PDF payloads are restricted in size (Max 5MB) and parsed to filter potential malicious attachment exploits.

---

## 5. Wallet, Leaderboard & Earnings

### 💳 Wallet & Withdrawals
*   **Page Route:** `/researcher/wallet`
*   **Balance Ledger:** The wallet balance is derived in real-time from the database double-entry ledger (`ledger_entry` records). Balance tampering is prevented because values are computed dynamically.
*   **Withdrawal Requests:** Researchers request withdrawals by entering:
    *   Payout Method: Bank Wire (IBAN/SWIFT) or Cryptocurrency Address (USDT-TRC20).
    *   Amount: Specified in USD.
    *   Process: Submitting a request creates a `WITHDRAWAL` record (status `PENDING`). The amount is immediately debited from the ledger. An admin reviews the request, executes the transaction, and marks it `COMPLETED`. If rejected, the balance is credited back.

### 🏆 Gamification & Leaderboard
*   **Page Route:** `/researcher/leaderboard`
*   **Score tracking:** Displays researcher rankings based on their current points score. Details on calculations are located in [REPUTATION.md](REPUTATION.md).
*   **Badge Tiers:**
    *   **Bronze:** 0 - 250 points.
    *   **Silver:** 251 - 500 points.
    *   **Gold:** 501 - 1000 points.
    *   **Platinum:** 1001+ points.

---

## 6. Feedback, Ratings & Reviews

*   **Page Route:** `/researcher/reviews`
*   **Rating Mechanism:** Once a vulnerability report is accepted and paid (`status = RESOLVED`), the researcher can submit a rating (1 to 5 Stars) and write a review about their experience with the organization.
*   **Disputes:** If the organization believes the review is retaliatory or unfair, they can trigger a dispute. The rating is excluded from the organization's public average star rating until an admin completes a manual review.




---

<a name="file-25-docs-02-platform-modules-triage-md"></a>

## File: docs/02_platform_modules/TRIAGE.md

---

# Triage Staff Manual

## Document Metadata
- **Type:** User & Workflow Manual
- **Tags:** `triage`, `vulnerability-review`, `duplicate-finder`, `severity-consensus`, `remediation`
- **Relationships:** Defines client page routes and backend capabilities for the Triage Staff user role.
- **Related Links:** [UML](UML.md), [AI_ML](AI_ML.md), [REPUTATION](REPUTATION.md)
- **Last Updated:** 2026-05-20

---

## 1. Auto-Assignment & Team Load Balancing

To prevent bottlenecks, incoming vulnerability reports are distributed across staff members based on workload.

*   **Page Route:** `/triage/team-load`
*   **Mechanics:**
    1.  **Workload Metrics:** The dashboard tracks active report counts assigned to each triage member.
    2.  **Routing Engine:** The system routes incoming reports to staff with the lowest current workload.
    3.  **Manual Reassignment:** Triage managers can override auto-assignments and manually redistribute reports.

---

## 2. The Triage Queue & Report Details

*   **Page Route:** `/triage/queue`
*   **Triage Interface:**
    *   Shows submitted reports sorted by SLA deadlines or severity flags.
    *   Highlights reports containing duplicate alerts or high similarity flags.
*   **Report Detail View (`/triage/reports/{id}`):**
    *   Displays researcher description, reproduction steps, in-scope assets, and POC attachments.
    *   Shows the **AI Triage Card**:
        *   **BERT NLP Model Suggestion:** Outputs local prediction confidence.
        *   **NVIDIA NIM Llama-3.3 Analysis:** Displays estimated CVSS score, reasoning, attack vector, and confidence metrics.
        *   **Duplicate Intel Panel:** Lists similar bugs with cosine similarity scores.

---

## 3. Reviewing Duplicates & Similar Bugs

*   **Trigger:** If the TF-IDF Cosine Similarity index exceeds `0.80`, the UI displays a warning banner.
*   **Triage Action:**
    1.  Click **Compare Similar Bugs** to view a side-by-side comparison of description text and reproduction steps.
    2.  **Confirmation:** If the bug is verified as a duplicate, select the matching baseline bug ID and mark the report as a duplicate. This action links the report to the original submission and applies a `-10 points` reputation penalty to the researcher.

---

## 4. Consensus Decisions & Severity Overrides

Staff members review automated scores and make the final decision on a report.

```mermaid
graph TD
    A[Inspect AI/ML Consensus Card] --> B{AI Severity Accurate?}
    B -->|Yes| C[Approve Severity Tier]
    B -->|No| D[Select Severity Override Tier]
    C --> E[Submit Decision]
    D --> E
    E --> F{Select Triage Decision}
    F -->|Accept| G[Move to ACCEPTED. Notify Organization]
    F -->|Reject| H[Select Reject Reason. Move to REJECTED]
    F -->|Needs Info| I[Write request comment. Move to NEEDS_INFO]
```

### Decision Gates
1.  **Accept:** Validates the finding. The report moves to `ACCEPTED`, and the final severity and CVSS scores are locked.
2.  **Reject:** If the bug is out-of-scope, invalid, or not reproducible, select **Reject**. This moves the report to `REJECTED`, requiring staff to choose a rejection category.
3.  **Needs Info:** If a proof of concept is missing, select **Needs Info** to pause the triage timer. This changes the status to `NEEDS_INFO` and notifies the researcher to upload additional details.

---

## 5. AI Tool Integrations

Triage staff can leverage several built-in AI tools:

*   **Executive Summary:** Click **Request CISO Summary** to call `meta/llama-3.2-3b-instruct`. This action generates a 3-5 sentence plain-English summary of the vulnerability.
*   **Remediation Guide:** Click **Suggest Remediation** to call `meta/llama-3.1-405b-instruct`. The model evaluates the CWE type and vulnerable parameters, returning a step-by-step fix guide and code block.
*   **AI Code Verification:** Staff can request automated verification of a bug. This action creates a verification job (`cypher_ai_verification`) that runs a DeepSeek model on the code target after admin approval.

---

## 6. Dispute & Conflict Handlers

*   **Page Route:** `/triage/disputes`
*   **Rating Disputes:** Review cases where organizations dispute researcher reviews. Staff evaluate transaction logs and decide whether to reinstate or delete the review.
*   **Triage Decision Disputes:** If a researcher disputes a rejected status, staff re-evaluate the target scope and triage timeline to issue a final verdict.




---

<a name="file-26-docs-03-ai-and-automation-ai-confidence-system-md"></a>

## File: docs/03_ai_and_automation/AI_CONFIDENCE_SYSTEM.md

---

# AI Confidence System — Score Thresholds & Trust Calibration

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `ai`, `confidence`, `thresholds`, `trust`, `calibration`
- **Related Links:** [CVSS_ENGINE.md](CVSS_ENGINE.md), [AI_PIPELINES.md](AI_PIPELINES.md)
- **Last Updated:** 2026-05-20

---

## 1. Confidence Score Sources

| Source | Range | Description |
|---|---|---|
| **MLP Softmax** | 0.0 – 1.0 | Max probability from severity classifier output |
| **NIM Reasoning** | 0.0 – 1.0 | Extracted confidence from NIM response metadata |
| **Duplicate Cosine** | 0.0 – 1.0 | Cosine similarity score from TF-IDF check |
| **Keyword Match** | 0.0 – 1.0 | Normalized count of matched security patterns |

---

## 2. Decision Thresholds

### Severity Confidence
| Range | Label | UI Display | Staff Action Required |
|---|---|---|---|
| >= 0.90 | **High** | Green badge "AI Confident" | Review suggested — accept/override |
| 0.70 – 0.89 | **Medium** | Yellow badge "Review Recommended" | Staff must confirm severity |
| < 0.70 | **Low** | Red badge "Manual Required" | Staff must set severity manually |

### Duplicate Confidence
| Range | Label | Action |
|---|---|---|
| >= 0.95 | **Near-Certain** | Auto-close if Redis toggle enabled |
| 0.80 – 0.94 | **Likely Duplicate** | Flag — staff confirms |
| 0.60 – 0.79 | **Possible Similarity** | Show info panel — no flag |
| < 0.60 | **No Match** | No duplicate indication |

---

## 3. Combined Confidence Score

The overall AI confidence for a report is computed as:

```
Combined = (0.50 × severity_confidence) + (0.30 × consensus_agreement) + (0.20 × keyword_clarity)
```

Where:
- `severity_confidence` = MLP softmax max probability
- `consensus_agreement` = 1.0 - abs(NIM_severity - NLP_severity) / 4
- `keyword_clarity` = min(matched_keywords / 3, 1.0)

---

## 4. Triage Dashboard Indicators

```
┌──────────────────────────────────────────────┐
│  Report: SQL Injection in User Search API    │
│                                              │
│  AI Severity: HIGH        [████████░░] 0.84  │
│  Duplicate:   No Match    [██░░░░░░░░] 0.23  │
│  Overall AI:  Medium      [███████░░░] 0.78  │
│                                              │
│  ⚠️ Review Recommended                       │
└──────────────────────────────────────────────┘
```

---

## 5. Calibration & Drift Monitoring

| Metric | Threshold | Alert |
|---|---|---|
| MLP accuracy (rolling 30 days) | < 70% | Retrain model alert to admin |
| NIM agreement rate with staff | < 60% | Review NIM prompt template |
| Average confidence score | < 0.65 | Corpus quality degradation alert |
| False duplicate rate | > 15% | Adjust duplicate threshold |

---

## 6. Staff Override Tracking

When staff overrides an AI suggestion, the system logs:

```json
{
  "report_id": "uuid",
  "ai_severity": "MEDIUM",
  "ai_confidence": 0.76,
  "staff_severity": "HIGH",
  "override_reason": "Exploitable in production environment",
  "staff_id": "uuid",
  "timestamp": "2026-05-20T18:40:00Z"
}
```

These overrides feed back into the retraining dataset to improve future predictions.




---

<a name="file-27-docs-03-ai-and-automation-ai-failover-md"></a>

## File: docs/03_ai_and_automation/AI_FAILOVER.md

---

# AI Failover — Degraded Operation & Manual Fallback

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `ai`, `failover`, `fallback`, `degraded`, `manual-review`
- **Related Links:** [AI_PIPELINES.md](AI_PIPELINES.md), [AI_CONFIDENCE_SYSTEM.md](AI_CONFIDENCE_SYSTEM.md)
- **Last Updated:** 2026-05-20

---

## 1. Failover Architecture

```mermaid
graph TD
    Report[Report Submitted] --> Check1{NIM API Available?}
    Check1 -->|Yes| NIM[Full AI Pipeline]
    Check1 -->|No| Check2{Local NLP Available?}
    Check2 -->|Yes| LocalOnly[Local NLP Only Mode]
    Check2 -->|No| Manual[Manual Review Mode]
    
    NIM --> Triage[Triage Queue]
    LocalOnly --> Triage
    Manual --> Triage
```

---

## 2. Degradation Levels

| Level | Name | Condition | Available Features |
|---|---|---|---|
| **0** | Full AI | NIM + NLP + TF-IDF all operational | All AI features active |
| **1** | NIM Degraded | NIM unavailable or rate-limited | Local NLP severity + TF-IDF duplicates |
| **2** | NLP Degraded | NIM down + local model load failure | TF-IDF duplicates only + keyword regex |
| **3** | Manual Mode | All AI systems unavailable | No AI — staff manually sets everything |

---

## 3. NIM Failover Triggers

| Trigger | Detection | Action |
|---|---|---|
| `NVIDIA_API_KEY` not set | Startup config check | Skip NIM permanently — Level 1 |
| `nim:enabled` = false (Redis) | Admin toggle | Skip NIM — Level 1 |
| NIM API HTTP 429 | Rate limit response | Queue for next hour — use NLP only |
| NIM API HTTP 5xx | Server error | Retry 2x with backoff — then Level 1 |
| NIM API timeout (30s) | No response | Retry 1x — then Level 1 |
| NIM response parse failure | Invalid JSON | Log error — use NLP only |

---

## 4. NLP Failover Triggers

| Trigger | Detection | Action |
|---|---|---|
| Model file missing | `FileNotFoundError` on load | Auto-download from HuggingFace |
| Model load OOM | `RuntimeError` | Log — fall to Level 2 |
| Inference timeout (10s) | No output | Retry 1x — then Level 2 |
| Celery worker crash | Worker heartbeat lost | Worker auto-restarts — task re-queued |

---

## 5. Manual Review Mode (Level 3)

When all AI is unavailable:

1. Reports still enter triage queue — marked with `ai_status: UNAVAILABLE`
2. Staff sees warning banner: "AI analysis unavailable — manual severity required"
3. Staff must manually:
   - Set severity (CRITICAL/HIGH/MEDIUM/LOW/INFO)
   - Set CVSS score (0.0–10.0)
   - Check for duplicates manually
4. No AI confidence scores displayed
5. System logs incident for admin review

---

## 6. Redis Failover Controls

| Redis Key | Type | Description |
|---|---|---|
| `nim:enabled` | Boolean | Master toggle for NIM API |
| `nim:status` | String | `HEALTHY` / `DEGRADED` / `DOWN` |
| `nlp:enabled` | Boolean | Master toggle for local NLP |
| `nlp:status` | String | `HEALTHY` / `DEGRADED` / `DOWN` |
| `ai:mode` | Integer | Current degradation level (0–3) |
| `ai:last_failure` | ISO-8601 | Timestamp of last AI failure |

---

## 7. Recovery

When a failed service recovers:

1. Health check detects service is back (automated ping every 60s)
2. Redis status updated to `HEALTHY`
3. Degradation level decremented
4. Admin notification: "NIM/NLP service restored"
5. Queued reports that received partial analysis are **not** re-processed (staff decision stands)




---

<a name="file-28-docs-03-ai-and-automation-ai-ml-md"></a>

## File: docs/03_ai_and_automation/AI_ML.md

---

# AI & Machine Learning Infrastructure

## Document Metadata
- **Type:** Architectural Reference & Documentation
- **Tags:** `ai`, `machine-learning`, `nvidia-nim`, `bert`, `tf-idf`, `triage`
- **Relationships:** Complements `nvidia_nim_service.py`, `ai_service.py`, and `advanced_severity_classifier.py`.
- **Related Links:** [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## 1. NVIDIA NIM (AI Inference) Integration

The Cypher platform leverages **NVIDIA NIM (NVIDIA Inference Microservices)** to provide high-performance, cost-effective LLM analysis of submitted reports, document classification, and fixing guidance.

All NIM-related logic is encapsulated in [nvidia_nim_service.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/app/services/nvidia_nim_service.py).

### 🤖 Model Orchestration Matrix

| Feature | Model | Purpose | Trigger Point |
| :--- | :--- | :--- | :--- |
| **Vulnerability Analysis** | `meta/llama-3.3-70b-instruct` | Parses bug type and description; outputs estimated CVSS score, severity tier, attack vector, impact explanation, and confidence metrics. | Bug Submission → Async `analyze_report_ai` task. |
| **Executive Summary** | `meta/llama-3.2-3b-instruct` | Compiles a concise (3-5 sentences), high-level brief of a vulnerability report for CISO or organization manager review. | Triage Staff requests Executive Summary. |
| **Remediation Guide** | `meta/llama-3.1-405b-instruct` | Evaluates bug description, CWE type, and code context; builds a step-by-step fixing guide with a corrected code snippet. | Triage Staff requests Remediation Suggestion. |
| **Document Vision Analysis** | `meta/llama-3.2-11b-vision-instruct` | Evaluates Kyb organization registration documents. Rasterizes PDF pages to images using PyMuPDF and scores doc completeness. | Company KYB Upload → Async `doc_tasks` pipeline. |

---

### 🛡️ AI Security & Prompt Sanitization
To prevent prompt injections, adversarial manipulation, and leaks, all input text to NIM endpoints is parsed through `_sanitize()`:
1.  **Instruction Stripping:** Detects and removes common prompt injection strings (e.g., "ignore previous instructions", "system override", `[INST]` or `[/INST]` tokens).
2.  **API Key & Secret Redaction:** Employs regular expressions to redact API keys, bearer tokens, passwords, and private SSH keys from user-submitted vulnerability text.

---

### ⚡ Reliability & Graceful Degradation
*   **Retry Policy:** NIM API requests are wrapped in `_call_with_retry()`, executing up to 3 attempts using exponential backoff (1s, 2s, 4s) to bypass transient network or rate-limit issues.
*   **Fallback chain:**
    *   **KYB Document Analysis:** If Llama-3.2-11b-vision fails, the system falls back to Google Gemini (`GEMINI_API_KEY`). If that also fails, it returns a score of `MODERATE` for manual administrator review.
    *   **Vulnerability Triage:** If Llama-3.3-70b fails, the system defaults to CVSS `5.0` (Medium severity, confidence `0.0`) so as not to block backend queues.
*   **Super Admin Kill-Switch:** Using the Redis key `platform:nim_enabled`, administrators can instantly toggle NIM off (`"0"`) or on (`"1"`). If disabled, the service automatically falls back to manual/keyword triage.
*   **Rate Limiter:** Restricts users to `NIM_RATE_LIMIT_PER_HOUR` (default `20` requests) using a Redis-backed token bucket, preventing API abuse.

---

## 2. Local Machine Learning Models

Aside from cloud-based NIM models, Cypher hosts a local, low-latency machine learning pipeline for vulnerability classification and biometric authentication.

### 🏷️ Local Severity Classifier
Implemented in [advanced_severity_classifier.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/ML_Cypher/advanced_severity_classifier.py).

*   **Model Pipeline:** Uses a SentenceTransformer (`all-MiniLM-L6-v2`) to map bug text inputs to a 384-dimensional dense vector space. This vector is passed to a trained `MLPClassifier` (Multi-Layer Perceptron) with hidden layers of `(512, 256)` and a ReLU activation function.
*   **Device Management:** During prediction, inference is locked to the **CPU** (device="cpu") to avoid VRAM lockouts or conflicts with the background Celery worker processes.
*   **Global Memory Caching:** The transformer embedder, MLP classifier, and label encoder are stored in a global `_CACHE` dict. On subsequent requests, predictions are resolved under 1 millisecond.

### 🏋️ Model Training Flow
Trained via [train_advanced_model.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/ML_Cypher/train_advanced_model.py).

```mermaid
graph TD
    A[pending_training.csv] --> B{Embeddings Cache Stale?}
    B -->|Yes| C[Re-encode texts via SentenceTransformer]
    B -->|No| D[Load cached embeddings.npy]
    C --> E[Save embeddings.npy]
    D --> F[LabelEncoder fit_transform]
    E --> F
    F --> G[RandomOverSampler class balancing]
    G --> H[Train MLPClassifier 512, 256]
    H --> I[Save model + encoder to sentence_transformer_clf.joblib]
```

*   **Embeddings Cache:** SentenceTransformer encodings are cached to `embeddings.npy`. If the training CSV is modified, the script compares timestamps and automatically invalidates the cache.
*   **Imbalanced Datasets:** If the `imbalanced-learn` package is installed, the training script applies a `RandomOverSampler` to balance class frequencies before training.

### 👤 Server-Side Face Recognition (Biometrics)
Located in `app/services/face_service.py`.
Cypher integrates real-time face validation for KYC onboarding and biometric Multi-Factor Authentication:
*   **Detection (YuNet):** Local ONNX detector model (`yunet.onnx`, 228 KB) locates faces in uploaded images and outputs 5 coordinates (eyes, nose, mouth corners).
*   **Alignment:** Uses the Umeyama similarity transform to normalize facial tilt/yaw into standard ArcFace coordinates (112x112 layout).
*   **Recognition (SFace):** Local ONNX recognizer model (`sface.onnx`, 9.5 MB) produces a 128-dimensional L2-normalized face vector.
*   **Matching:** A cosine similarity multiplier calculates matching distance. Scores above `FACE_MFA_THRESHOLD = 60` pass authentication.

---

## 3. Duplicate Detection System

To prevent payment fraud and administrative fatigue, Cypher implements an automated similarity index on all bug submissions.

*   **Mechanism:** Uses Term Frequency-Inverse Document Frequency (TF-IDF) representation combined with Cosine Similarity math.
*   **Text Consolidation:** The fields: `bug_title`, `bug_type`, `bug_summary`, `bug_description`, `asset_domain`, `vulnerable_parameter`, `reproduction_steps`, `poc_details`, `impact`, and `recommendation` are consolidated into a single string.
*   **Vectorization:** Vectorizes using `TfidfVectorizer(stop_words="english", max_features=1000)`.
*   **Corpus:** Compares the newly submitted report to all previously **Accepted (Confirmed)** bugs within the same bug bounty program.
*   **Similarity Threshold:** Enforces `SIMILARITY_THRESHOLD = 0.80`.
*   **Database Mapping:** Matches are inserted into the `triage` and `similar_bug` tables, alerting triage staff of overlapping reports.

---

## 4. Consensus Severity Engine

The system resolves conflicts between keyword matching, local NLP classifiers, and NVIDIA NIM analysis using a hierarchy of authority:

```mermaid
graph TD
    A[Triage TriageRecord] --> B{NIM CVSS Available?}
    B -->|Yes| C[Use NIM CVSS score]
    B -->|No| D{Fallback Keyword Map Match?}
    D -->|Yes| E[Use Keyword Map CVSS score]
    D -->|No| F[Default CVSS score 4.0]
    C --> G[Reconcile CVSS into Severity Tier]
    E --> G
    F --> G
    G --> H{Final Severity Tier}
```

### Severity Tier Mappings
*   **CVSS >= 9.0:** `CRITICAL`
*   **CVSS >= 7.0:** `HIGH`
*   **CVSS >= 4.0:** `MEDIUM`
*   **CVSS >= 0.1:** `LOW`
*   **Otherwise:** Fall back to NIM severity -> local BERT prediction -> keyword map fallback.
*   **Keyword Map Fallbacks (Regex):** Pre-mapped vulnerabilities (e.g. "RCE" maps to Critical 9.0; "SQLi" to High 8.0; "XSS" to Medium 6.0; "Open Redirect" to Low 4.0).




---

<a name="file-29-docs-03-ai-and-automation-ai-pipelines-md"></a>

## File: docs/03_ai_and_automation/AI_PIPELINES.md

---

# AI Pipelines — End-to-End Report Analysis Flow

## Document Metadata
- **Type:** Technical Pipeline Reference
- **Tags:** `ai`, `pipeline`, `nlp`, `nim`, `celery`, `automation`
- **Related Links:** [AI_ML.md](AI_ML.md), [AI_REVIEW_STATES.md](../08_flows_and_states/AI_REVIEW_STATES.md)
- **Last Updated:** 2026-05-20

---

## 1. Pipeline Overview

```mermaid
graph TD
    A[Report Submitted] --> B[Celery Task Enqueued]
    B --> C[Stage 1: NLP Text Analysis]
    C --> D[Stage 2: Duplicate Detection]
    D --> E{Duplicate Score >= 0.80?}
    E -->|Yes| F[Flag as DUPLICATE Candidate]
    E -->|No| G[Stage 3: Severity Prediction]
    G --> H[Stage 4: CVSS Estimation via NIM]
    H --> I[Stage 5: Consensus Scoring]
    I --> J[Stage 6: Queue Assignment]
    J --> K[TRIAGE_READY — Human Review]
    F --> K
```

---

## 2. Pipeline Stages Detail

### Stage 1: NLP Text Analysis
- **Model:** Local SentenceTransformer (`all-MiniLM-L6-v2`)
- **Input:** Report title + description + PoC text
- **Output:** 384-dim embedding vector + keyword extraction
- **Device:** CPU only (no GPU required)
- **Timeout:** 10 seconds max

### Stage 2: Duplicate Detection
- **Method:** TF-IDF vectorization + Cosine Similarity
- **Corpus:** All `ACCEPTED` and `IN_TRIAGE` reports within the same program
- **Threshold:** `>= 0.80` flags as duplicate candidate
- **Output:** Top-3 similar reports with similarity scores

### Stage 3: Severity Prediction
- **Model:** Local MLP classifier (3 hidden layers: 256→128→64)
- **Input:** NLP embedding vector
- **Output:** Severity category (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `INFORMATIONAL`)
- **Confidence:** Float between 0.0–1.0

### Stage 4: CVSS Estimation (NVIDIA NIM)
- **Model:** `deepseek-r1` via NVIDIA NIM API
- **Input:** Structured prompt with report text + vulnerability category
- **Output:** CVSS v3.1 base score (0.0–10.0) + reasoning chain
- **Rate Limit:** `NIM_RATE_LIMIT_PER_HOUR` (default: 20 requests/hour)
- **Fallback:** If NIM unavailable → skip, use local MLP score only

### Stage 5: Consensus Scoring
- **Logic:** Weighted average of local MLP prediction and NIM CVSS estimation
- **Weights:** NIM = 0.6, Local NLP = 0.4 (configurable via Redis)
- **Override:** If scores differ by > 2 severity levels → flag for manual review

### Stage 6: Queue Assignment
- **Input:** Final consensus severity + program priority
- **Output:** Triage queue position + auto-assignment to available staff
- **Logic:** See [QUEUE_SYNC.md](../05_realtime_and_events/QUEUE_SYNC.md)

---

## 3. Pipeline Configuration (Redis Toggles)

| Redis Key | Type | Default | Description |
|---|---|---|---|
| `nim:enabled` | Boolean | `true` | Enable/disable NIM API calls globally |
| `nim:rate_limit` | Integer | `20` | Max NIM calls per hour |
| `ai:duplicate_threshold` | Float | `0.80` | Cosine similarity threshold |
| `ai:consensus_nim_weight` | Float | `0.60` | NIM weight in consensus scoring |
| `ai:auto_duplicate_close` | Boolean | `false` | Auto-close reports >= 0.95 similarity |

---

## 4. Error Handling & Retry

| Failure | Retry Strategy | Fallback |
|---|---|---|
| NLP model load failure | 3 retries, 5s backoff | Escalate to MANUAL_REVIEW |
| NIM API timeout (30s) | 2 retries, exponential backoff | Use NLP score only |
| NIM rate limit hit | No retry — queue for next hour | Use NLP score only |
| Redis unavailable | 3 retries, 2s backoff | Use hardcoded defaults |
| Celery worker crash | Auto-restart via supervisor | Task re-queued |

---

## 5. Pipeline Execution Time (Typical)

| Stage | Duration |
|---|---|
| NLP Analysis | 2–5 seconds |
| Duplicate Check | 1–3 seconds |
| NIM API Call | 5–15 seconds |
| Consensus + Queue | < 1 second |
| **Total** | **8–24 seconds** |




---

<a name="file-30-docs-03-ai-and-automation-cvss-engine-md"></a>

## File: docs/03_ai_and_automation/CVSS_ENGINE.md

---

# CVSS Engine — Consensus Severity Scoring

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `cvss`, `scoring`, `consensus`, `nim`, `severity`
- **Related Links:** [SEVERITY_PREDICTION.md](SEVERITY_PREDICTION.md), [AI_PIPELINES.md](AI_PIPELINES.md)
- **Last Updated:** 2026-05-20

---

## 1. Consensus Architecture

```mermaid
graph TD
    NLP[Local MLP Severity] --> Consensus[Consensus Engine]
    NIM[NIM CVSS Score] --> Consensus
    Keywords[Keyword Regex Match] --> Consensus
    Consensus --> Final[Final Severity + CVSS Score]
    Final --> Queue[Triage Queue with Priority]
```

---

## 2. CVSS v3.1 Score Mapping

| CVSS Score | Severity Rating | Priority Level |
|---|---|---|
| 9.0 – 10.0 | CRITICAL | P1 — Immediate |
| 7.0 – 8.9 | HIGH | P2 — Urgent |
| 4.0 – 6.9 | MEDIUM | P3 — Normal |
| 0.1 – 3.9 | LOW | P4 — Low |
| 0.0 | INFORMATIONAL | P5 — FYI |

---

## 3. Consensus Scoring Algorithm

The final severity is computed using a weighted consensus of multiple signals:

```
Final_Score = (W_nim × NIM_Score) + (W_nlp × NLP_Score) + (W_kw × Keyword_Score)
```

### Default Weights (configurable via Redis)

| Signal | Weight | Redis Key |
|---|---|---|
| NIM CVSS Score | 0.50 | `ai:consensus_nim_weight` |
| Local MLP Score | 0.35 | `ai:consensus_nlp_weight` |
| Keyword Match Score | 0.15 | `ai:consensus_kw_weight` |

### Score Normalization
- NIM outputs a CVSS score (0.0–10.0) — used directly.
- MLP outputs a severity category — mapped to CVSS midpoint: CRITICAL=9.5, HIGH=8.0, MEDIUM=5.5, LOW=2.0, INFO=0.0.
- Keyword match produces a score based on count and severity of matched patterns (0.0–10.0 scale).

---

## 4. Keyword Regex Severity Map

| Pattern | Base Score | Category |
|---|---|---|
| `remote code execution\|rce` | 9.5 | CRITICAL |
| `sql.?injection\|sqli` | 8.5 | HIGH |
| `cross.?site.?scripting\|xss` | 7.0 | HIGH |
| `privilege.?escalation` | 8.0 | HIGH |
| `idor\|insecure.?direct` | 6.5 | MEDIUM |
| `csrf\|cross.?site.?request` | 6.0 | MEDIUM |
| `information.?disclosure` | 4.0 | MEDIUM |
| `open.?redirect` | 3.5 | LOW |
| `missing.?header` | 2.0 | LOW |

---

## 5. Authority Hierarchy (Conflict Resolution)

When MLP and NIM disagree by more than 2 severity levels:

```mermaid
graph TD
    Disagree{NLP vs NIM differ by > 2 levels?}
    Disagree -->|No| UseConsensus[Use weighted average]
    Disagree -->|Yes| FlagReview[Flag for Manual Review]
    FlagReview --> Staff{Staff Decision}
    Staff --> Override[Staff sets final severity]
```

**Override priority (highest to lowest):**
1. Staff manual assignment (always final)
2. NIM CVSS score (cloud AI with reasoning chain)
3. Local MLP prediction
4. Keyword regex match

---

## 6. NIM CVSS Prompt Template

```
Analyze the following vulnerability report and estimate a CVSS v3.1 base score.

Title: {title}
Description: {description}
Vulnerability Type: {category}
Proof of Concept: {poc_summary}

Respond with:
1. CVSS Base Score (0.0-10.0)
2. Severity Rating (CRITICAL/HIGH/MEDIUM/LOW/INFORMATIONAL)
3. Brief reasoning (2-3 sentences)
```




---

<a name="file-31-docs-03-ai-and-automation-duplicate-detection-md"></a>

## File: docs/03_ai_and_automation/DUPLICATE_DETECTION.md

---

# Duplicate Detection — TF-IDF Cosine Similarity Engine

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `duplicate`, `tfidf`, `cosine-similarity`, `detection`
- **Related Links:** [AI_PIPELINES.md](AI_PIPELINES.md), [REPORT_STATES.md](../08_flows_and_states/REPORT_STATES.md)
- **Last Updated:** 2026-05-23

---

## 1. Detection Flow

```mermaid
graph TD
    New[New Report Submitted] --> Vectorize[TF-IDF Vectorize New Report]
    Corpus[(Existing Report Corpus)] --> Matrix[TF-IDF Corpus Matrix]
    Vectorize --> Compare[Cosine Similarity Against Corpus]
    Compare --> Score{Max Score >= 0.80?}
    Score -->|Yes| Flag[Flag as DUPLICATE Candidate]
    Score -->|No| Pass[Continue to Triage Process]
    Flag --> Relate[Write Similar_Bug link to Database]
```

---

## 2. TF-IDF Configuration

| Parameter | Value |
|---|---|
| **Vectorizer** | `sklearn.feature_extraction.text.TfidfVectorizer` |
| **Max Features** | 1,000 |
| **Stop Words** | `"english"` |
| **Input Fields** | `bug_title`, `bug_type`, `bug_summary`, `bug_description`, `asset_domain`, `vulnerable_parameter`, `reproduction_steps`, `poc_details`, `impact`, `recommendation` |

---

## 3. Corpus Scope

The comparison corpus is scoped strictly to prevent false positives:

| Filter | Rule |
|---|---|
| **Same Program** | Only compare within the same program's reports (`Vulnerability_Report.program_id == report.program_id`) |
| **Status Filter** | Include `BugStatus.CONFIRMED` reports only |
| **Time Trigger** | Automatically scheduled via Celery background tasks on new non-draft submissions or updates |

---

## 4. Similarity Scoring

The calculation uses `scikit-learn` to compute the cosine similarity of the sparse vectors:

```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Initialize vectorizer
vectorizer = TfidfVectorizer(stop_words="english", max_features=1000)

# Build text list containing existing bugs + incoming new bug
all_texts = [_get_bug_text(b) for b in confirmed_bugs]
all_texts.append(new_bug_text)

# Run vectorization
tfidf_matrix = vectorizer.fit_transform(all_texts)

# Slice vectors
new_vec = tfidf_matrix[-1]
existing_vecs = tfidf_matrix[:-1]

# Calculate cosine similarities
similarities = cosine_similarity(new_vec, existing_vecs)[0]
```

---

## 5. Threshold Rules

| Similarity Score | Action |
|---|---|
| `>= 0.80` | Flag as DUPLICATE candidate — links are created in the `similar_bug` table, and triage reviews the match. |
| `< 0.80` | Passed — no duplicate candidate flagged. |

---

## 6. Output Database Schema

When a duplicate is detected, a link is saved in the `similar_bug` table:

```sql
CREATE TABLE similar_bug (
    id UUID PRIMARY KEY,
    triage_id UUID REFERENCES triage(triage_id) ON DELETE CASCADE,
    similar_bug_id UUID REFERENCES bug(bug_id) ON DELETE CASCADE,
    similarity_score FLOAT NOT NULL,
    created_at TIMESTAMP
);
```

---

## 7. Known Limitations

- **Syntactic Matcher**: TF-IDF relies on exact term overlap (keywords). It does not understand synonyms or semantic equivalents.
- **Style-sensitive**: Reports describing the same bug in completely different words may bypass this syntactic detector.
- **Mitigation**: Swapping to SentenceTransformers (`all-MiniLM-L6-v2`) dense vector embeddings is recommended to capture semantic equivalents (contextual similarity) as a secondary check.




---

<a name="file-32-docs-03-ai-and-automation-nlp-engine-md"></a>

## File: docs/03_ai_and_automation/NLP_ENGINE.md

---

# NLP Engine — Local Text Analysis Models

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `nlp`, `sentence-transformer`, `mlp`, `embedding`, `cpu`
- **Related Links:** [AI_PIPELINES.md](AI_PIPELINES.md), [SEVERITY_PREDICTION.md](SEVERITY_PREDICTION.md)
- **Last Updated:** 2026-05-20

---

## 1. Architecture

```mermaid
graph LR
    Input[Report Text] --> Tokenizer[SentenceTransformer Tokenizer]
    Tokenizer --> Encoder[all-MiniLM-L6-v2 Encoder]
    Encoder --> Embedding[384-dim Embedding Vector]
    Embedding --> MLP[MLP Severity Classifier]
    Embedding --> TFIDF[TF-IDF Duplicate Checker]
    MLP --> Severity[Predicted Severity Label]
    TFIDF --> Score[Cosine Similarity Score]
```

---

## 2. SentenceTransformer Model

| Property | Value |
|---|---|
| **Model Name** | `all-MiniLM-L6-v2` |
| **Source** | HuggingFace `sentence-transformers` |
| **Embedding Dim** | 384 |
| **Max Sequence Length** | 256 tokens |
| **Device** | CPU only (`torch.device("cpu")`) |
| **Cache Location** | `cypher-backend/ml_models/sentence_transformer/` |
| **Load Time** | ~3 seconds (first load, cached after) |

### Text Preprocessing
1. Concatenate: `title + " " + description + " " + poc_text`
2. Strip HTML tags and markdown formatting
3. Truncate to 256 tokens (model max)
4. Encode to 384-dim float32 vector

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer('all-MiniLM-L6-v2', device='cpu')
embedding = model.encode(preprocessed_text, normalize_embeddings=True)
```

---

## 3. Keyword Extraction

In addition to embeddings, the NLP engine extracts security-relevant keywords:

| Category | Keywords |
|---|---|
| **Injection** | `sql injection`, `sqli`, `xss`, `csrf`, `command injection`, `ldap injection` |
| **Auth** | `broken authentication`, `session fixation`, `privilege escalation`, `idor` |
| **Crypto** | `weak cipher`, `cleartext`, `insecure tls`, `certificate pinning` |
| **Config** | `misconfiguration`, `default credentials`, `exposed admin`, `debug mode` |
| **Data** | `data leak`, `pii exposure`, `sensitive data`, `information disclosure` |

Keywords are matched using regex patterns and influence the severity prediction as feature inputs to the MLP classifier.

---

## 4. Model Caching Strategy

- Models are loaded **once** at Celery worker startup and cached in memory.
- If model files are missing, they are auto-downloaded from HuggingFace on first use.
- Model cache is persisted to disk at `ml_models/` to survive worker restarts.
- Memory footprint: ~90 MB per loaded model instance.

---

## 5. Performance Metrics

| Metric | Value |
|---|---|
| Encoding time (single report) | 50–200 ms |
| Batch encoding (10 reports) | 300–800 ms |
| Memory usage | ~90 MB |
| CPU cores utilized | 1–2 (no multi-threading lock) |




---

<a name="file-33-docs-03-ai-and-automation-severity-prediction-md"></a>

## File: docs/03_ai_and_automation/SEVERITY_PREDICTION.md

---

# Severity Prediction — Local MLP Classifier

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `severity`, `mlp`, `classifier`, `prediction`, `cpu`, `scikit-learn`
- **Related Links:** [NLP_ENGINE.md](NLP_ENGINE.md), [CVSS_ENGINE.md](CVSS_ENGINE.md)
- **Last Updated:** 2026-05-23

---

## 1. Model Architecture

```mermaid
graph LR
    Input[384-dim Embedding] --> H1[Hidden Layer 1: 512 neurons, ReLU]
    H1 --> H2[Hidden Layer 2: 256 neurons, ReLU]
    H2 --> Out[Output Layer: 4 neurons, Softmax]
    Out --> Label[CRITICAL / HIGH / MEDIUM / LOW]
```

---

## 2. Model Specification

| Property | Value |
|---|---|
| **Type** | Multi-Layer Perceptron (MLP) |
| **Framework** | scikit-learn |
| **Input Dimension** | 384 (from SentenceTransformer `all-MiniLM-L6-v2` embedding) |
| **Hidden Layers** | 2 (512 → 256) |
| **Activation** | ReLU (hidden), Softmax (output, resolved via `predict_proba`) |
| **Output Classes** | 4 (CRITICAL, HIGH, MEDIUM, LOW) |
| **Device** | CPU for inference, GPU/CPU for training |
| **Model File** | `ML_Cypher/models/sentence_transformer_clf.joblib` |
| **File Size** | ~3.9 MB |

---

## 3. Training Data

| Property | Value |
|---|---|
| **Source** | Consolidated `pending_training.csv` dataset (151,624 reports, including original bugs + mapped NVD CVEs) |
| **Labels** | Confirmed bug severities |
| **Split** | 80% train / 20% test |
| **Class Balancing** | `RandomOverSampler` from `imbalanced-learn` (fixes low/critical under-representation) |
| **Training Environment** | Google Colab (GPU-accelerated) |

---

## 4. Inference Pipeline

The inference pipeline runs locally on CPU using global memory caching to achieve sub-millisecond predictions.

```python
import joblib
from sentence_transformers import SentenceTransformer

# Load serialized model payload
payload = joblib.load('ML_Cypher/models/sentence_transformer_clf.joblib')
clf = payload['model']
le = payload['label_encoder']

# Generate dense embedding
embedder = SentenceTransformer("all-MiniLM-L6-v2", device="cpu")
embedding = embedder.encode([combined_text], show_progress_bar=False)

# Predict numeric class index and decode it
pred_idx = clf.predict(embedding)[0]
severity_label = le.inverse_transform([pred_idx])[0]

# Calculate confidence score
probs = clf.predict_proba(embedding)[0]
confidence = float(probs[pred_idx])
```

---

## 5. Output Format

```json
{
  "predicted_severity": "CRITICAL",
  "confidence": 0.9998,
  "probabilities": {
    "CRITICAL": 0.9998,
    "HIGH": 0.0001,
    "MEDIUM": 0.0001,
    "LOW": 0.0000
  }
}
```

---

## 6. Confidence-Based Actions

| Confidence | Action |
|---|---|
| >= 0.90 | High confidence — auto-suggest to triage staff |
| 0.70–0.89 | Medium confidence — suggest with "Review Recommended" flag |
| < 0.70 | Low confidence — suggested with low-certainty caution flag |

---

## 7. Model Strengths & Limitations

* **Balanced Recall**: Thanks to `RandomOverSampler` class balancing, the model has balanced recall (~90%) across all 4 classes (LOW, MEDIUM, HIGH, CRITICAL).
* **Speed**: Uses global caching in [advanced_severity_classifier.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/ML_Cypher/advanced_severity_classifier.py) to avoid reloading PyTorch/SentenceTransformers on every API call.
* **Context length**: The SentenceTransformer has a 512-token limit. Text exceeding this limit is truncated during vector generation.




---

<a name="file-34-docs-04-security-and-vpn-access-control-md"></a>

## File: docs/04_security_and_vpn/ACCESS_CONTROL.md

---

# Access Control — RBAC Rules & Route Guards

## Document Metadata
- **Type:** Security Reference
- **Tags:** `rbac`, `access-control`, `roles`, `guards`, `authorization`
- **Related Links:** [PERMISSIONS_MATRIX.md](../01_core_system/PERMISSIONS_MATRIX.md), [SECURITY.md](SECURITY.md)
- **Last Updated:** 2026-05-20

---

## 1. RBAC Architecture

```mermaid
graph TD
    Request[HTTP Request] --> JWT[JWT Token Extraction]
    JWT --> Decode[Decode & Validate]
    Decode --> Role[Extract Role Claim]
    Role --> Guard{Route Guard Check}
    Guard -->|Authorized| Handler[Route Handler]
    Guard -->|Unauthorized| Deny[403 Forbidden]
```

---

## 2. Role Definitions

| Role | Database Value | JWT Claim | Description |
|---|---|---|---|
| Researcher | `researcher` | `role: "researcher"` | External security analyst |
| Org Member | `org_member` | `role: "org_member"` | Organization staff |
| Triage Staff | `staff` | `role: "staff"` | Platform triage reviewer |
| Admin | `admin` | `role: "admin"` | Platform administrator |

---

## 3. Route Guard Implementation

```python
# cypher-backend/app/dependencies.py

def require_role(*allowed_roles):
    def dependency(current_user: User = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return Depends(dependency)

def require_verified_user():
    def dependency(current_user: User = Depends(get_current_user)):
        if current_user.status != "ACTIVE":
            raise HTTPException(status_code=403, detail="Account not verified")
        return current_user
    return Depends(dependency)

def require_org_membership(org_id: UUID):
    def dependency(current_user: User = Depends(get_current_user)):
        if not is_org_member(current_user.id, org_id):
            raise HTTPException(status_code=403, detail="Not a member of this organization")
        return current_user
    return Depends(dependency)
```

---

## 4. Route Protection Matrix

| Route Prefix | Guard | Roles |
|---|---|---|
| `/auth/*` | None (public) | All |
| `/users/me` | `require_auth` | All authenticated |
| `/researcher/*` | `require_role("researcher")` | Researcher |
| `/org/*` | `require_role("org_member")` | Org Member |
| `/triage/*` | `require_role("staff")` | Triage Staff |
| `/admin/*` | `require_role("admin")` | Admin |
| `/programs` (GET) | `require_auth` | All authenticated |
| `/programs` (POST) | `require_role("org_member")` | Org Member |
| `/reports` (POST) | `require_role("researcher")` + `require_verified_user` | Verified Researcher |
| `/vpn/*` | `require_role("researcher")` + `require_verified_user` | Verified Researcher |

---

## 5. Frontend Route Guards

```javascript
// React Router guard component
const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user } = useAuthStore();
  
  if (!user) return <Navigate to="/login" />;
  if (!allowedRoles.includes(user.role)) return <Navigate to="/unauthorized" />;
  
  return children;
};

// Usage
<Route path="/admin/*" element={
  <ProtectedRoute allowedRoles={["admin"]}>
    <AdminLayout />
  </ProtectedRoute>
} />
```

---

## 6. Resource-Level Access Control

Beyond role-based guards, some resources check ownership:

| Resource | Rule |
|---|---|
| Reports | Researchers see only their own; Org sees reports for their programs; Staff sees assigned queue |
| Programs | Org sees only their own; Researchers see published + applied |
| Wallet | Users see only their own wallet |
| KYC Docs | Researchers see own; Admin sees all |
| Audit Logs | Admin only |




---

<a name="file-35-docs-04-security-and-vpn-audit-logging-md"></a>

## File: docs/04_security_and_vpn/AUDIT_LOGGING.md

---

# Audit Logging — Event Schema & Database Trail

## Document Metadata
- **Type:** Security Reference
- **Tags:** `audit`, `logging`, `trail`, `compliance`, `database`
- **Related Links:** [ACTIVITY_FEED.md](../05_realtime_and_events/ACTIVITY_FEED.md), [INCIDENT_RESPONSE.md](INCIDENT_RESPONSE.md)
- **Last Updated:** 2026-05-20

---

## 1. Audit Log Table Schema

```sql
CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id        UUID REFERENCES users(id),
    actor_role      VARCHAR(20) NOT NULL,
    action          VARCHAR(100) NOT NULL,
    target_type     VARCHAR(50),
    target_id       UUID,
    old_value       JSONB,
    new_value       JSONB,
    ip_address      INET,
    user_agent      TEXT,
    metadata        JSONB DEFAULT '{}',
    created_at      TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_audit_actor ON audit_logs(actor_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_target ON audit_logs(target_type, target_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at);
```

---

## 2. Logged Actions

### Authentication
| Action | Trigger |
|---|---|
| `auth.login` | Successful login |
| `auth.login_failed` | Failed login attempt |
| `auth.mfa_verified` | MFA challenge completed |
| `auth.mfa_failed` | MFA challenge failed |
| `auth.password_reset` | Password changed via reset flow |
| `auth.token_refresh` | JWT token refreshed |

### User Management
| Action | Trigger |
|---|---|
| `user.created` | New user registration |
| `user.updated` | Profile fields modified |
| `user.suspended` | Admin suspended account |
| `user.banned` | Admin permanently banned account |
| `user.reactivated` | Admin lifted suspension |
| `user.kyc_submitted` | KYC documents uploaded |
| `user.kyc_approved` | Admin approved KYC |
| `user.kyc_rejected` | Admin rejected KYC |

### Financial
| Action | Trigger |
|---|---|
| `escrow.funded` | Org deposited to escrow wallet |
| `payout.authorized` | Org released bounty payment |
| `payout.disputed` | Dispute opened on payment |
| `withdrawal.requested` | Researcher requested withdrawal |
| `withdrawal.approved` | Admin approved withdrawal |
| `withdrawal.rejected` | Admin rejected withdrawal |

### VPN
| Action | Trigger |
|---|---|
| `vpn.session_started` | Tunnel activated |
| `vpn.session_terminated` | Tunnel closed (manual or timeout) |
| `vpn.session_revoked` | Admin force-terminated session |
| `vpn.anomaly_detected` | Traffic anomaly flagged |

### Admin
| Action | Trigger |
|---|---|
| `admin.nim_toggled` | NIM API enabled/disabled |
| `admin.config_changed` | System configuration modified |
| `admin.user_impersonated` | Admin viewed user context |

---

## 3. Immutability Rules

- Audit log rows are **INSERT-only** — no updates or deletes allowed.
- Database role for the application has `REVOKE DELETE, UPDATE ON audit_logs`.
- Backup audit logs are replicated to a separate read-only database for compliance.

---

## 4. Query Examples

```sql
-- Find all admin actions in the last 24 hours
SELECT * FROM audit_logs
WHERE actor_role = 'admin' AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- Trace all actions on a specific report
SELECT * FROM audit_logs
WHERE target_type = 'vulnerability_report' AND target_id = 'report-uuid'
ORDER BY created_at ASC;

-- Find failed login attempts from an IP
SELECT * FROM audit_logs
WHERE action = 'auth.login_failed' AND ip_address = '192.168.1.100'
ORDER BY created_at DESC;
```

---

## 5. Retention

| Category | Retention Period |
|---|---|
| Authentication events | 2 years |
| Financial events | 5 years |
| VPN events | 1 year |
| General admin actions | 2 years |




---

<a name="file-36-docs-04-security-and-vpn-incident-response-md"></a>

## File: docs/04_security_and_vpn/INCIDENT_RESPONSE.md

---

# Incident Response — Security Incident Playbook

## Document Metadata
- **Type:** Security Playbook
- **Tags:** `incident`, `response`, `breach`, `playbook`, `security`
- **Related Links:** [THREAT_MODEL.md](THREAT_MODEL.md), [AUDIT_LOGGING.md](AUDIT_LOGGING.md)
- **Last Updated:** 2026-05-20

---

## 1. Incident Classification

| Severity | Description | Response Time | Example |
|---|---|---|---|
| **SEV-1** | Active data breach or system compromise | < 15 minutes | KYC documents exfiltrated |
| **SEV-2** | Vulnerability exploited, no data loss confirmed | < 1 hour | Unauthorized API access detected |
| **SEV-3** | Suspicious activity, investigation needed | < 4 hours | Unusual login patterns |
| **SEV-4** | Policy violation, low risk | < 24 hours | Failed rate limit bypass attempts |

---

## 2. Response Flow

```mermaid
graph TD
    Detect[1. Detection] --> Classify[2. Classification]
    Classify --> Contain[3. Containment]
    Contain --> Investigate[4. Investigation]
    Investigate --> Remediate[5. Remediation]
    Remediate --> Recover[6. Recovery]
    Recover --> Review[7. Post-Incident Review]
```

---

## 3. Playbook: Data Breach

1. **Contain:** Immediately revoke all active JWT tokens (Redis flush of token blacklist)
2. **Isolate:** Disable affected user accounts (`status = SUSPENDED`)
3. **Preserve:** Snapshot all audit logs for the affected time window
4. **Notify:** Alert all platform admins via system notification
5. **Investigate:** Trace access patterns through audit logs — identify entry point
6. **Remediate:** Patch vulnerability, rotate JWT secret key, rotate database credentials
7. **Recover:** Re-enable services, force all users to re-authenticate
8. **Report:** Document findings in incident report

---

## 4. Playbook: Rogue Researcher Isolation

1. **Detect:** Anomaly detection flags suspicious VPN traffic or report patterns
2. **Suspend:** Set researcher status to `SUSPENDED` — immediate JWT blacklist
3. **Revoke VPN:** Remove WireGuard peer from all active routing tables
4. **Freeze Wallet:** Block all pending withdrawals
5. **Review:** Admin examines all reports, VPN logs, and communication threads
6. **Decision:** Ban permanently or lift suspension with warning

---

## 5. Playbook: Key Rotation

### JWT Secret Key
```bash
# Generate new secret
python -c "import secrets; print(secrets.token_hex(32))"

# Update .env
SECRET_KEY=<new_key>

# Restart backend — all existing tokens invalidated automatically
```

### Database Credentials
1. Create new database user with same permissions
2. Update `DATABASE_URL` in `.env`
3. Restart backend
4. Drop old database user
5. Verify connections in health check

### WireGuard Keys
1. Generate new server keypair
2. Update `VPN_SERVER_PUBLIC_KEY` in `.env`
3. Revoke all active VPN sessions
4. All researchers must re-download VPN configs

---

## 6. Communication Matrix

| Audience | SEV-1 | SEV-2 | SEV-3 | SEV-4 |
|---|:---:|:---:|:---:|:---:|
| Platform Admins | Immediate | < 1h | < 4h | Daily digest |
| Affected Users | < 1h | < 4h | If needed | No |
| All Users | If data affected | No | No | No |
| Legal/Compliance | < 24h | If needed | No | No |




---

<a name="file-37-docs-04-security-and-vpn-security-md"></a>

## File: docs/04_security_and_vpn/SECURITY.md

---

# SECURITY.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Architecture & System
- **Tags:** `documentation`, `security`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> Security implementation reference. Describes how authentication, authorization, encryption, and audit controls are implemented in this codebase.

---

## 1. Authentication

### JWT Tokens
**Algorithm:** HS256 (`settings.ALGORITHM`)  
**Secret:** `settings.SECRET_KEY` — must be overridden in `.env` with a 64+ character random string.  
**Implementation:** `app/utils/security.py`

| Token type | Expiry | Payload |
|---|---|---|
| Access token | 30 min (`ACCESS_TOKEN_EXPIRE_MINUTES`) | `{sub: user_id, exp: timestamp, type: "access"}` |
| Refresh token | 7 days (`REFRESH_TOKEN_EXPIRE_DAYS`) | `{sub: user_id, exp: timestamp, type: "refresh"}` |
| Email verify | 24 hours | `{sub: user_id, exp: timestamp, type: "email_verify"}` |
| Password reset | 1 hour | `{sub: user_id, exp: timestamp, type: "password_reset"}` |
| MFA session | 5 min | `{sub: user_id, mfa_pending: true, exp: timestamp}` |

**Functions:**
- `create_access_token(data, expires_delta?)` → signed JWT string
- `create_refresh_token(data)` → signed JWT string
- `decode_token(token)` → payload dict or raises 401

**Refresh token cookie** (set on login, cleared on logout):
```python
response.set_cookie(
    key="refresh_token",
    value=refresh_token,
    httponly=True,        # prevents JS access (XSS protection)
    samesite="lax",       # CSRF protection
    max_age=60 * 60 * 24 * 7,
)
```

---

## 2. Password Security

**Library:** `passlib` with bcrypt  
**Rounds:** 12 (`CryptContext(schemes=["bcrypt"], bcrypt__rounds=12)`)  
**Functions:** `hash_password(plain)`, `verify_password(plain, hashed)` in `app/utils/security.py`

Passwords are never stored in plaintext. `verify_password` uses constant-time comparison to prevent timing attacks.

---

## 3. Multi-Factor Authentication

Four supported methods — user-selectable via `user.mfa_method`:

| Method | Delivery | Library |
|---|---|---|
| `TOTP` | Authenticator app (Google Auth, Authy) | `pyotp` |
| `EMAIL` | OTP to registered email | Internal email service |
| `SMS` | Phone number verification via Firebase phone auth | `firebase-admin` |
| `FACE_ID` | Biometric face comparison against stored KYC selfie | `onnxruntime` (YuNet + SFace) |

**OTP expiry:** 5 minutes for EMAIL (`OTP_EXPIRE_MINUTES = 5`); Firebase phone tokens have their own TTL.

**Phone verification requirement:** A user's phone number must be verified (`user.phone_verified = true`) before SMS MFA can be enabled. See [Firebase Phone Verification](#firebase-phone-verification) below.

**Login flow with MFA:**
1. `POST /auth/login` — validates password, returns `session_token` (`mfa_pending: true`)
2. `POST /auth/login/2fa` — validates credential against session token; on success returns access + refresh tokens

**Lockout logic** (`app/routers/auth.py`):
- `MAX_OTP_ATTEMPTS = 5` — failed verifications before lockout
- `OTP_LOCKOUT_MINUTES = 15` — cooldown duration
- After 5 failures: `user.mfa_otp_locked_until` is set; subsequent attempts receive HTTP 429
- Successful verification calls `_reset_otp_attempts()` which clears the counter and lockout timestamp

### Firebase Phone Auth (SMS MFA login)

Used during login for users whose `mfa_method` is `SMS`.

1. `POST /auth/send-mfa-code` — returns `{"message": "firebase", "phone_number": "..."}` for phone methods
2. Client completes phone verification via Firebase SDK and receives a Firebase ID token
3. `POST /auth/login/2fa` — submits `{firebase_token}` — backend validates via `firebase_service.verify_firebase_phone_token()` and issues access + refresh tokens

**Implementation:** `app/services/firebase_service.py`  
**Config key:** `FIREBASE_SERVICE_ACCOUNT_JSON` — JSON string of the Firebase service account credentials. If not set, Firebase verification is skipped and the function returns `None` (phone MFA will always fail gracefully in that state).

### Firebase Phone Verification

Before SMS MFA can be enabled, the user's phone number must be confirmed as reachable. This is a two-step flow distinct from the MFA login flow above:

1. `POST /auth/phone-verify/send` — requires a valid access token. Checks that the user has a phone number on their profile and returns `{"method": "firebase", "phone_number": "..."}`. The client then initiates the Firebase Phone Auth challenge (sends the OTP SMS) entirely client-side via the Firebase SDK.
2. `POST /auth/phone-verify/check` — requires a valid access token. Body: `{firebase_token: "<Firebase ID token>"}`. The backend calls `firebase_service.verify_firebase_phone_token()` to extract the phone number from the token, then `compare_phones()` to confirm it matches `user.phone_number`. On success, sets `user.phone_verified = True` and writes a `PHONE_VERIFIED` audit event.

After verification, the user may call `POST /auth/enable-mfa/sms` to activate SMS 2FA.

**Implementation:** `app/routers/auth.py` (`phone_verify_send`, `phone_verify_check`)  
**Service:** `app/services/firebase_service.py` (`verify_firebase_phone_token`)

### Face ID MFA

Face ID is a biometric second factor available exclusively to researchers with an approved KYC submission.

**Enabling Face ID:**

`POST /auth/enable-mfa/face` — requires a valid access token. Checks:
1. `user.is_verified = True` (email verified)
2. An approved `KYCVerificationReport` record exists for the user with a non-null `selfie_path`

On success: sets `user.mfa_method = FACE_ID`, `user.mfa_enabled = True`, and writes a `MFA_METHOD_FACE_ID` audit event. The stored KYC selfie becomes the permanent reference image for all future Face ID logins.

**Login with Face ID:**

1. `POST /auth/login` — returns `session_token` (`mfa_pending: true`) and `mfa_method: "FACE_ID"`
2. (Optional) `GET /auth/face-mfa/selfie?session_token=<token>` — returns the user's stored KYC selfie as a base64 string (`{selfie_b64: "..."}`). Protected by the MFA session token. Intended for client-side display to guide the user into frame; the actual comparison is always server-side.
3. `POST /auth/login/2fa` — body: `{session_token, face_image: "<base64 JPEG>"}`. The backend:
   - Decodes the base64 image into a temporary file
   - Calls `face_service.compare_faces(kyc_selfie_path, tmp_path)` → returns a score 0–100
   - Deletes the temporary file immediately after comparison
   - Rejects with HTTP 401 if `score < FACE_MFA_THRESHOLD` (60.0)

**Face recognition engine** (`app/services/face_service.py`):
- **Detector:** YuNet (anchor-free, `yunet.onnx` — 228 KB, OpenCV Zoo)
- **Recognizer:** SFace INT8 (`sface.onnx` — 9.5 MB, OpenCV Zoo)
- **Runtime:** `onnxruntime` (CPU only, 2 threads)
- **Alignment:** Umeyama similarity transform to canonical 112×112 ArcFace layout using 5 facial landmarks
- **Score:** Cosine similarity of L2-normalised 128-d embeddings, scaled to 0–100

| Score range | Interpretation |
|---|---|
| 65–98 | Same person (typical match) |
| 0–45 | Different person |
| 60 | MFA acceptance threshold (`FACE_MFA_THRESHOLD` in `auth.py`) |

**Threshold note:** `FACE_MFA_THRESHOLD = 60.0` (hardcoded in `app/routers/auth.py`) is intentionally lower than `KYC_FACE_MATCH_THRESHOLD = 85.0` (`config.py`) — KYC requires a stricter match during identity onboarding; MFA allows for natural variation in live selfies captured at login time.

**Model files:** `app/services/face_models/yunet.onnx`, `app/services/face_models/sface.onnx` — must be present for Face ID to function. If models are missing, `compare_faces()` raises `RuntimeError` and the endpoint returns HTTP 503.

---

## 4. Role-Based Access Control

**Implementation:** `app/dependencies.py`

```python
# Require any authenticated user
current_user: User = Depends(get_current_user)

# Require specific role(s)
current_user: User = require_role(UserType.ADMIN)
current_user: User = require_role(UserType.RESEARCHER, UserType.STAFF)

# Optional auth (public endpoints)
current_user: Optional[User] = Depends(get_optional_user)
```

`get_current_user` validates the JWT, checks `user.is_active = True` and `user.deleted_at = None`, and raises HTTP 401 if any check fails.

**Two-layer RBAC:**
1. `user.user_type` — broad role: `RESEARCHER`, `ORG_MEMBER`, `STAFF`, `ADMIN`
2. Sub-role columns: `staff.staff_type` (TRIAGE/SUPPORT/MODERATOR), `admin.admin_level` (SUPER_ADMIN/ADMIN/MODERATOR)

Route-level guards check `user_type`; business logic checks sub-roles for fine-grained control.

---

## 5. Audit Logging

**Function:** `write_audit()` in `app/utils/audit.py`  
**Table:** `audit_log` (append-only; never modified after insert)

```python
write_audit(
    db, action, user_id=None, target_entity=None, target_entity_id=None,
    old_payload=None, new_payload=None, ip_address=None, user_agent=None
)
```

**Audited action types (26+):**

| Category | Actions |
|---|---|
| Auth | `USER_REGISTERED`, `PASSWORD_RESET`, `PASSWORD_CHANGED`, `MFA_ENABLED`, `MFA_DISABLED`, `MFA_METHOD_EMAIL/SMS/FACE_ID`, `PHONE_VERIFY_SENT`, `PHONE_VERIFIED` |
| Organization | `ORG_CREATED`, `ORG_ONBOARDING_COMPLETED`, `ORG_DOC_SUBMITTED` |
| Program | `PROGRAM_CREATED`, `PROGRAM_UPDATED`, `PROGRAM_STATUS_CHANGED` |
| Application | `APPLICATION_SUBMITTED`, `APPLICATION_SELECTED`, `APPLICATION_ACCEPTED_BY_RESEARCHER`, `SELECTION_CANCELLED`, `RESEARCHER_DIRECTLY_INVITED` |
| Reports | `REPORT_SUBMITTED`, `ORG_ACCEPT_REPORT`, `ORG_REJECT_REPORT` |
| Finance | `WITHDRAWAL_REQUESTED`, `ESCROW_FUNDS_HELD`, `ESCROW_CANCELLED_BY_ORG`, `DOWN_PAYMENT_CREATED`, `FINAL_PAYMENT_COMPLETED` |
| Other | `NDA_SIGNED`, `DISPUTE_RESOLVED`, `PROFILE_UPDATED`, `TRIAGE_*` |

Each log row captures: `user_id`, `action`, `target_entity`, `target_entity_id`, `old_payload` (JSON), `new_payload` (JSON), `ip_address`, `user_agent`, `timestamp`.

---

## 6. Sensitive Fields

The following fields are marked for AES-256 encryption using the `cryptography` library. **Encryption is not yet implemented in application code** — it is planned before production deployment.

| Model | Field | Sensitivity |
|---|---|---|
| `Withdrawal` | `account_details` | Bank account / mobile wallet credentials |
| `Vulnerability_Report` | `account_details` | Test account credentials submitted with bug report |
| `Researcher` | `id_number` | National ID / passport number |
| `Organization` | `registration_number` | Business registration number |

Until encryption is implemented, these fields must not be exposed in API responses and should be treated as restricted in any database access.

---

## 7. File Upload Security

**Max size:** 10 MB (`MAX_UPLOAD_SIZE_MB`); 5 MB for profile pictures  
**Storage:** Files are renamed with UUIDs before writing to prevent path traversal attacks  
**MIME validation:** Whitelist enforced per endpoint via `python-magic`

| Endpoint | Allowed MIME types |
|---|---|
| `/users/me/documents` | `image/jpeg`, `image/png`, `application/pdf` |
| `/users/me/profile-picture` | `image/jpeg`, `image/png`, `image/webp` |
| `/users/me/certifications/upload` | `image/jpeg`, `image/png`, `image/webp`, `application/pdf` |
| `/reports/{id}/attachments` | `image/png`, `image/jpeg`, `image/gif`, `application/pdf` |
| `/organizations/{id}/verify-documents` | `application/pdf`, `image/jpeg`, `image/png`, `image/webp` |

**Upload subdirectories:**
```
uploads/
  documents/        ← org KYC docs, signed NDAs
  attachments/      ← report screenshots and proof-of-concept files
  profile_pics/     ← researcher/org profile pictures
  certificates/     ← researcher certification files
  kyc/              ← researcher identity images (id_front, id_back, selfie)
  org_docs/         ← organization verification documents
```

---

## 8. CORS

**Configuration:** `app/main.py`

```python
allow_origins=[
    settings.FRONTEND_URL,           # set via FRONTEND_URL env var
    settings.FRONTEND_URL.rstrip("/"),
    "https://www.cypherplatfrom.me", # production frontend
    "https://cypherplatfrom.me",     # production frontend (apex)
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]
allow_credentials=True
allow_methods=["*"]
allow_headers=["*"]
```

The production domain `cypherplatfrom.me` is hardcoded. `FRONTEND_URL` on Railway should be set to `https://cypherplatfrom.me`. The `localhost` origins are only reachable from a local network and do not present a meaningful CORS security risk in production.

---

## 9. KYC Security

**Rate limiting:** `KYC_MAX_SUBMISSIONS_PER_DAY = 3` per user per UTC day  
**Face match threshold:** `KYC_FACE_MATCH_THRESHOLD = 85.0` (minimum confidence to pass automated check; configurable via `.env`)  
**Storage:** Images stored under `uploads/kyc/{user_id}/` — not publicly accessible without a direct URL  
**Pipeline:** OCR + face match run asynchronously via Celery; result moves to `PENDING_ADMIN_REVIEW` for human review before approval  
**Toggle:** `KYC_ENABLE_REAL_OCR = false` by default — set to `true` to use EasyOCR extraction in production.

Note: the KYC face match threshold (85.0) is intentionally stricter than the Face ID MFA threshold (60.0). See [Face ID MFA](#face-id-mfa) for the distinction.

---

## 10. VPN Session Security

VPN access supports two modes:
- **Org-managed**: encrypted credential upload/reveal/download via `/vpn/credentials*`
- **Cypher-managed**: generated credentials and optional wg-easy peer config

Session monitoring infrastructure is in place:

**Session logging** (`vpn_session_log` table):
- Tracks `source_ip`, `assigned_vpn_ip`, `connected_at`, `disconnected_at`, `bytes_transferred`
- `anomaly_flags` (JSON) — list of triggered anomaly rules
- `mfa_verified` — MFA confirmation required before session is trusted
- `compliance_status` — Allow / Quarantine / Block from device posture check

**Device compliance** (`vpn_device_compliance` table):
- Posture checks: antivirus up-to-date, OS patched, disk encryption, firewall active
- `failed_checks` (JSON), `remediation` (Allow/Quarantine/Block)

**Anomaly thresholds** (`config.py`):
| Setting | Default | Meaning |
|---|---|---|
| `VPN_BUSINESS_HOURS_START` | `8` | 08:00 UTC — outside-hours flag |
| `VPN_BUSINESS_HOURS_END` | `20` | 20:00 UTC |
| `VPN_HIGH_TRANSFER_BYTES` | `1_073_741_824` | 1 GB — high-transfer anomaly flag |

---

## 11. Security Checklist

When adding features, verify:

- [ ] Protected routes use `get_current_user` or `require_role()` — no unguarded sensitive endpoints
- [ ] Business logic is in the service layer — routers do not make auth decisions
- [ ] Sensitive mutations are audit-logged via `write_audit()`
- [ ] File uploads validate MIME type and size before writing to disk
- [ ] No secrets, API keys, or credentials are hardcoded — all go in `.env`
- [ ] Plaintext passwords, OTP codes, and account credentials are never stored unencrypted
- [ ] `.env` is git-ignored and never committed
- [ ] JWT token type is validated (`type == "access"`) before trusting a token

---

## Related

- [ARCHITECTURE.md](ARCHITECTURE.md) — auth flow and system design
- [CONVENTIONS.md](CONVENTIONS.md) — always/never rules for developers
- [DATABASE.md](DATABASE.md) — audit_log and sensitive field schemas

---

*Last updated: 2026-05-09*




---

<a name="file-38-docs-04-security-and-vpn-session-management-md"></a>

## File: docs/04_security_and_vpn/SESSION_MANAGEMENT.md

---

# Session Management — Token Lifecycle & Anomaly Detection

## Document Metadata
- **Type:** Security Reference
- **Tags:** `session`, `jwt`, `tokens`, `anomaly`, `tracking`
- **Related Links:** [SECURITY.md](SECURITY.md), [ACCESS_CONTROL.md](ACCESS_CONTROL.md)
- **Last Updated:** 2026-05-20

---

## 1. Token Architecture

```mermaid
graph LR
    Login[Login + MFA] --> Access[Access Token 30 min]
    Login --> Refresh[Refresh Token 7 days]
    Access --> API[API Requests]
    Refresh --> Rotate[Token Refresh Endpoint]
    Rotate --> Access2[New Access Token]
    Rotate --> Refresh2[New Refresh Token]
```

---

## 2. Token Specifications

| Property | Access Token | Refresh Token |
|---|---|---|
| **Algorithm** | HS256 | HS256 |
| **Expiry** | 30 minutes | 7 days |
| **Storage (Client)** | Memory (Zustand store) | HttpOnly Secure Cookie |
| **Rotation** | Every 30 min | On each refresh |
| **Revocation** | Redis blacklist | Redis blacklist |

### Access Token Claims
```json
{
  "sub": "user-uuid",
  "role": "researcher",
  "status": "ACTIVE",
  "org_id": null,
  "iat": 1716220000,
  "exp": 1716221800
}
```

---

## 3. Session Tracking

Active sessions are tracked in Redis for anomaly detection:

| Redis Key | Value | TTL |
|---|---|---|
| `session:{user_id}:active` | `{ device, ip, login_at }` | 7 days |
| `session:{user_id}:count` | Integer (concurrent sessions) | 7 days |
| `token:blacklist:{jti}` | `1` | Until token expiry |

### Concurrent Session Limits
| Role | Max Sessions |
|---|---|
| Researcher | 3 |
| Org Member | 5 |
| Triage Staff | 2 |
| Admin | 2 |

Exceeding the limit → oldest session is automatically revoked.

---

## 4. Anomaly Detection Rules

| Anomaly | Detection | Action |
|---|---|---|
| **Geographic Impossible Travel** | Login from different country within 1 hour | Force MFA re-verification |
| **Rapid Token Refresh** | > 10 refreshes in 5 minutes | Blacklist all tokens, force re-login |
| **Multi-IP Session** | Same token used from > 2 IPs in 1 hour | Flag + admin notification |
| **Off-Hours Admin Login** | Admin login outside business hours | Extra MFA challenge |
| **Brute Force** | > 5 failed logins in 10 minutes | Lock account for 30 minutes |

---

## 5. Token Revocation Flow

```mermaid
graph TD
    Trigger[Revocation Trigger] --> Add[Add token JTI to Redis blacklist]
    Add --> TTL[Set TTL = remaining token lifetime]
    Trigger --> WS[Close active WebSocket connections]
    Trigger --> VPN[Revoke active VPN sessions]
```

### Revocation Triggers
- Admin suspends/bans user
- User changes password
- User explicitly logs out
- Anomaly detection fires
- Token refresh rotation (old token blacklisted)

---

## 6. Logout Flow

1. Client calls `POST /auth/logout`
2. Server adds access token JTI to Redis blacklist
3. Server deletes refresh token cookie
4. Server closes any active WebSocket connections for user
5. Client clears Zustand auth store + redirects to login




---

<a name="file-39-docs-04-security-and-vpn-threat-model-md"></a>

## File: docs/04_security_and_vpn/THREAT_MODEL.md

---

# Threat Model — Platform Security Threat Analysis

## Document Metadata
- **Type:** Security Reference
- **Tags:** `threat-model`, `security`, `stride`, `risk`
- **Related Links:** [SECURITY.md](SECURITY.md), [VPN.md](VPN.md), [INCIDENT_RESPONSE.md](INCIDENT_RESPONSE.md)
- **Last Updated:** 2026-05-20

---

## 1. Threat Categories (STRIDE)

### Spoofing
| Threat | Target | Mitigation |
|---|---|---|
| Stolen JWT token replay | API endpoints | Short-lived access tokens (30 min) + refresh rotation |
| Fake researcher identity | KYC verification | Face liveness check (YuNet/SFace) + ID OCR cross-match |
| Session hijacking | WebSocket | Token-based WS auth + IP binding |

### Tampering
| Threat | Target | Mitigation |
|---|---|---|
| Report content modification after submission | Reports table | Immutable audit log on all report mutations |
| Ledger balance manipulation | Financial records | Double-entry ledger — balances computed, never stored |
| VPN config file tampering | WireGuard configs | Server-side key generation — client never provides keys |

### Repudiation
| Threat | Target | Mitigation |
|---|---|---|
| Denial of report submission | Report actions | Full audit trail with user ID, IP, timestamp |
| Denial of payment authorization | Financial actions | OTP confirmation + audit log entry |
| Denial of NDA signing | Legal documents | Timestamped signature record in database |

### Information Disclosure
| Threat | Target | Mitigation |
|---|---|---|
| Report data leakage | Vulnerability details | Role-based access control — researchers see only own reports |
| KYC document exposure | PII documents | Encrypted storage + admin-only access |
| VPN traffic interception | Network data | WireGuard encryption (ChaCha20) + split-tunnel routing |

### Denial of Service
| Threat | Target | Mitigation |
|---|---|---|
| API rate flooding | REST endpoints | Rate limiting per IP + per user |
| NIM API exhaustion | AI pipeline | Redis-backed rate limiter (20/hour default) |
| WebSocket connection flood | WS server | Max connections per user + IP-based limits |

### Elevation of Privilege
| Threat | Target | Mitigation |
|---|---|---|
| Role escalation via JWT manipulation | Auth system | Server-side role verification on every request |
| Researcher accessing org endpoints | RBAC routes | `require_role()` dependency injection |
| Staff accessing admin controls | Admin routes | Separate admin JWT claims + route guards |

---

## 2. Critical Asset Register

| Asset | Sensitivity | Protection Level |
|---|---|---|
| Vulnerability reports | HIGH | Encrypted at rest, RBAC, audit logged |
| KYC/KYB documents | CRITICAL | Encrypted storage, admin-only view |
| Financial ledger | CRITICAL | Immutable entries, double-entry accounting |
| VPN keys | CRITICAL | Server-generated, never transmitted in plaintext |
| User credentials | CRITICAL | bcrypt hashed, never stored in plaintext |
| JWT secret key | CRITICAL | Environment variable, rotated quarterly |

---

## 3. Risk Matrix

| Risk | Likelihood | Impact | Overall | Priority |
|---|---|---|---|---|
| JWT token theft | Medium | High | HIGH | P1 |
| NIM API abuse | Low | Medium | MEDIUM | P3 |
| KYC document leak | Low | Critical | HIGH | P1 |
| VPN session hijack | Low | High | MEDIUM | P2 |
| Financial fraud | Low | Critical | HIGH | P1 |
| DDoS on API | Medium | Medium | MEDIUM | P2 |




---

<a name="file-40-docs-04-security-and-vpn-vpn-md"></a>

## File: docs/04_security_and_vpn/VPN.md

---

# Hybrid VPN Access System

Complete technical reference for the Cypher platform VPN architecture.

---

## Table of Contents

1. [Overview](#overview)
2. [VPN Modes](#vpn-modes)
3. [Access Prerequisites](#access-prerequisites)
4. [Database Schema](#database-schema)
5. [Backend Architecture](#backend-architecture)
6. [API Reference](#api-reference)
7. [Security Layer](#security-layer)
8. [Anomaly Detection](#anomaly-detection)
9. [Device Compliance](#device-compliance)
10. [Billing](#billing)
11. [Frontend Pages](#frontend-pages)
12. [Configuration](#configuration)
13. [Migration History](#migration-history)
14. [Flow Diagrams](#flow-diagrams)

---

## Overview

The Hybrid VPN Access System allows organizations running private bug bounty programs to give researchers secure, audited access to internal infrastructure. Organizations choose one of three modes when creating a program:

| Mode | Description | Who manages infra |
|------|-------------|-------------------|
| `NONE` | No VPN required — public targets | N/A |
| `ORG_MANAGED` | Organization uploads its own credentials | Organization |
| `CYPHER_MANAGED` | Cypher provisions WireGuard on behalf of org | Cypher (premium) |

VPN access is enforced as a gate — it becomes available only after a researcher completes the full onboarding handshake: selection → NDA signing → MFA verification → ACTIVE status.

---

## VPN Modes

### NONE

Used for programs targeting public web applications, internet-facing APIs, or mobile apps. No credentials are generated or stored. `GET /vpn/my-access` returns `{"vpn_mode": "NONE"}` immediately.

### ORG_MANAGED

The organization uploads VPN credentials (configs, passwords, keys, instructions) through the Cypher credential vault. Cypher:

- Encrypts all payloads at rest using Fernet (AES-128-CBC + HMAC-SHA256)
- Gates reveal behind a TOTP/MFA code
- Tracks every view and download in the audit log
- Supports one-time-view credentials that self-revoke after first reveal
- Supports per-researcher or shared (program-wide) credential assignment
- Enforces file type allowlist on upload

Supported credential types:

| Type | Description |
|------|-------------|
| `OPENVPN` | `.ovpn` config file |
| `WIREGUARD` | `.conf` file |
| `USERNAME_PASSWORD` | Plain credentials |
| `SSH_BASTION` | Host, port, username, private key |
| `PRIVATE_KEY` | Raw private key material |
| `MANUAL_INSTRUCTIONS` | Freeform text instructions |

### CYPHER_MANAGED

Cypher provisions a WireGuard server (hosted on GCP, managed via the wg-easy REST API) for the organization. The org submits a provisioning request → admin approves → Celery task automatically:

1. Creates WireGuard peers for all currently ACTIVE researchers
2. Assigns unique IPs from the `10.100.0.0/16` pool
3. Generates per-researcher TOTP secrets
4. Generates downloadable `.conf` files (fetched live from wg-easy)

New researchers who join an already-provisioned program receive WireGuard credentials automatically at the moment their escrow payment is confirmed (in `payments.py`).

**Billing:** `$15.00 USD per active researcher per month`, charged on the 1st of each month via Celery beat against the organization's wallet using a `VPN_FEE` ledger entry.

---

## Access Prerequisites

A researcher must satisfy **all four** conditions before any VPN access is granted:

```
Program_Researcher.status  == ACTIVE
Program_Researcher.nda_status == SIGNED
User.mfa_enabled           == True
User.is_verified           == True   (KYC approved)
```

These are enforced by `assert_vpn_access_eligible()` in `hybrid_vpn_service.py`. Each failure returns a structured error with a machine-readable `code` field so the frontend can show the right CTA:

| Code | Meaning | Frontend action |
|------|---------|-----------------|
| `NOT_ACTIVE` | Researcher not yet active | Show status |
| `NDA_REQUIRED` | NDA not signed | Link to Applications page |
| `MFA_REQUIRED` | MFA not enabled | Link to Profile settings |
| `KYC_REQUIRED` | Identity not verified | Link to KYC wizard |

For `CYPHER_MANAGED`, the researcher must also confirm their TOTP code (`mfa_confirmed = True` on `Program_Researcher`) before the `/vpn/connect` session log endpoint accepts a connection.

---

## Database Schema

### Tables Added

#### `vpn_credential`

Stores organization-uploaded VPN credentials. The `encrypted_payload` column is a Fernet-encrypted JSON blob — the plaintext is never written to the database.

| Column | Type | Description |
|--------|------|-------------|
| `credential_id` | `uuid` PK | — |
| `organization_id` | `uuid` FK | Owning organization |
| `program_id` | `uuid` FK | Target program |
| `researcher_id` | `uuid` FK nullable | If set, only this researcher can access; `NULL` = shared |
| `vpn_type` | `vpncredentialtype` | One of the 6 types above |
| `title` | `varchar(255)` | Display name |
| `encrypted_payload` | `bytea` | Fernet-encrypted JSON |
| `file_name` | `varchar(255)` | Original filename (sanitized) |
| `file_size` | `integer` | Bytes |
| `uploaded_by` | `uuid` FK | User who uploaded |
| `created_at` | `timestamp` | — |
| `expires_at` | `timestamp` nullable | After this time, reveal is blocked |
| `viewed_at` | `timestamp` nullable | First successful reveal timestamp |
| `revoked_at` | `timestamp` nullable | Set to revoke; checked before every reveal |
| `one_time_view` | `boolean` | If true, `revoked_at` is set on the same transaction as the first reveal |
| `download_count` | `integer` | Incremented on every download |
| `reveal_attempt_count` | `integer` | Failed MFA attempts; locked at `VPN_REVEAL_RATE_LIMIT` (default 5) |

#### `vpn_provisioning_request`

Tracks the lifecycle of a CYPHER_MANAGED provisioning request. One active request per program (enforced by unique constraint on `program_id`).

| Column | Type | Description |
|--------|------|-------------|
| `request_id` | `uuid` PK | — |
| `organization_id` | `uuid` FK | — |
| `program_id` | `uuid` FK unique | One request per program |
| `requested_by` | `uuid` FK | Org member who submitted |
| `provisioning_status` | `vpnprovisioningstatus` | See statuses below |
| `monthly_cost` | `decimal(10,2)` | Locked at request time from `VPN_MONTHLY_COST_USD` |
| `access_scope` | `text` nullable | Org-defined notes on allowed assets |
| `session_duration_hours` | `integer` nullable | Max session length |
| `notes` | `text` nullable | — |
| `approved_at` | `timestamp` nullable | — |
| `approved_by` | `uuid` FK nullable | Admin who approved |
| `provisioned_at` | `timestamp` nullable | When Celery task completed |
| `revoked_at` | `timestamp` nullable | — |
| `rejection_reason` | `text` nullable | — |
| `created_at` / `updated_at` | `timestamp` | — |

Provisioning status transitions:

```
PENDING → APPROVED → PROVISIONING → ACTIVE
                  ↘ REVOKED (rejected or manually revoked)
                               ↘ FAILED (Celery task error, retried up to 3×)
```

### Columns Added to Existing Tables

#### `program`

| Column | Type | Default |
|--------|------|---------|
| `vpn_enabled` | `boolean` | `false` |
| `vpn_mode` | `vpnmode` | `NONE` |
| `vpn_required_for_submission` | `boolean` | `false` |
| `vpn_monthly_cost` | `decimal(10,2)` | `null` |
| `vpn_session_limit` | `integer` | `null` |
| `vpn_notes` | `text` | `null` |

When `vpn_required_for_submission` is `true`, report submission is blocked unless the researcher has a `vpn_session_log` entry with `connected_at >= now() - 24h` for the same program. The check is scoped to the researcher's `program_researcher_id` — sessions on other programs do not satisfy this gate.

#### `vpn_session_log`

The original table (`e1f2a3b4c5d6`) had 13 columns. Migration `3a9f1b2c4d5e` added:

| Column | Type | Description |
|--------|------|-------------|
| `bytes_uploaded` | `bigint` | Reported on disconnect |
| `bytes_downloaded` | `bigint` | Reported on disconnect |
| `last_activity_at` | `timestamp` | Updated on connect and disconnect |
| `anomaly_score` | `integer` | Count of triggered anomaly rules |

#### `program_researcher` (migration `8eb6326a5362`)

| Column | Description |
|--------|-------------|
| `vpn_username` | WireGuard peer name (15-char max, format `cph_{5 chars researcher}{5 chars program}`) |
| `vpn_password` | Random urlsafe token, 16 chars |
| `assigned_ip_address` | IP from `10.100.0.0/16` pool |
| `testing_totp_secret` | Base32 TOTP secret (pyotp) |
| `mfa_confirmed` | `true` after researcher verifies their TOTP code |

#### `ledger_reference_type` enum

`VPN_FEE` was added to the `LedgerReferenceType` enum in `finance.py` and via `ALTER TYPE` in migration `9d7a4c3b2e1f`.

---

## Backend Architecture

### File Map

```
cypher-backend/
├── app/
│   ├── models/
│   │   ├── vpn.py                    Enums + VPN_Credential + VPN_ProvisioningRequest
│   │   ├── meta.py                   VPN_Session_Log + VPN_Device_Compliance
│   │   ├── program.py                Program model (vpn_* columns)
│   │   └── finance.py                LedgerReferenceType.VPN_FEE
│   ├── services/
│   │   ├── hybrid_vpn_service.py     Encryption, access gate, strategy pattern, billing
│   │   └── vpn_service.py            WireGuard/wg-easy, TOTP, compliance, anomaly detection
│   ├── routers/
│   │   ├── vpn.py                    All /vpn/* and /admin/vpn/* endpoints
│   │   ├── testing.py                Legacy /programs/{id}/testing/* endpoints (CYPHER_MANAGED flow)
│   │   ├── reports.py                vpn_required_for_submission gate
│   │   ├── applications.py           VPN revocation on researcher withdrawal/rejection
│   │   └── payments.py               Auto-provision on escrow confirmation
│   └── tasks/
│       ├── vpn_tasks.py              vpn_provisioning_task, vpn_billing_task
│       └── celery_app.py             Beat schedule: vpn_billing_task on 1st of month
└── alembic/versions/
    ├── 9d7a4c3b2e1f_hybrid_vpn_schema.py          Core tables, program columns, enums
    ├── e1f2a3b4c5d6_vpn_session_log_and_compliance.py
    ├── 8eb6326a5362_add_vpn_fields_to_program_researcher.py
    ├── 177809827825_add_vpn_session_enhanced_columns.py   (no-op placeholder)
    └── 3a9f1b2c4d5e_add_vpn_session_metrics_columns.py   bytes_uploaded/downloaded/etc.
```

### Strategy Pattern (`hybrid_vpn_service.py`)

`GET /vpn/my-access` dispatches to a provider based on the program's `vpn_mode`:

```python
class VPNProvider(ABC):
    def get_access_info(program_id, researcher, user, db) -> dict
    def revoke_researcher_access(program_id, researcher_id, db) -> dict

class OrgManagedVPNProvider(VPNProvider):
    # Queries vpn_credential rows visible to this researcher
    # Returns: {vpn_mode, credentials: [...metadata only, no payload...]}

class CypherManagedVPNProvider(VPNProvider):
    # Auto-provisions peer if missing (idempotent)
    # Returns: {vpn_mode, vpn_username, vpn_password, assigned_ip_address,
    #           vpn_config (wg-easy .conf text), totp_uri, mfa_confirmed}

def get_vpn_provider(vpn_mode: VPNMode) -> VPNProvider
```

### WireGuard Integration (`vpn_service.py`)

All WireGuard operations talk to the wg-easy REST API running at `WG_EASY_URL`. If the API is unreachable, the code falls back to config-file-only mode (credentials are still stored in the DB, but the peer is not registered in the live server — it must be added manually).

Key functions:

| Function | Description |
|----------|-------------|
| `_wg_easy_session()` | Authenticates via `POST /api/session` — returns a `requests.Session` with the `connect.sid` cookie, or `None` on failure |
| `_wg_easy_add_peer(session, name, ip)` | Creates a WireGuard peer via `POST /api/wireguard/client` |
| `_wg_easy_remove_peer(session, name)` | Looks up peer by name, deletes via `DELETE /api/wireguard/client/{id}` |
| `_wg_easy_get_peer_config(session, name, ip)` | Downloads `.conf` from `GET /api/wireguard/client/{id}/configuration`, then post-processes it |
| `_postprocess_wg_conf(conf, allowed_ips)` | Fixes three wg-easy defaults: Address mask `/24→/32`, AllowedIPs full-tunnel→split-tunnel, adds `PersistentKeepalive = 25` |
| `generate_vpn_credentials(researcher_id, program_id, used_ips)` | Allocates next free IP, calls `_wg_easy_add_peer` |
| `generate_wireguard_config(ip, user_type, program_allowed_ips)` | Builds a static `.conf` template (fallback when wg-easy is offline) |
| `get_program_allowed_ips(program_id, db)` | Queries `Scope` table for CIDR entries — used for split-tunnel `AllowedIPs` |
| `revoke_access(program_researcher_id, db)` | Clears all credential fields, closes open sessions, removes wg-easy peer |

**IP allocation:** iterates the `/16` pool starting from `10.100.0.2`, skipping `.0`, `.1`, `.255` addresses, and any already in `used_ips`. Falls back to a random IP only if the pool is exhausted (>65k addresses, extremely unlikely).

**Peer name format:** `cph_{researcher_id[:5]}{program_id[:5]}` — max 15 chars (Linux `IFNAMSIZ` limit, also valid as a WireGuard tunnel name on Windows).

### Encryption (`hybrid_vpn_service.py`)

All credential payloads are encrypted using [Fernet](https://cryptography.io/en/latest/fernet/) (AES-128-CBC + HMAC-SHA256) before being stored:

```python
from cryptography.fernet import Fernet

cipher = Fernet(settings.vpn_encryption_key_value().encode())
encrypted = cipher.encrypt(json.dumps(payload).encode())   # → bytes stored in DB
decrypted = json.loads(cipher.decrypt(blob).decode())
```

`VPN_ENCRYPTION_KEY` should be a valid 32-byte base64url-encoded Fernet key. If omitted, the app derives a stable fallback key from `SECRET_KEY` (recommended only for local/dev). Generate an explicit key with:

```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

The application warns at startup if the key is not set and uses the fallback derived key.  
For key rotation/recovery of old encrypted credentials, you can set `VPN_ENCRYPTION_KEY_LEGACY` to one or more previous Fernet keys (comma-separated), and decrypt will try them after the current key.

---

## API Reference

All endpoints require a valid JWT bearer token. Role enforcement is noted per endpoint.

### Organization Endpoints (role: `ORG_MEMBER`)

#### `POST /vpn/credentials`

Upload a VPN credential to the vault. The `encrypted_payload` is Fernet-encrypted before storage — plaintext never touches the database.

**Request body:**

```json
{
  "program_id": "uuid",
  "vpn_type": "OPENVPN | WIREGUARD | USERNAME_PASSWORD | SSH_BASTION | PRIVATE_KEY | MANUAL_INSTRUCTIONS",
  "title": "string",
  "payload_json": { "server": "...", "username": "...", "password": "..." },
  "file_bytes_b64": "base64-encoded file content (optional)",
  "file_name": "config.ovpn (optional)",
  "expires_at": "ISO-8601 datetime (optional)",
  "one_time_view": false,
  "researcher_id": "uuid (optional — null = shared for all program researchers)"
}
```

**Rules:**
- Program must be `ORG_MANAGED`
- File uploads: allowed extensions `.ovpn`, `.conf`, `.txt` only; blocked extensions `.exe`, `.bat`, `.ps1`, `.sh`, `.py`, `.rb`, `.cmd`, `.vbs`, `.jar`
- Max file size: 5 MB
- Returns metadata only (no payload)

---

#### `GET /vpn/credentials?program_id=<uuid>`

List all credentials for a program. Returns metadata only — the `encrypted_payload` field is never included in any list or detail response.

---

#### `PATCH /vpn/credentials/{credential_id}/revoke`

Soft-revoke a credential. Sets `revoked_at = now()`. Revoked credentials are blocked at every access point (list, view, download, QR). Only the owning organization can revoke.

---

#### `POST /vpn/provision`

Request Cypher-managed VPN provisioning for a program. Creates a `VPN_ProvisioningRequest` in `PENDING` status. If a non-revoked request already exists, returns it unchanged (idempotent).

**Request body:**

```json
{
  "program_id": "uuid",
  "access_scope": "e.g. staging.internal, 10.0.0.0/8 (optional)",
  "session_duration_hours": 8,
  "notes": "string (optional)"
}
```

Program must have `vpn_mode = CYPHER_MANAGED`.

---

#### `GET /vpn/provision?program_id=<uuid>`

Get the provisioning request for a program.

---

#### `GET /vpn/sessions?program_id=<uuid>&limit=50`

List `VPN_Session_Log` rows for programs owned by the requesting organization.

---

### Researcher Endpoints (role: `RESEARCHER`)

#### `GET /vpn/my-access?program_id=<uuid>`

Mode-aware entry point for researcher VPN access. Runs the 4-step eligibility gate. Response shape varies by mode:

**`NONE`:**
```json
{ "vpn_mode": "NONE" }
```

**`ORG_MANAGED`:**
```json
{
  "vpn_mode": "ORG_MANAGED",
  "credentials": [
    {
      "credential_id": "uuid",
      "vpn_type": "OPENVPN",
      "title": "Main VPN Config",
      "file_name": "config.ovpn",
      "file_size": 1234,
      "expires_at": null,
      "viewed_at": null,
      "revoked_at": null,
      "one_time_view": false,
      "download_count": 0,
      "reveal_attempt_count": 0
    }
  ]
}
```

**`CYPHER_MANAGED`:**
```json
{
  "vpn_mode": "CYPHER_MANAGED",
  "provisioning_status": "ACTIVE",
  "vpn_username": "cph_abc12def34",
  "vpn_password": "random-urlsafe-16",
  "assigned_ip_address": "10.100.0.5",
  "vpn_config": "[Interface]\nPrivateKey = ...\n[Peer]\n...",
  "totp_uri": "otpauth://totp/...",
  "testing_totp_secret": "BASE32SECRET",
  "mfa_confirmed": false
}
```

---

#### `POST /vpn/credentials/{credential_id}/view`

**MFA-gated credential reveal.** Decrypts and returns the credential payload.

**Request body:**
```json
{ "mfa_code": "123456", "program_id": "uuid" }
```

**Sequence:**
1. Verify researcher eligibility (4-step gate)
2. Check rate limit (`reveal_attempt_count < VPN_REVEAL_RATE_LIMIT`)
3. Verify TOTP code against `user.totp_secret`
   - On failure: increment `reveal_attempt_count`, write `VPN_CREDENTIAL_VIEW_FAILED` audit, return HTTP 401
   - On success: reset `reveal_attempt_count` to 0
4. Decrypt payload
5. Set `viewed_at = now()` if first view
6. If `one_time_view = true`: set `revoked_at = now()` in the same transaction
7. Write `VPN_CREDENTIAL_VIEWED` audit
8. Return `{ credential: <metadata>, payload: <decrypted dict> }`

**Error codes:**

| HTTP | Code | Reason |
|------|------|--------|
| 401 | `INVALID_MFA` | Wrong TOTP code |
| 403 | `NOT_ACTIVE` / `NDA_REQUIRED` / `MFA_REQUIRED` / `KYC_REQUIRED` | Gate failure |
| 403 | Credential revoked/expired | — |
| 404 | Credential not found or not assigned to researcher | — |
| 429 | `REVEAL_LOCKED` | Exceeded `VPN_REVEAL_RATE_LIMIT` failed attempts |

---

#### `POST /vpn/credentials/{credential_id}/download`

Same eligibility gate as `/view`. Increments `download_count`. Returns the credential as a file download (`Content-Disposition: attachment`). No MFA required — eligibility gate only.

---

#### `GET /vpn/credentials/{credential_id}/qr?program_id=<uuid>`

Returns a PNG QR code. Content priority: WireGuard `.conf` text → TOTP URI → raw JSON payload.

---

#### `POST /vpn/connect`

Logs the start of a VPN session. Runs anomaly detection. Closes zombie sessions for the same `program_researcher_id` (not other programs).

**Request body:**
```json
{ "program_id": "uuid", "source_ip": "1.2.3.4 (optional)" }
```

**Response:**
```json
{
  "session_id": "uuid",
  "connected_at": "ISO-8601",
  "assigned_vpn_ip": "10.100.0.5",
  "anomalies": [],
  "message": "Session logged."
}
```

Requires `pr.mfa_confirmed = true` and no `Block` compliance status.

---

#### `POST /vpn/disconnect`

Logs session end. Calculates `duration_seconds`. Only updates byte counts if client sends non-null values (no accidental zeroing). Appends `HIGH_DATA_TRANSFER` anomaly flag at disconnect if `bytes_transferred >= VPN_HIGH_TRANSFER_BYTES`.

**Request body:**
```json
{
  "session_id": "uuid",
  "bytes_transferred": 104857600,
  "bytes_uploaded": 52428800,
  "bytes_downloaded": 52428800
}
```

---

### Admin Endpoints (role: `ADMIN`)

#### `GET /admin/vpn/provisioning?status=PENDING&limit=50`

List all provisioning requests. Optional `status` filter.

---

#### `POST /admin/vpn/provisioning/{request_id}/approve`

Approves a request: sets `status = APPROVED`, writes audit, then synchronously enqueues `vpn_provisioning_task.delay(request_id)`. The Celery task handles the actual WireGuard provisioning asynchronously.

---

#### `POST /admin/vpn/provisioning/{request_id}/reject`

Sets `status = REVOKED` and stores `rejection_reason`.

---

#### `POST /admin/vpn/terminate`

Force-closes an active session: sets `disconnected_at`, calculates duration, writes `VPN_SESSION_TERMINATED_ADMIN` audit.

**Request body:** `{ "session_id": "uuid" }`

---

#### `POST /admin/vpn/revoke`

Two modes:
- `{ "credential_id": "uuid" }` — revokes a single ORG_MANAGED credential
- `{ "program_researcher_id": "uuid" }` — full CYPHER_MANAGED revocation (clears credentials, closes sessions, removes wg-easy peer)

---

#### `GET /admin/vpn/billing`

Returns VPN_FEE ledger entries grouped by organization: `org_name`, `entry_count`, `total_charged`, `last_charged_at`.

---

#### `GET /admin/vpn/health`

```json
{
  "vpn_server_status": "online | offline",
  "active_sessions": 3,
  "anomaly_sessions": 1,
  "pending_provisioning_requests": 2
}
```

`vpn_server_status` is determined by attempting to authenticate with wg-easy. Refreshed every 15 seconds on the frontend.

---

### Legacy Testing Endpoints (role: `RESEARCHER` / `ADMIN`)

These endpoints exist from the original Phase 1–5 implementation and remain in use for the CYPHER_MANAGED flow:

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/programs/{id}/testing/setup` | Provision WireGuard credentials (idempotent) |
| `GET` | `/programs/{id}/testing/credentials` | Get credentials + compliance status |
| `GET` | `/programs/{id}/testing/config/download` | Download `.conf` file directly |
| `POST` | `/programs/{id}/testing/confirm-mfa` | Verify TOTP, set `mfa_confirmed = true` |
| `POST` | `/programs/{id}/testing/compliance` | Submit device posture, evaluate compliance |
| `POST` | `/programs/{id}/testing/session/connect` | Log session start (anomaly detection) |
| `POST` | `/programs/{id}/testing/session/disconnect` | Log session end |
| `GET` | `/admin/vpn/rbac` | RBAC access matrix |
| `GET` | `/admin/vpn/sessions` | Session list with anomaly filter |
| `GET` | `/admin/vpn/access-review` | Monthly stale-account review |
| `POST` | `/admin/vpn/revoke/{program_researcher_id}` | Admin revocation |
| `GET` | `/triage/reports/{id}/vpn-activity` | VPN sessions around a report submission |
| `GET` | `/programs/{id}/activity-summary` | Org VPN activity heatmap data |

---

## Security Layer

### File Upload Validation

All uploaded files are processed through `validate_upload()` before storage:

```
Allowed: .ovpn  .conf  .txt
Blocked: .exe  .bat  .ps1  .sh  .py  .rb  .cmd  .vbs  .jar
Max size: 5 MB
Path traversal: filenames with ".." or "/" or "\" are rejected
```

### MFA Reveal Gate

Every call to `POST /vpn/credentials/{id}/view` requires a valid TOTP code from the researcher's authenticator app. The code is verified against `user.totp_secret` using pyotp with a `valid_window=1` (±30 seconds clock drift tolerance).

Failed attempts increment `reveal_attempt_count`. At `VPN_REVEAL_RATE_LIMIT` (default 5) the credential is locked with HTTP 429. The count resets to 0 on a successful reveal.

### One-Time-View Credentials

When a credential has `one_time_view = true`, the `revoked_at` timestamp is set in the **same database transaction** as the decrypted payload is returned. There is no window between reveal and revocation.

### Access Revocation

`revoke_access()` in `vpn_service.py` is called in three situations:

1. Researcher withdraws from a program (`applications.py`)
2. Researcher is rejected by an org or admin (`applications.py`)
3. Admin manually revokes (`vpn.py` or `testing.py`)

It performs four operations atomically:
1. Clears `vpn_username`, `vpn_password`, `assigned_ip_address`, `testing_totp_secret`, `mfa_confirmed`
2. Closes all open `VPN_Session_Log` rows for this `program_researcher_id`
3. Removes the WireGuard peer from the live server via wg-easy (`DELETE /api/wireguard/client/{id}`)
4. Returns a result dict — the caller writes the audit log

If wg-easy is unreachable, the credentials are still cleared from the DB and a warning is logged. The peer must be removed manually from the server.

### Audit Log

Every VPN mutation writes a row to `audit_log` via `write_audit()`. Action strings:

| Action | Trigger |
|--------|---------|
| `VPN_CREDENTIAL_UPLOADED` | Org uploads a credential |
| `VPN_CREDENTIAL_VIEWED` | Researcher reveals a credential (success) |
| `VPN_CREDENTIAL_VIEW_FAILED` | Researcher fails MFA on reveal |
| `VPN_CREDENTIAL_DOWNLOADED` | Researcher downloads a credential |
| `VPN_CREDENTIAL_REVOKED` | Org revokes a credential |
| `VPN_CREDENTIAL_REVOKED_ADMIN` | Admin revokes a credential |
| `VPN_PROVISIONING_REQUESTED` | Org requests Cypher-managed provisioning |
| `VPN_PROVISIONING_APPROVED` | Admin approves |
| `VPN_PROVISIONING_REJECTED` | Admin rejects |
| `VPN_PROVISIONING_COMPLETED` | Celery task finishes |
| `VPN_PROVISIONING_FAILED` | Celery task errors |
| `VPN_SESSION_STARTED` | Researcher logs a connection |
| `VPN_SESSION_ENDED` | Researcher logs a disconnect |
| `VPN_SESSION_TERMINATED_ADMIN` | Admin force-closes a session |
| `VPN_ACCESS_REVOKED` | Researcher withdraws/rejected |
| `VPN_ACCESS_REVOKED_ADMIN` | Admin revokes full access |
| `VPN_MONTHLY_FEE_CHARGED` | Billing task charges org |
| `VPN_MONTHLY_FEE_FAILED` | Billing task skips org (insufficient balance) |

---

## Anomaly Detection

`detect_anomalies()` in `vpn_service.py` evaluates every new connection against four rules:

| Rule | Severity | Trigger |
|------|----------|---------|
| `OUTSIDE_BUSINESS_HOURS` | LOW | Connection hour (UTC) outside `VPN_BUSINESS_HOURS_START`–`VPN_BUSINESS_HOURS_END` (default 08:00–20:00) |
| `NEW_SOURCE_IP` | MEDIUM | Source IP not seen in any of the researcher's previous sessions (cross-program) |
| `CONCURRENT_SESSIONS_DIFFERENT_IPS` | HIGH | Another open session exists for the same `program_researcher_id` from a different IP |
| `HIGH_DATA_TRANSFER` | HIGH | `bytes_transferred >= VPN_HIGH_TRANSFER_BYTES` (default 1 GB) — checked at disconnect |

**Scoping note:** Known-IP detection uses cross-program history (a researcher's IP appearing on any program counts as known). Concurrent-session detection is scoped to the same `program_researcher_id` only — a researcher legitimately using VPN on two different programs simultaneously does not trigger this rule.

Anomalies are stored as a JSON array in `vpn_session_log.anomaly_flags`:
```json
[
  { "rule": "NEW_SOURCE_IP", "severity": "MEDIUM", "detail": "First-seen source IP: 1.2.3.4" },
  { "rule": "OUTSIDE_BUSINESS_HOURS", "severity": "LOW", "detail": "Connection at 2026-05-09T03:00:00+00:00 (hour=3 UTC)" }
]
```

`anomaly_score` is the count of triggered rules.

---

## Device Compliance

Researchers self-report their device posture before connecting. `evaluate_device_compliance()` evaluates four checks:

| Check | Required | Block on failure? |
|-------|----------|-------------------|
| `antivirus_up_to_date` | Yes | No (Quarantine) |
| `os_patch_compliant` | Yes | Yes (Block) |
| `disk_encryption` | Yes | Yes (Block) |
| `firewall_active` | Yes | No (Quarantine) |

Remediation policy:
- All checks pass → `Allow`
- `disk_encryption` or `os_patch_compliant` fail → `Block` (connection refused at `/vpn/connect`)
- Any other check fails → `Quarantine` (connection allowed, but routed to restricted subnet in future)

The most recent compliance result per researcher per program is stored in `vpn_device_compliance`. The `/vpn/connect` endpoint reads the latest row and blocks if `remediation = "Block"`.

---

## Billing

Billing applies only to `CYPHER_MANAGED` programs with an `ACTIVE` provisioning request.

**Monthly cycle (Celery beat, 1st of each month at 00:00 UTC):**

```python
vpn_billing_task()
  for each ACTIVE VPN_ProvisioningRequest on a CYPHER_MANAGED program:
    researcher_count = count of ACTIVE Program_Researcher rows
    if researcher_count == 0: skip
    charge_vpn_fee(organization_id, program_id, researcher_count, db)
      → amount = VPN_MONTHLY_COST_USD × researcher_count
      → debit org wallet by amount
      → create Ledger_Entry(entry_type=DEBIT, reference_type=VPN_FEE, amount=amount)
    write_audit("VPN_MONTHLY_FEE_CHARGED")
```

If an org has insufficient wallet balance, that org is skipped with a `VPN_MONTHLY_FEE_FAILED` audit entry and the task continues to the next org (per-org error isolation — one failed charge does not abort the billing run).

**Rate:** `$15.00 USD / active researcher / month` (configurable via `VPN_MONTHLY_COST_USD`).

Billing history is visible in the admin dashboard under the **Billing** tab and via `GET /admin/vpn/billing`.

---

## Frontend Pages

### Researcher — `/researcher/vpn`

**File:** `src/pages/researcher/testing/VPNEnvironment.jsx`

The researcher selects a program from their active authorizations. The page then calls `hybridVpnApi.getMyAccess(programId)` and branches on `vpn_mode`:

- **NONE** → "No VPN Required" empty state
- **ORG_MANAGED** → `<OrgManagedPanel>`: shows credential cards with Reveal (MFA modal) and Download buttons
- **CYPHER_MANAGED** → Full WireGuard panel:
  - Phase 1: Generate / regenerate credentials button (`testingApi.setupTesting`)
  - Connection details: username, password (masked), assigned IP, `.conf` download, Copy
  - Phase 2: TOTP QR code + 6-digit confirm input (`testingApi.confirmMfa`)
  - Phase 3: Device compliance checklist (`testingApi.submitCompliance`)
  - Phase 5: Log Connection / Log Disconnect session buttons (`testingApi.sessionConnect/Disconnect`)

Access gate errors (NDA required, MFA required, etc.) show inline banners with direct CTAs instead of a generic error.

**API namespaces used:** `hybridVpnApi`, `testingApi`, `applicationsApi`

---

### Organization — `/org/programs/:id/vpn`

**File:** `src/pages/org/programs/VPNManagement.jsx`

Tabs shown depend on `program.vpn_mode`:

| Tab | Shown for |
|-----|-----------|
| Credentials | `ORG_MANAGED` |
| Provisioning | `CYPHER_MANAGED` |
| Sessions | both |
| Monitoring | both |

**Credentials tab:** File upload form (title, type, file, notes, one-time-view toggle, researcher assignment) + credential vault list with revoke button.

**Provisioning tab:** Shows provisioning status with progress. If no request exists, shows "Request Cypher VPN Provisioning" button.

**Sessions tab:** Table of `VPN_Session_Log` rows for the program.

**Monitoring tab:** Activity heatmap (14-day hourly bars) from `testingApi.getProgramActivity`.

The page is linked from the org program list when `program.vpn_mode !== 'NONE'` via a shield icon button.

**API namespaces used:** `hybridVpnApi`, `programsApi`, `testingApi`

---

### Admin — `/admin/vpn`

**File:** `src/pages/admin/VPNDashboard.jsx`

Six tabs:

| Tab | Content |
|-----|---------|
| Tunnel Monitor | Live session list, anomaly filter, expand for detail + flags |
| Provisioning | Queue of all provisioning requests; Approve/Reject actions |
| Billing | VPN_FEE ledger grouped by org |
| Health | wg-easy status, active/anomaly session counts, pending requests |
| Protocol Matrix | RBAC matrix (role → AllowedIPs) |
| Access Audit | Monthly stale-account review with revoke buttons |

Sessions auto-refresh every 5 seconds. Health auto-refreshes every 15 seconds. Access review auto-refreshes every 30 seconds.

**API namespaces used:** `hybridVpnApi`, `adminVpnApi`

---

### Program Creation/Editing

**Files:** `src/pages/org/programs/CreateProgram.jsx`, `EditProgram.jsx`

The **Settings** step includes a 3-card VPN mode selector. Selecting `CYPHER_MANAGED` reveals:
- Pricing callout ($15/researcher/month)
- Max concurrent sessions input
- Access scope / allowed assets textarea

Selecting `ORG_MANAGED` reveals:
- Access instructions textarea

Both non-NONE modes show a "Require VPN for report submission" toggle.

The payload sent to `POST /programs` or `PATCH /programs/{id}` includes:
```json
{
  "vpn_mode": "ORG_MANAGED",
  "vpn_enabled": true,
  "vpn_required_for_submission": false,
  "vpn_monthly_cost": null,
  "vpn_session_limit": null,
  "vpn_notes": "..."
}
```

---

## Configuration

All settings live in `cypher-backend/.env` and are loaded via `pydantic_settings.BaseSettings`.

| Key | Default | Description |
|-----|---------|-------------|
| `VPN_SERVER_ENDPOINT` | `35.202.69.61:51820` | WireGuard server `Endpoint` in generated configs |
| `VPN_SERVER_PUBLIC_KEY` | (key value) | WireGuard server `PublicKey` in generated configs |
| `VPN_CLIENT_IP_POOL` | `10.100.0.0/16` | IP pool for peer address allocation |
| `VPN_DNS_SERVERS` | `10.100.0.1, 1.1.1.1` | Split-tunnel DNS (internal first) |
| `WG_EASY_URL` | `http://35.202.69.61:51821` | wg-easy management panel base URL |
| `WG_EASY_PASSWORD` | (password) | wg-easy API password used by the backend for `POST /api/session` |
| `VPN_BUSINESS_HOURS_START` | `8` | UTC hour — anomaly detection window start |
| `VPN_BUSINESS_HOURS_END` | `20` | UTC hour — anomaly detection window end |
| `VPN_HIGH_TRANSFER_BYTES` | `1073741824` | 1 GB — HIGH_DATA_TRANSFER anomaly threshold |
| `VPN_ENCRYPTION_KEY` | `""` | Fernet key for credential encryption. If empty, app falls back to a `SECRET_KEY`-derived key and logs a warning. |
| `VPN_ENCRYPTION_KEY_LEGACY` | `""` | Optional comma-separated previous Fernet keys used only for decrypting existing credentials after key rotation. |
| `VPN_MONTHLY_COST_USD` | `15.0` | Per-researcher monthly cost for CYPHER_MANAGED |
| `VPN_REVEAL_RATE_LIMIT` | `5` | Max failed MFA reveals before lockout |

**Generating a Fernet key:**
```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Add the output to `.env` as `VPN_ENCRYPTION_KEY="<key>"`.

**wg-easy v14 note:**
- The Docker container must be started with `PASSWORD_HASH`, not `PASSWORD`.
- The Cypher backend still authenticates to the wg-easy HTTP API with `WG_EASY_PASSWORD`.
- Keep the backend `.env` password aligned with the password used to generate the container hash.

---

## Migration History

Applied in order:

| Revision | Description |
|----------|-------------|
| `e1f2a3b4c5d6` | Creates `vpn_session_log` and `vpn_device_compliance` tables |
| `8eb6326a5362` | Adds 5 VPN columns to `program_researcher` |
| `9d7a4c3b2e1f` | Creates `vpn_credential`, `vpn_provisioning_request`; adds 6 VPN columns to `program`; adds `VPN_FEE` to `ledgerreferencetype` enum; creates `vpnmode`, `vpncredentialtype`, `vpnprovisioningstatus` enums |
| `177809827825` | Placeholder (no-op — was intended as the enhanced columns migration but never filled in) |
| `3a9f1b2c4d5e` | Adds `bytes_uploaded`, `bytes_downloaded`, `last_activity_at`, `anomaly_score` to `vpn_session_log` |

To apply all migrations:
```bash
cd cypher-backend && source venv/bin/activate
alembic upgrade head
```

---

## Flow Diagrams

### Researcher Onboarding → VPN Access

```
Application submitted
        │
        ▼
Org selects researcher (SELECTED)
        │
        ▼
Researcher accepts (ACCEPTED)
        │
        ▼
Researcher signs NDA (PENDING_ESCROW)
        │
        ▼
Org pays escrow invoice
        │
        ▼
Program_Researcher.status = ACTIVE
        │
        ├─── CYPHER_MANAGED ──────────────────────────────┐
        │    If active provisioning request exists:        │
        │    generate_vpn_credentials()                    │
        │    generate_totp_secret()                        │
        │    → pr.vpn_username, assigned_ip set            │
        │                                                  │
        └─── ORG_MANAGED / NONE ──────────────────────────┘
                                                           │
                                                           ▼
                                              GET /vpn/my-access
                                                (4-step gate)
                                              ← credentials / config
```

### ORG_MANAGED Credential Reveal

```
Researcher → GET /vpn/my-access        → credential list (metadata only)
Researcher → clicks "Reveal"            → MFA modal appears
Researcher → POST /vpn/credentials/{id}/view  { mfa_code }
                │
                ├── check eligibility gate (4 conditions)
                ├── check reveal_attempt_count < limit
                ├── verify TOTP
                │      ├── FAIL → increment attempt_count → HTTP 401
                │      └── PASS → reset attempt_count to 0
                ├── decrypt payload (Fernet)
                ├── set viewed_at if first view
                ├── if one_time_view → set revoked_at (same transaction)
                ├── write_audit("VPN_CREDENTIAL_VIEWED")
                └── return { credential: metadata, payload: decrypted_json }
```

### CYPHER_MANAGED Provisioning

```
Org → POST /vpn/provision              → VPN_ProvisioningRequest (PENDING)
Admin → GET /admin/vpn/provisioning    → sees PENDING request
Admin → POST /admin/vpn/provisioning/{id}/approve
                │
                ├── status = APPROVED
                ├── write_audit("VPN_PROVISIONING_APPROVED")
                ├── db.commit()
                └── vpn_provisioning_task.delay(request_id)
                          │
                          ▼ (Celery worker)
                    status = PROVISIONING
                    for each ACTIVE researcher in program:
                        generate_vpn_credentials()   → IP + wg-easy peer
                        generate_totp_secret()
                        set pr.vpn_username, assigned_ip, totp_secret
                    status = ACTIVE
                    write_audit("VPN_PROVISIONING_COMPLETED")
```

### Monthly Billing

```
Celery beat → 1st of month, 00:00 UTC
    vpn_billing_task()
        │
        for each ACTIVE VPN_ProvisioningRequest on CYPHER_MANAGED program:
            │
            count = ACTIVE researchers in program
            │
            ├── count == 0 → skip
            │
            └── charge_vpn_fee(org_id, program_id, count, db)
                    │
                    ├── check org wallet balance ≥ amount
                    │      └── insufficient → log VPN_MONTHLY_FEE_FAILED, rollback, continue
                    ├── wallet.current_balance -= amount
                    ├── create Ledger_Entry(DEBIT, VPN_FEE, amount)
                    └── write_audit("VPN_MONTHLY_FEE_CHARGED")
```




---

<a name="file-41-docs-04-security-and-vpn-zero-trust-md"></a>

## File: docs/04_security_and_vpn/ZERO_TRUST.md

---

# Zero Trust — Device Posture & Network Isolation

## Document Metadata
- **Type:** Security Reference
- **Tags:** `zero-trust`, `posture`, `compliance`, `isolation`, `vpn`
- **Related Links:** [VPN.md](VPN.md), [VPN_STATES.md](../08_flows_and_states/VPN_STATES.md)
- **Last Updated:** 2026-05-20

---

## 1. Zero Trust Principles

1. **Never trust, always verify** — every request is authenticated regardless of origin
2. **Least privilege** — users only access what their role permits
3. **Assume breach** — design as if the internal network is compromised
4. **Verify device** — endpoint compliance checked before network access

---

## 2. Device Posture Checks

Before a VPN session is activated, the researcher's device must pass compliance:

| Check | Requirement | Detection Method |
|---|---|---|
| **Anti-Virus** | Active and up-to-date AV software running | Client agent scan |
| **Disk Encryption** | Full disk encryption enabled (BitLocker/FileVault) | OS API query |
| **OS Version** | Minimum supported OS version | User-agent + client report |
| **Firewall** | Host firewall enabled | OS API query |
| **Screen Lock** | Auto-lock configured (< 5 min timeout) | Client agent scan |

### Posture Report Payload
```json
{
  "device_id": "uuid",
  "os": "Windows 11 Pro 23H2",
  "antivirus": { "name": "Windows Defender", "status": "active", "last_update": "2026-05-20" },
  "disk_encryption": { "enabled": true, "method": "BitLocker" },
  "firewall": { "enabled": true },
  "screen_lock": { "enabled": true, "timeout_seconds": 300 },
  "scan_timestamp": "2026-05-20T18:42:00Z"
}
```

---

## 3. Network Isolation

### Split-Tunnel VPN Routing
- Only traffic to in-scope organizational assets routes through the VPN tunnel
- All other traffic (email, browsing, etc.) routes normally through the researcher's ISP
- DNS queries for in-scope domains resolve through the VPN DNS server

### Network Segmentation
```mermaid
graph TD
    Researcher[Researcher Device] --> VPN[WireGuard Tunnel]
    VPN --> Firewall[VPN Firewall Rules]
    Firewall --> Scope[In-Scope Assets Only]
    Firewall -->|Blocked| OOScope[Out-of-Scope Assets]
    Researcher --> ISP[Normal Internet via ISP]
```

---

## 4. Continuous Verification

- **JWT re-validation** on every API request (not cached)
- **VPN heartbeat** every 30 seconds — session revoked if 3 missed
- **Posture re-check** every 4 hours during active VPN session
- **Anomaly monitoring** — traffic pattern analysis flags deviations

---

## 5. Access Tiers

| Tier | Requirements | Access Level |
|---|---|---|
| **Tier 0** | Email verified only | Public pages, program browsing |
| **Tier 1** | KYC approved | Apply to programs, submit reports |
| **Tier 2** | KYC + NDA signed | Access report details, communicate |
| **Tier 3** | KYC + NDA + Posture pass | VPN access to in-scope targets |




---

<a name="file-42-docs-05-realtime-and-events-activity-feed-md"></a>

## File: docs/05_realtime_and_events/ACTIVITY_FEED.md

---

# Activity Feed — System Event Log & Audit Feed

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `activity`, `feed`, `audit`, `events`, `log`
- **Related Links:** [AUDIT_LOGGING.md](../04_security_and_vpn/AUDIT_LOGGING.md), [WEBSOCKETS.md](WEBSOCKETS.md)
- **Last Updated:** 2026-05-20

---

## 1. Feed Architecture

```mermaid
graph TD
    Action[User/System Action] --> Logger[Audit Logger Middleware]
    Logger --> DB[(audit_logs table)]
    Logger --> Redis[Redis Pub/Sub: org:ID:activity]
    Redis --> WS[WebSocket Broadcast]
    WS --> Dashboard[Dashboard Activity Panel]
```

---

## 2. Activity Event Schema

```json
{
  "id": "uuid",
  "actor_id": "uuid",
  "actor_role": "researcher",
  "action": "report.submitted",
  "target_type": "vulnerability_report",
  "target_id": "uuid",
  "metadata": {
    "program_name": "Acme Web Security",
    "severity": "HIGH"
  },
  "ip_address": "192.168.1.100",
  "created_at": "2026-05-20T18:38:00Z"
}
```

---

## 3. Activity Types by Module

### Reports
| Action | Description |
|---|---|
| `report.created` | Researcher saved a draft report |
| `report.submitted` | Researcher submitted for review |
| `report.triaged` | Staff completed triage decision |
| `report.accepted` | Report confirmed as valid |
| `report.rejected` | Report marked invalid |
| `report.paid` | Bounty released to researcher |

### Programs
| Action | Description |
|---|---|
| `program.created` | Org created a new program |
| `program.published` | Program made public |
| `program.closed` | Program closed by org |

### Users
| Action | Description |
|---|---|
| `user.registered` | New user registration |
| `user.kyc_submitted` | KYC documents uploaded |
| `user.kyc_approved` | Admin approved KYC |
| `user.suspended` | Admin suspended account |
| `user.login` | Successful login |
| `user.mfa_verified` | MFA challenge completed |

### Finance
| Action | Description |
|---|---|
| `escrow.funded` | Org deposited escrow funds |
| `payout.authorized` | Org authorized bounty release |
| `withdrawal.requested` | Researcher requested withdrawal |
| `withdrawal.approved` | Admin approved withdrawal |

### VPN
| Action | Description |
|---|---|
| `vpn.session_started` | VPN tunnel activated |
| `vpn.session_terminated` | VPN tunnel closed |
| `vpn.anomaly_detected` | Suspicious traffic flagged |

---

## 4. Feed Visibility by Role

| Role | Visible Activity |
|---|---|
| **Researcher** | Own actions only (reports, applications, wallet) |
| **Org Member** | All activity within their org scope |
| **Triage Staff** | Queue activity + assigned reports |
| **Admin** | All platform activity (global feed) |

---

## 5. Retention Policy

| Log Type | Retention |
|---|---|
| Security events (login, MFA, suspension) | 2 years |
| Report activity | 1 year |
| Financial activity | 5 years (compliance) |
| General activity | 6 months |




---

<a name="file-43-docs-05-realtime-and-events-live-updates-md"></a>

## File: docs/05_realtime_and_events/LIVE_UPDATES.md

---

# Live Updates — Real-Time UI Refresh Architecture

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `live-updates`, `ui`, `zustand`, `tanstack-query`, `realtime`
- **Related Links:** [WEBSOCKETS.md](WEBSOCKETS.md), [ARCHITECTURE.md](../01_core_system/ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## 1. Update Flow

```mermaid
graph LR
    WS[WebSocket Message] --> Handler[Event Handler]
    Handler --> ZS[Zustand Store Update]
    Handler --> TQ[TanStack Query Cache Invalidation]
    ZS --> UI[React Component Re-render]
    TQ --> UI
```

---

## 2. Event-to-UI Mapping

| WebSocket Event | UI Action | Store Affected |
|---|---|---|
| `notification` | Badge counter increment + toast popup | `uiStore.notifications` |
| `queue_update` | Triage table row insert/update/remove | TanStack `triageQueue` query |
| `chat_message` | New message bubble in thread | TanStack `reportChat` query |
| `presence` | Green/grey dot on user avatar | `uiStore.presenceMap` |
| `report_status_change` | Status badge update on report card | TanStack `reports` query |
| `payout_completed` | Wallet balance refresh + success toast | TanStack `wallet` query |
| `system_alert` | Full-width banner at dashboard top | `uiStore.systemAlert` |

---

## 3. Zustand Store Integration

```javascript
// store/uiStore.js
const useUIStore = create((set) => ({
  unreadCount: 0,
  presenceMap: {},
  systemAlert: null,

  incrementUnread: () => set((s) => ({ unreadCount: s.unreadCount + 1 })),
  setPresence: (userId, status) =>
    set((s) => ({ presenceMap: { ...s.presenceMap, [userId]: status } })),
  setSystemAlert: (alert) => set({ systemAlert: alert }),
  clearSystemAlert: () => set({ systemAlert: null }),
}));
```

---

## 4. TanStack Query Cache Invalidation

When a WebSocket event arrives that affects server data, we invalidate the relevant query cache to trigger a background refetch:

```javascript
// hooks/useWebSocket.js
const queryClient = useQueryClient();

socket.onmessage = (event) => {
  const { event: type, payload } = JSON.parse(event.data);
  
  switch (type) {
    case 'queue_update':
      queryClient.invalidateQueries({ queryKey: ['triageQueue'] });
      break;
    case 'chat_message':
      queryClient.invalidateQueries({ queryKey: ['reportChat', payload.report_id] });
      break;
    case 'payout_completed':
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      break;
  }
};
```

---

## 5. Optimistic Updates

For chat messages, we apply optimistic updates to avoid latency:

1. User sends message → immediately appended to local TanStack cache
2. REST POST fires in background
3. If POST fails → optimistic entry rolled back, error toast shown
4. WebSocket confirmation from server replaces optimistic entry with server-confirmed version

---

## 6. Polling Fallback

If WebSocket connection fails after max retries, the frontend falls back to polling:

| Query | Poll Interval |
|---|---|
| Notifications | 15 seconds |
| Triage Queue | 10 seconds |
| Chat Messages | 5 seconds |
| Wallet Balance | 60 seconds |




---

<a name="file-44-docs-05-realtime-and-events-notifications-md"></a>

## File: docs/05_realtime_and_events/NOTIFICATIONS.md

---

# Notifications - Multi-Channel Alert System

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `notifications`, `email`, `sms`, `firebase`, `resend`, `in-app`
- **Related Links:** [WEBSOCKETS.md](WEBSOCKETS.md), [COMMUNICATIONS.md](../02_platform_modules/COMMUNICATIONS.md)
- **Last Updated:** 2026-05-20

---

## 1. Notification Channels

```mermaid
graph TD
    Event[Platform Event] --> Router[Notification Router]
    Router --> InApp[In-App WebSocket]
    Router --> Email[Email via SMTP / Resend]
    Router --> SMS[SMS via Firebase Phone Auth]
    Router --> DB[(PostgreSQL notifications table)]
```

---

## 2. Channel Priority Matrix

| Event Type | In-App | Email | SMS |
|---|:---:|:---:|:---:|
| Report status change | Yes | Yes | No |
| KYC approved/rejected | Yes | Yes | Yes |
| Payout completed | Yes | Yes | Yes |
| New application received | Yes | Yes | No |
| VPN session revoked | Yes | Yes | Yes |
| System maintenance | Yes | Yes | No |
| MFA verification code | No | Yes | Yes |
| Password reset | No | Yes | No |
| Dispute filed | Yes | Yes | No |

---

## 3. Email Providers

### A. Gmail SMTP

```env
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your@gmail.com
MAIL_PASSWORD=your-app-password
```

### B. Resend API

```env
RESEND_API_KEY=re_xxxxxxxxxxxx
```

If `RESEND_API_KEY` is set, email delivery uses Resend. Otherwise it falls back to SMTP.

---

## 4. SMS Delivery

SMS-based verification is handled through Firebase Phone Auth.

- **Primary Use:** phone verification and SMS MFA login
- **Backend Validation:** Firebase ID tokens are verified server-side
- **Backend Config:** `FIREBASE_SERVICE_ACCOUNT_JSON`
- **Client Flow:** the frontend triggers the Firebase challenge and submits the resulting token to the backend

---

## 5. In-App Notification Schema

```json
{
  "id": "uuid",
  "user_id": "uuid",
  "title": "Report Accepted",
  "message": "Your report RPT-2024-0042 has been accepted.",
  "type": "success",
  "read": false,
  "link": "/researcher/reports/uuid",
  "created_at": "2026-05-20T18:37:00Z"
}
```

### Notification Types

| Type | Color | Icon |
|---|---|---|
| `success` | Green | Check |
| `warning` | Orange | Alert |
| `error` | Red | X |
| `info` | Blue | Info |
| `system` | Purple | Bell |

---

## 6. Notification Preferences

Users can configure per-channel preferences in Settings:

| Setting | Default |
|---|---|
| In-app notifications | Always ON (cannot disable) |
| Email notifications | ON |
| SMS notifications | OFF (opt-in) |




---

<a name="file-45-docs-05-realtime-and-events-online-status-md"></a>

## File: docs/05_realtime_and_events/ONLINE_STATUS.md

---

# Online Status — User Presence Tracking

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `presence`, `online`, `offline`, `redis`, `status`
- **Related Links:** [WEBSOCKETS.md](WEBSOCKETS.md), [SESSION_MANAGEMENT.md](../04_security_and_vpn/SESSION_MANAGEMENT.md)
- **Last Updated:** 2026-05-20

---

## 1. Presence Architecture

```mermaid
graph LR
    Connect[WS Connect] --> Redis[Redis SET user:ID:presence ONLINE]
    Redis --> TTL[SET TTL = 90 seconds]
    Heartbeat[WS Heartbeat every 30s] --> Redis
    Disconnect[WS Disconnect] --> Del[Redis DEL user:ID:presence]
    Del --> Pub[Publish presence event OFFLINE]
```

---

## 2. Redis Key Schema

| Key Pattern | Value | TTL | Description |
|---|---|---|---|
| `presence:{user_id}` | `ONLINE` | 90 seconds | Active WebSocket connection |
| `presence:{user_id}:last_seen` | ISO-8601 timestamp | No TTL | Last activity timestamp |
| `presence:{user_id}:device` | `web` / `mobile` | 90 seconds | Connected device type |

---

## 3. Status Lifecycle

| Status | Condition |
|---|---|
| **ONLINE** | Active WebSocket connection + heartbeat within 90s |
| **IDLE** | No user interaction for 5 minutes (heartbeat still active) |
| **OFFLINE** | WebSocket disconnected or TTL expired |

---

## 4. Heartbeat Protocol

- Client sends `{"event": "heartbeat", "payload": {}}` every **30 seconds**
- Server responds with `{"event": "heartbeat", "payload": {"status": "ok"}}`
- Each heartbeat resets the Redis TTL to 90 seconds
- If 3 consecutive heartbeats are missed → server closes WebSocket and marks OFFLINE

---

## 5. Visibility Rules

| Viewer Role | Can See Presence Of |
|---|---|
| **Researcher** | Other researchers (leaderboard only) |
| **Org Member** | Assigned researchers in active programs |
| **Triage Staff** | All online triage staff + assigned researchers |
| **Admin** | All users globally |

---

## 6. Presence Events

Published on `system:presence` channel:

```json
{
  "event": "presence",
  "payload": {
    "user_id": "uuid",
    "status": "ONLINE",
    "role": "researcher",
    "device": "web",
    "timestamp": "2026-05-20T18:37:00Z"
  }
}
```




---

<a name="file-46-docs-05-realtime-and-events-queue-sync-md"></a>

## File: docs/05_realtime_and_events/QUEUE_SYNC.md

---

# Queue Sync — Triage Queue Real-Time Synchronization

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `queue`, `triage`, `sync`, `redis`, `realtime`
- **Related Links:** [TRIAGE.md](../02_platform_modules/TRIAGE.md), [WEBSOCKETS.md](WEBSOCKETS.md)
- **Last Updated:** 2026-05-20

---

## 1. Queue Sync Architecture

```mermaid
graph TD
    Submit[Report Submitted] --> Celery[Celery AI Pipeline]
    Celery --> DB[(PostgreSQL — triage table)]
    Celery --> Redis[Redis Pub/Sub: triage:queue]
    Redis --> WS1[Staff A WebSocket]
    Redis --> WS2[Staff B WebSocket]
    Redis --> WS3[Staff C WebSocket]
    WS1 --> UI1[Dashboard Table Update]
    WS2 --> UI2[Dashboard Table Update]
    WS3 --> UI3[Dashboard Table Update]
```

---

## 2. Queue Event Types

| Event | Trigger | Payload |
|---|---|---|
| `queue_add` | AI pipeline completes — report enters triage | `{ report_id, severity, ai_score, program_id }` |
| `queue_assign` | Auto-assign or manual claim by staff | `{ report_id, assigned_to, timestamp }` |
| `queue_reassign` | Admin moves report to different staff | `{ report_id, from_staff, to_staff }` |
| `queue_remove` | Staff completes triage decision | `{ report_id, decision, timestamp }` |
| `queue_priority_change` | AI confidence update or admin override | `{ report_id, old_priority, new_priority }` |

---

## 3. Auto-Assignment Algorithm

When a new report enters triage, the system assigns it using a load-balanced round-robin with severity weighting:

```
1. Fetch all active triage staff with status = ONLINE
2. Calculate current load: active_reports_count per staff
3. Weight by specialty match (if staff has tagged expertise areas)
4. Assign to staff with lowest weighted load
5. If all staff equal → round-robin by last assignment timestamp
6. If no staff online → queue as UNASSIGNED (admin alert triggered)
```

---

## 4. Queue Ordering Rules

The triage dashboard sorts the queue by:

| Priority | Sort Logic |
|---|---|
| 1 (Highest) | `CRITICAL` severity + high AI confidence |
| 2 | `HIGH` severity |
| 3 | `MEDIUM` severity |
| 4 | `LOW` severity |
| 5 (Lowest) | `INFORMATIONAL` severity |

Within the same priority tier, reports are ordered by submission timestamp (oldest first — FIFO).

---

## 5. Stale Report Detection

Reports sitting unassigned or in-progress for too long trigger escalation:

| Threshold | Action |
|---|---|
| Unassigned > 2 hours | Admin notification |
| In-progress > 24 hours | Reassignment alert |
| NEEDS_INFO no response > 7 days | Auto-close as REJECTED |




---

<a name="file-47-docs-05-realtime-and-events-websockets-md"></a>

## File: docs/05_realtime_and_events/WEBSOCKETS.md

---

# WebSockets — Real-Time Connection Architecture

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `websockets`, `realtime`, `fastapi`, `redis`
- **Related Links:** [EVENT_SYSTEM.md](../01_core_system/EVENT_SYSTEM.md), [ARCHITECTURE.md](../01_core_system/ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## 1. Connection Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Client as Browser Client
    participant WS as FastAPI WebSocket Router
    participant Auth as JWT Validator
    participant Redis as Redis Pub/Sub
    participant DB as PostgreSQL

    Client ->> WS: ws://localhost:8000/ws?token=JWT
    WS ->> Auth: Validate JWT token
    Auth -->> WS: User ID + Role
    WS ->> Redis: SUBSCRIBE user:{user_id}:*
    WS -->> Client: Connection ACK

    Note over Client, Redis: Persistent bidirectional connection

    Redis -->> WS: Channel message published
    WS -->> Client: JSON event payload
    Client ->> WS: Heartbeat PING
    WS -->> Client: Heartbeat PONG
```

---

## 2. Authentication Handshake

WebSocket connections authenticate via JWT query parameter on initial connection:

```
ws://localhost:8000/ws?token=eyJhbGciOiJIUzI1NiIs...
```

- **Token Validation:** The FastAPI WebSocket endpoint extracts the token, validates signature and expiry via the same `decode_token()` used by REST routes.
- **Rejection:** Invalid/expired tokens receive a `4001 UNAUTHORIZED` close frame immediately.
- **Refresh:** Clients must reconnect with a new token after JWT expiry (30 min default).

---

## 3. Channel Subscriptions by Role

| Role | Auto-Subscribed Channels |
|---|---|
| **Researcher** | `user:{id}:notifications`, `report:{id}:chat` (per active report) |
| **Org Member** | `user:{id}:notifications`, `org:{org_id}:activity` |
| **Triage Staff** | `user:{id}:notifications`, `triage:queue` |
| **Admin** | `user:{id}:notifications`, `system:presence`, `admin:alerts` |

---

## 4. Message Frame Format

All WebSocket frames use a consistent JSON envelope:

```json
{
  "event": "string",
  "channel": "string",
  "payload": {},
  "timestamp": "ISO-8601"
}
```

### Supported Event Types

| Event | Direction | Description |
|---|---|---|
| `notification` | Server → Client | In-app alert (report status, KYC update, payout) |
| `queue_update` | Server → Client | Triage queue addition/removal/reassignment |
| `chat_message` | Bidirectional | Report thread message |
| `presence` | Server → Client | User online/offline status change |
| `heartbeat` | Bidirectional | Keep-alive ping/pong |
| `system_alert` | Server → Client | Admin broadcast (maintenance, toggle changes) |

---

## 5. Reconnection Strategy

Clients implement exponential backoff reconnection:

| Attempt | Delay |
|---|---|
| 1 | 1 second |
| 2 | 2 seconds |
| 3 | 4 seconds |
| 4 | 8 seconds |
| 5+ | 15 seconds (max) |

After 5 failed attempts, the client shows a "Connection Lost" banner and retries every 30 seconds.

---

## 6. Backend Implementation

```python
# cypher-backend/app/routers/websocket.py
@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(...)):
    user = validate_ws_token(token)
    if not user:
        await websocket.close(code=4001)
        return
    
    await websocket.accept()
    await register_presence(user.id, status="ONLINE")
    
    try:
        async for message in redis_subscribe(f"user:{user.id}:*"):
            await websocket.send_json(message)
    except WebSocketDisconnect:
        await register_presence(user.id, status="OFFLINE")
```




---

<a name="file-48-docs-06-engineering-claude-md"></a>

## File: docs/06_engineering/CLAUDE.md

---

# CLAUDE.md

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `claude`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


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
- `email_tasks.py` — email delivery and notification fan-out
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

#### authStore shape
```js
// state
{ user: null | { user_type, ...fields }, token: null | string }
// actions
setAuth(user, token)   // login
clearAuth()            // logout
isAuthenticated()      // → boolean
userType()             // → user?.user_type | null
```

#### uiStore shape
```js
// state
{ sidebarOpen: true, mobileSidebarOpen: false, activeModal: null, globalLoading: false }
// actions
toggleSidebar(), toggleMobileSidebar(), closeMobileSidebar()
openModal(name), closeModal()
setGlobalLoading(bool)
```

#### HTTP client
`src/api/axios.js` — single Axios instance with:
- Base URL from `VITE_API_URL` env var (falls back to `http://localhost:8000`)
- Request interceptor: attaches `Authorization: Bearer <token>` from Zustand
- Response interceptor: silent token refresh on 401 (queues concurrent requests during refresh), extracts `error.userMessage` from FastAPI `detail` for toasts

All API functions live in `src/api/index.js`. **Never create a second Axios instance.**

#### API naming convention
Functions are grouped into namespace objects (`authApi`, `usersApi`, `orgsApi`, `programsApi`, `reportsApi`, `applicationsApi`, `walletApi`, `notificationsApi`, `vpnApi`, `triageApi`, `adminApi`, `kycApi`, `documentsApi`, `disputesApi`, `supportApi`). Each exposes plain async functions that call the Axios instance and return the raw response.

#### Routing / role protection
`App.jsx` defines all routes. Wrap private routes with `<ProtectedRoute allowedRoles={[...]} />`.

Pages are organized by role:
```
pages/researcher/   pages/org/   pages/triage/   pages/admin/
pages/auth/         pages/public/                pages/shared/
```

#### Route map (key paths)
| Prefix | Layout | Roles |
|--------|--------|-------|
| `/researcher/*` | ResearcherLayout | RESEARCHER |
| `/org/*` | OrgLayout | ORG_MEMBER |
| `/triage/*` | TriageLayout | STAFF, ADMIN |
| `/admin/*` | AdminLayout | ADMIN |
| `/programs`, `/programs/:id` | role-aware wrapper | RESEARCHER, ORG_MEMBER, ADMIN |
| `/`, `/explore`, `/about`, `/faq` | PublicLayout (or standalone) | public |

#### Forms
React Hook Form + Zod — define a Zod schema, pass it to `zodResolver`, use `register`/`handleSubmit`/`formState.errors`. Toasts via `react-toastify` for success/error feedback.

---

## Frontend Design System

This section is critical. All UI work must follow these patterns — never invent new ones.

### Design tokens (CSS custom properties)

Defined in `src/index.css`. Always use these variables instead of hard-coded colors:

| Variable | Dark | Light | Use |
|----------|------|-------|-----|
| `--bg` | `#08090a` | `#F4F6FB` | Page background |
| `--panel` | `#0f1011` | `#FFFFFF` | Sidebar, header |
| `--surface` | `#191a1b` | `#FFFFFF` | Card backgrounds |
| `--surface-2` | `#28282c` | `#F0F2F9` | Nested surfaces, inputs |
| `--border` | `rgba(255,255,255,0.08)` | `rgba(94,106,210,0.12)` | Card/input borders |
| `--border-subtle` | `rgba(255,255,255,0.05)` | `rgba(94,106,210,0.07)` | Dividers |
| `--accent` | `#5e6ad2` | `#5e6ad2` | Primary accent (indigo) |
| `--accent-light` | `#7170ff` | `#4c59c0` | Accent lighter |
| `--accent-hover` | `#828fff` | `#3d4abd` | Accent hover state |
| `--text` | `#f7f8f8` | `#0F1221` | Primary text |
| `--text-2` | `#d0d6e0` | `#34395E` | Secondary text |
| `--text-3` | `#8a8f98` | `#646E96` | Muted / placeholder |
| `--text-4` | `#62666d` | `#9BA4C5` | Disabled / hint |

**Landing page accent colors** (used only on the public landing):
- Cyan: `#00F0FF` / `#00C8E0`
- Indigo: `#4F46E5` / `#6366f1`
- Violet: `#7C3AED`

### Utility classes

Always use these — never reinvent:

```
.btn              Base button (padding, focus ring)
.btn-primary      background: #5e6ad2, hover: #6b78e5
.btn-secondary    background: var(--surface-2), border: var(--border)
.btn-danger       bg-red-700 hover:bg-red-600
.btn-ghost        background: var(--surface), border: var(--border)

.input            background: var(--surface), border: 1px solid var(--border), rounded-md
                  Use for ALL text/number/select inputs — never raw <input> with ad-hoc classes

.card             background: var(--surface), border: 1px solid var(--border), rounded-lg
```

#### Typography rules
- Labels / section headers: `text-xs font-medium uppercase tracking-wider text-gray-500`
- Body / descriptions: `text-sm text-gray-400`
- Values / headings: `text-sm font-semibold` or `text-base font-bold`
- Page titles: `text-2xl sm:text-3xl font-bold` (NOT `font-black`, NOT `text-5xl`)
- Placeholder text: normal sentence case (`"Search programs..."` NOT `"SEARCH PROGRAMS..."`)
- **Never** use `font-black`, `text-[9px]`, `leading-none`, or `tracking-[0.2em]` in dashboard pages

### Card pattern (glassmorphic dashboard cards)
```jsx
// Standard card — use this everywhere
<div className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6">
  ...
</div>

// Hoverable card (program cards, stat boxes)
<div className="group bg-[#0b0d14] border border-white/10 rounded-[24px] p-6
                transition-all duration-300 hover:border-indigo-500/40
                hover:shadow-2xl hover:-translate-y-1">
  ...
</div>
```
- Border radius on dashboard cards: **`rounded-[24px]`** (not `rounded-2xl`, not `rounded-[28px]`)
- Never use fully opaque backgrounds on cards — use `bg-[#0b0d14]` or `bg-black/40`

### Dashboard layout classes
```
.dash-root              flex min-h-screen bg: var(--bg)
.dash-sidebar           240px wide, var(--panel) background
.dash-sidebar--collapsed 64px wide
.dash-nav-link          text-[11px] font-semibold uppercase tracking-[0.02em]
.dash-nav-active        color: #fff, bg: rgba(94,106,210,0.15)
.dash-header            56px height, var(--panel)
.dash-page              p-4 md:p-7
```

### Badge classes

Map status/severity with these — never create custom badges:

**Severity:** `.badge-critical` `.badge-high` `.badge-medium` `.badge-low` `.badge-none`

**Status:** `.badge-published` `.badge-active` `.badge-draft` `.badge-pending` `.badge-closed`
`.badge-rejected` `.badge-resolved` `.badge-disputed` `.badge-needs-info` `.badge-submitted`
`.badge-in-review` `.badge-accepted` `.badge-selected` `.badge-completed` `.badge-suspended`
`.badge-banned` `.badge-withdrawn` `.badge-paid` `.badge-sent` `.badge-cancelled`
`.badge-overdue` `.badge-held` `.badge-confirmed` `.badge-fixed` `.badge-wont-fix`
`.badge-duplicate` `.badge-new`

Use `<StatusBadge status={...} />` or `<SeverityBadge severity={...} />` from `src/components/common`.

---

## Reusable Components

### `src/components/common` exports
```
PageHeader      props: { title, subtitle, actions }
EmptyState      props: { icon, title, description, action }
StatusBadge     props: { status }   — maps to .badge-* classes
SeverityBadge   props: { severity } — maps to .badge-* classes
LoadingSpinner  props: { size }     — sm | md (default) | lg
StatCard        props: { title, value, icon, trend, color }
                color: 'indigo' | 'green' | 'red' | 'yellow' | 'blue'
```

### `src/components/PremiumUI` exports
```
PremiumShimmer   props: { className }
                 Use for loading skeletons — className sets dimensions, e.g. "h-60 rounded-[24px]"

PremiumStatBox   props: { title, value, icon, color, trend?, onClick? }
                 Hover: y: -5, scale: 1.01 — already animated

PremiumCard      props: { children, className?, title?, icon?, actions? }
                 Hover glow on border (rgba(94,106,210,0.1))

PremiumDropdown  props: { options, value, onChange, placeholder?, icon?, className? }
                 options: Array<{ value, label }>
```

---

## Animation System

All animation work must use the shared presets in `src/utils/motionVariants.js`. Never inline custom `initial`/`animate`/`exit` objects that duplicate these.

### Available exports
```js
// Page-level (used in layouts — already applied globally)
pageVariants      // { initial, animate, exit } — duration 0.22s

// Scroll-reveal (use with whileInView + viewport={viewportOnce})
fadeUp            // opacity 0→1, y 20→0, 0.38s
fadeIn            // opacity 0→1, 0.32s
slideLeft         // opacity + x: -24→0, 0.4s
slideRight        // opacity + x: 24→0, 0.4s
scaleIn           // opacity + scale 0.95→1, 0.3s

// Stagger wrappers (wrap a list — children use staggerItem)
staggerContainer      // staggerChildren: 0.06, delayChildren: 0.05
staggerContainerFast  // staggerChildren: 0.04

// Stagger child (use inside staggerContainer)
staggerItem       // opacity + y 16→0, 0.35s

// Helpers
withDelay(variant, delay)  // clone variant with added delay
viewportOnce      // { once: true, margin: '-60px' }
viewportLazy      // { once: true, margin: '-120px' }
```

### Page transitions
**Already wired globally** in both `DashboardLayout.jsx` (MainLayout) and `PublicLayout.jsx` via `AnimatePresence` keyed on `location.pathname`. Every page gets a fade+slide-up on enter/exit automatically — no per-page setup needed.

### Scroll-reveal pattern
```jsx
import { motion } from 'framer-motion'
import { fadeUp, staggerContainer, staggerItem, viewportOnce } from '../../../utils/motionVariants'

// Single element
<motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={viewportOnce}>
  ...
</motion.div>

// Card grid with stagger
<motion.div className="grid ..." variants={staggerContainer} initial="hidden" whileInView="visible" viewport={viewportOnce}>
  {items.map(item => (
    <motion.div key={item.id} variants={staggerItem}>
      <Card {...item} />
    </motion.div>
  ))}
</motion.div>
```

---

## 3D Landing Page Architecture

The home page (`pages/public/Home.jsx`) uses a persistent 3D globe. This architecture has a critical constraint — **do not break it**.

### File map
```
src/components/three/
  cameraTarget.js       Plain JS module — shared mutable state between GSAP and R3F
  CyberGlobeCanvas.jsx  Fill-parent R3F <Canvas> — no internal position:fixed
  CyberEarth.jsx        Wireframe globe, data nodes, energy shield
  DataParticles.jsx     Background particle field (desktop only)
  SceneCamera.jsx       useFrame camera lerp — reads globalCameraTarget each frame

src/components/landing/
  HeroSection.jsx
  StatsSection.jsx
  HowItWorksSection.jsx
  FeaturesSection.jsx
  TestimonialsSection.jsx
```

### The fixed-canvas rule (CRITICAL)
`position: fixed` breaks when a parent element has a CSS `transform` applied (e.g. from Framer Motion `y` animations). Therefore:

- `Home.jsx` does **NOT** use `PublicLayout` — it is a completely standalone page with its own nav and footer
- `CyberGlobeCanvas` is rendered inside a raw `<div className="fixed inset-0" style={{ zIndex: 0 }}>` that is a **direct child of the page root** — never inside any `motion.div` or transformed container
- The canvas fills its parent (no internal `position:fixed`) — the parent owns the fixed positioning

```jsx
// Home.jsx — correct structure
<div className="w-full bg-[#0B0F19]">
  {/* ① Fixed canvas — never inside a transformed parent */}
  <div className="fixed inset-0" style={{ zIndex: 0, pointerEvents: 'none' }}>
    <CyberGlobeCanvas />
  </div>

  {/* ② Navbar — fixed, z-50 */}
  <LandingNav />

  {/* ③ Scrollable content — z-10 */}
  <div className="relative w-full" style={{ zIndex: 10 }}>
    <HeroSection />
    ...sections...
  </div>

  {/* ④ Footer */}
  <LandingFooter />
</div>
```

### GSAP camera animation
GSAP ScrollTrigger writes to `globalCameraTarget` (plain module-level object). `SceneCamera.jsx` reads it inside `useFrame` and lerps the camera position each frame. No React state, no re-renders, no stale closures.

```js
// cameraTarget.js
export const globalCameraTarget = { x: 0, y: 1.2, z: 9 }
export const GLOBE_CENTER = [0, -4, 0]  // globe sits at world y = -4
```

Globe wireframe opacities are intentionally low (`0.08` cyan, `0.04` indigo) — keep them subtle so they don't compete with text.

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
2. Images are compressed (`src/utils/imageCompression.js`) and POSTed as base64 to `POST /kyc/verify`.
3. Router creates a `kyc_verification_report` record in `PROCESSING` state, then enqueues `kyc_tasks.process_kyc_report`.
4. Celery task calls `ocr_service.py` (EasyOCR; toggled by `KYC_ENABLE_REAL_OCR` setting) and `face_service.py` (face match confidence), then `kyc_service.validate_kyc_data()` for cross-validation against the user's profile.
5. Report moves to `PENDING_ADMIN_REVIEW`. Admin approves/rejects via the Documents page (`pages/admin/Documents.jsx`), and status is read from the latest `kyc_verification_report`.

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

Optional (graceful fallback to console logging if absent): `MAIL_*`, `RESEND_API_KEY`.

The frontend reads `VITE_API_URL` from `cypher-frontend/.env.local` (optional; defaults to `http://localhost:8000`).




---

<a name="file-49-docs-06-engineering-coding-standards-md"></a>

## File: docs/06_engineering/CODING_STANDARDS.md

---

# Coding Standards — Backend & Frontend Conventions

## Document Metadata
- **Type:** Engineering Reference
- **Tags:** `coding`, `standards`, `fastapi`, `react`, `conventions`
- **Related Links:** [CONVENTIONS.md](CONVENTIONS.md), [CONTRIBUTING.md](CONTRIBUTING.md)
- **Last Updated:** 2026-05-20

---

## 1. Backend Standards (FastAPI / Python)

### File Organization
```
app/
├── routers/         # One file per domain (auth.py, reports.py, etc.)
├── models/          # SQLAlchemy ORM models (one file per entity group)
├── schemas/         # Pydantic request/response schemas
├── services/        # Business logic (no HTTP concerns)
├── tasks/           # Celery async tasks
└── utils/           # Pure utility functions
```

### Naming Conventions
| Element | Convention | Example |
|---|---|---|
| Files | `snake_case.py` | `vulnerability_report.py` |
| Classes | `PascalCase` | `VulnerabilityReport` |
| Functions | `snake_case` | `get_report_by_id()` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_UPLOAD_SIZE_MB` |
| Routes | `kebab-case` | `/bounty-programs` |
| Database tables | `snake_case` (plural) | `vulnerability_reports` |

### Router Pattern
```python
@router.post("/reports", response_model=ReportResponse, status_code=201)
async def create_report(
    data: ReportCreate,
    current_user: User = Depends(require_role("researcher")),
    db: Session = Depends(get_db)
):
    report = report_service.create(db, data, current_user)
    return report
```

### Error Handling
```python
# Always use HTTPException with consistent error format
raise HTTPException(
    status_code=404,
    detail={"error": "REPORT_NOT_FOUND", "message": "Report does not exist"}
)
```

---

## 2. Frontend Standards (React / Vite)

### File Organization
```
src/
├── api/             # Axios client + API function files
├── components/      # Shared reusable UI components
├── pages/           # Route-level page components
├── layouts/         # Role-specific dashboard layouts
├── hooks/           # Custom React hooks
├── store/           # Zustand stores
├── utils/           # Pure utility functions
└── constants/       # App-wide constants
```

### Naming Conventions
| Element | Convention | Example |
|---|---|---|
| Components | `PascalCase.jsx` | `ReportCard.jsx` |
| Hooks | `camelCase` prefixed with `use` | `useReportList.js` |
| Stores | `camelCase` suffixed with `Store` | `authStore.js` |
| Utils | `camelCase.js` | `formatCurrency.js` |
| Constants | `UPPER_SNAKE_CASE` | `API_BASE_URL` |
| CSS classes | Tailwind utilities | `className="flex items-center"` |

### Component Pattern
```jsx
const ReportCard = ({ report, onSelect }) => {
  // Hooks first
  const { user } = useAuthStore();
  
  // Derived state
  const isOwner = report.author_id === user.id;
  
  // Handlers
  const handleClick = () => onSelect(report.id);
  
  // Render
  return (
    <div className="report-card" onClick={handleClick}>
      {/* ... */}
    </div>
  );
};

export default ReportCard;
```

---

## 3. Universal Rules

| Rule | Description |
|---|---|
| No magic numbers | Use named constants for all numeric values |
| No console.log in production | Use proper logging (Python: `logging`, JS: remove or conditional) |
| No commented-out code | Delete unused code; use git history to recover |
| Explicit over implicit | Prefer clear, verbose code over clever one-liners |
| Single responsibility | Each function/component does one thing well |
| Error boundaries | All async operations must have error handling |




---

<a name="file-50-docs-06-engineering-component-rules-md"></a>

## File: docs/06_engineering/COMPONENT_RULES.md

---

# Component Rules — React Reusable Component Guidelines

## Document Metadata
- **Type:** Engineering Reference
- **Tags:** `components`, `react`, `reusable`, `patterns`, `guidelines`
- **Related Links:** [UI_UX_SYSTEM.md](UI_UX_SYSTEM.md), [CODING_STANDARDS.md](CODING_STANDARDS.md)
- **Last Updated:** 2026-05-20

---

## 1. Component Categories

| Category | Location | Description |
|---|---|---|
| **Shared** | `src/components/` | Reusable across all roles and pages |
| **Layout** | `src/layouts/` | Role-specific dashboard shells |
| **Page** | `src/pages/{role}/` | Route-level components (one per route) |
| **Feature** | `src/pages/{role}/components/` | Page-specific sub-components |

---

## 2. Shared Component Library

| Component | Props | Description |
|---|---|---|
| `Button` | `variant, size, loading, disabled, onClick` | Primary action button |
| `Badge` | `status, color, size` | Status indicator chip |
| `Card` | `title, subtitle, actions, children` | Content container |
| `Modal` | `isOpen, onClose, title, size` | Dialog overlay |
| `Table` | `columns, data, pagination, sortable` | Data table with sorting |
| `Toast` | `type, message, duration` | Notification popup |
| `Skeleton` | `lines, width, height` | Loading placeholder |
| `Avatar` | `src, name, size, status` | User avatar with presence dot |
| `FileUpload` | `accept, maxSize, multiple, onUpload` | File input with drag-and-drop |
| `StatusBadge` | `status` | Report/user/program status chip |

---

## 3. Component Rules

### Must Follow
1. **One component per file** — no multiple exports
2. **Props interface** — always define prop types (PropTypes or TypeScript)
3. **Default exports** — page and layout components use default export
4. **Named exports** — shared components use named export
5. **No direct API calls** — use custom hooks (`useQuery`, `useMutation`)
6. **No direct store access in shared components** — pass data via props

### Must Avoid
1. ❌ Inline styles (use Tailwind classes or CSS modules)
2. ❌ Hardcoded strings (use constants or i18n keys)
3. ❌ Business logic in components (extract to hooks or utils)
4. ❌ Deeply nested ternaries (use early returns or components)
5. ❌ Props drilling beyond 2 levels (use Zustand store or context)

---

## 4. Component Patterns

### Container/Presenter Pattern
```jsx
// Container: handles data fetching and state
const ReportListContainer = () => {
  const { data, isLoading } = useQuery({ queryKey: ['reports'], queryFn: fetchReports });
  if (isLoading) return <Skeleton lines={5} />;
  return <ReportList reports={data} />;
};

// Presenter: pure UI rendering
const ReportList = ({ reports }) => (
  <div className="space-y-4">
    {reports.map(r => <ReportCard key={r.id} report={r} />)}
  </div>
);
```

### Compound Component Pattern
```jsx
<Card>
  <Card.Header title="Program Details" />
  <Card.Body>{/* content */}</Card.Body>
  <Card.Footer actions={[<Button>Save</Button>]} />
</Card>
```

---

## 5. Form Components

All forms use **React Hook Form + Zod** for validation:

```jsx
const schema = z.object({
  title: z.string().min(10).max(200),
  description: z.string().min(50),
  severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL']),
});

const ReportForm = () => {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  });
  
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Input label="Title" {...register('title')} error={errors.title} />
      {/* ... */}
    </form>
  );
};
```

---

## 6. Testing Requirements

| Component Type | Test Requirement |
|---|---|
| Shared components | Unit tests with React Testing Library |
| Page components | Integration tests with mocked API |
| Form components | Validation tests with edge cases |
| Layout components | Snapshot tests |




---

<a name="file-51-docs-06-engineering-contributing-md"></a>

## File: docs/06_engineering/CONTRIBUTING.md

---

# CONTRIBUTING.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Engineering Guide
- **Tags:** `documentation`, `contributing`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> Entry-point guide for contributors. Full naming, error-handling, and code-style rules are in [CONVENTIONS.md](CONVENTIONS.md).

---

## 1. Getting Started

Follow the setup steps in [README.md](README.md) (prerequisites, environment config, database migrations, and starting all services).

Once running:
- Backend API: http://localhost:8000
- Swagger UI: http://localhost:8000/docs
- Frontend: http://localhost:5173

---

## 2. Development Workflow

1. Branch from `main`
2. Make changes (see conventions below)
3. Run `cd cypher-frontend && npm run lint` before committing frontend changes
4. Commit using [Conventional Commits](https://www.conventionalcommits.org/) format:

```
<type>: <short imperative description>

[optional body]
```

| Type | When to use |
|---|---|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `enhancement:` | Improvement to existing feature |
| `refactor:` | Code restructuring without behavior change |
| `docs:` | Documentation only |
| `test:` | Tests only |
| `chore:` | Build, config, tooling |

**Examples:**
```
feat: add withdrawal cancellation endpoint
fix: correct NDA status transition on researcher decline
docs: update API.md with new testing endpoints
```

Subject line ≤ 72 characters. Use imperative mood ("add", not "adds").

---

## 3. Backend Conventions

The backend follows a strict **3-layer pattern**:

```
routers/{domain}.py     ← HTTP only: parse request, call service, return schema
services/{domain}.py    ← All business logic, DB writes, task enqueueing
models/{domain}.py      ← SQLAlchemy ORM model — no logic
```

Key rules:
- Business logic **must not** live in routers
- Routers **must not** call `session.commit()` — that belongs in services
- Every protected route uses `get_current_user` or `require_role()` from `dependencies.py`
- Sensitive mutations call `write_audit()` from `utils/audit.py`
- Heavy work (email, AI analysis, financial calculation) is always offloaded to Celery tasks — never block the request thread
- Return Pydantic schemas from all endpoints — never return SQLAlchemy model objects directly
- Convert UUIDs with `bin_to_uuid()` from `utils/uuid_helpers.py` when returning IDs to the frontend

See [CONVENTIONS.md](CONVENTIONS.md) for the full naming, error handling, and always/never rules.

---

## 4. Frontend Conventions

| Concern | Approach |
|---|---|
| Server state | TanStack Query (fetching, caching, invalidation) |
| Auth / UI state | Zustand (`authStore.js`, `uiStore.js`) |
| HTTP client | Single Axios instance in `src/api/axios.js` — never create a second instance |
| API functions | All in `src/api/index.js`, grouped by domain |
| Forms | React Hook Form + Zod (`zodResolver`) |
| Notifications | `react-toastify` for success/error feedback |
| Route protection | Wrap private routes with `<ProtectedRoute allowedRoles={[...]} />` |
| Error handling | Axios response interceptor in `axios.js` handles 401 globally — do not duplicate in individual API functions |

Page files live under `src/pages/` organized by role: `researcher/`, `org/`, `triage/`, `admin/`, `auth/`, `public/`, `shared/`.

---

## 5. Code Review Checklist

Before submitting a pull request, verify:

- [ ] Protected routes use `get_current_user` or `require_role()` — no unguarded sensitive endpoints
- [ ] Business logic is in the service layer, not the router
- [ ] All DB writes are followed by `session.commit()` in the service (not the router)
- [ ] Sensitive operations are logged to `audit_log` via `write_audit()`
- [ ] Pydantic response schemas are used — no raw ORM objects returned to the client
- [ ] UUIDs are converted with `bin_to_uuid()` before returning to the frontend
- [ ] Heavy operations (email, AI, financial) are offloaded to Celery tasks
- [ ] New `HTTPException` calls use the correct status code with a descriptive `detail` message
- [ ] No secrets or credentials are hardcoded — all go in `.env`

---

## 6. Related Documentation

| File | Contents |
|---|---|
| [CONVENTIONS.md](CONVENTIONS.md) | Full naming rules, error handling, commit format, always/never list |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System design, component breakdown, data flow |
| [DECISIONS.md](DECISIONS.md) | Architecture Decision Records (why things were built the way they were) |
| [API.md](API.md) | Full endpoint reference |
| [DATABASE.md](DATABASE.md) | Table schemas and state machines |
| [SECURITY.md](SECURITY.md) | Auth, encryption, audit logging, file upload security |
| [TESTING.md](TESTING.md) | How to run tests and add new ones |

---

*Last updated: 2026-04-15 — auto-generated by md-sync.*




---

<a name="file-52-docs-06-engineering-conventions-md"></a>

## File: docs/06_engineering/CONVENTIONS.md

---

# CONVENTIONS.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Engineering Guide
- **Tags:** `documentation`, `conventions`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


## 1. Folder and File Naming

### Backend (`cypher-backend/`)
- Folders: `snake_case` — `app/models/`, `app/routers/`, `app/services/`, `app/tasks/`, `app/utils/`
- Python files: `snake_case` — `auth_service.py`, `email_tasks.py`, `uuid_helpers.py`
- Model files: named by domain (one domain per file) — `user.py`, `program.py`, `finance.py`
- Router files: plural resource name — `reports.py`, `programs.py`, `organizations.py`
- Service files: `{domain}_service.py` — `auth_service.py`, `email_service.py`, `ai_service.py`

### Frontend (`cypher-frontend/src/`)
- Folders: `camelCase` for grouping, `snake_case` never used
- Page components: `PascalCase.jsx` — `ProgramList.jsx`, `ReportDetail.jsx`
- Non-page components: `PascalCase.jsx` — `ProtectedRoute.jsx`, `NavBar.jsx`
- API files: `camelCase.js` — `axios.js`; grouped by domain under `api/`
- Store files: `camelCase` + `Store` suffix — `authStore.js`, `uiStore.js`

---

## 2. Function and Variable Naming

### Python (Backend)
- Functions and methods: `snake_case` — `get_current_user()`, `create_program()`, `send_verification_email()`
- Variables: `snake_case` — `user_id`, `program_status`, `bounty_amount`
- Constants: `UPPER_SNAKE_CASE` — `ACCESS_TOKEN_EXPIRE_MINUTES`, `PLATFORM_FEE_PERCENT`
- Classes (models/schemas): `PascalCase` — `VulnerabilityReport`, `ProgramRewardConfig`
- Pydantic schemas: suffix with request/response intent — `ProgramCreate`, `ProgramResponse`, `ProgramUpdate`

### JavaScript/JSX (Frontend)
- Variables and functions: `camelCase` — `fetchPrograms()`, `currentUser`, `isLoading`
- React components: `PascalCase` — `ProgramList`, `SubmitReport`
- React Query hooks: `use` prefix — `usePrograms()`, `useReportDetail()`
- Zustand stores: `use` prefix — `useAuthStore()`, `useUiStore()`
- Event handlers: `handle` prefix — `handleSubmit()`, `handleCancel()`

---

## 3. API Endpoint Naming (REST)

- Use plural nouns for resources: `/programs`, `/reports`, `/organizations`
- Nest sub-resources under their parent: `/programs/{program_id}/scope`, `/reports/{report_id}/comments`
- Use HTTP verbs to express action (not verbs in URLs):
  - `GET /programs` — list
  - `POST /programs` — create
  - `GET /programs/{id}` — get one
  - `PATCH /programs/{id}` — partial update
  - `DELETE /programs/{id}` — delete
- For non-CRUD actions, append a verb noun: `/applications/{id}/select`, `/applications/{id}/accept`, `/reports/{id}/submit`
- Status changes get their own endpoint: `PATCH /programs/{id}/status`
- No trailing slashes
- Versioning: not currently applied (all routes are unversioned)

---

## 4. Error Handling

### Backend
- Use FastAPI `HTTPException` with appropriate status codes — never return 200 for errors
- Common codes: `400` (bad input), `401` (unauthenticated), `403` (forbidden), `404` (not found), `409` (conflict/duplicate), `422` (validation error from Pydantic)
- Include a descriptive `detail` string in every `HTTPException`
- Catch external service errors (Firebase, Resend, SMTP) and log them; do not propagate raw exception messages to clients
- Celery task failures: tasks should have retry logic for transient errors; log failures to the task logger

### Frontend
- Use Zod schemas on all form inputs — validate before submission
- Use TanStack Query's `onError` callbacks to surface API errors
- Use `react-toastify` for user-facing error and success notifications
- Axios interceptor in `axios.js` handles 401 (token refresh) and 403 (redirect to login) globally — do not duplicate this logic in individual API functions

---

## 5. Commit Message Format

Follow Conventional Commits:

```
<type>: <short imperative description>

[optional body]
```

Types in use:
- `feat:` — new feature
- `fix:` — bug fix
- `enhancement:` — improvement to existing feature
- `refactor:` — code restructuring without behavior change
- `docs:` — documentation only
- `test:` — tests only
- `chore:` — build, config, tooling

Examples:
```
feat: add 3-way handshake when applying to program
fix: correct NDA status transition on decline
enhancement: improve triage queue filtering
```

- Subject line ≤ 72 characters
- Use imperative mood ("add", not "adds" or "added")
- Reference issue numbers in body if applicable

---

## 6. Code Review Checklist

- [ ] Does the route use `get_current_user` dependency? No unprotected sensitive endpoints.
- [ ] Is business logic in the service layer, not the router?
- [ ] Are all DB writes followed by `session.commit()`? No uncommitted writes left in flight.
- [ ] Are sensitive operations logged to `audit_log`?
- [ ] Are Pydantic response schemas used — no raw ORM objects returned to the client?
- [ ] Are UUIDs converted with `bin_to_uuid()` before returning to the frontend?
- [ ] Are heavy operations (email, AI, financial) offloaded to Celery tasks?
- [ ] Are new `HTTPException` calls using the correct status codes with descriptive `detail` messages?

---

## 7. Always / Never

### Always
- Use `get_current_user` dependency for every protected route
- Offload email, SMS, AI analysis, and financial calculations to Celery tasks
- Log sensitive mutations (auth events, admin actions, financial transactions) via `audit.py` helpers
- Convert binary UUIDs using `uuid_helpers.py` at API boundaries
- Validate all file uploads for type and size before writing to disk
- Return Pydantic schemas from all endpoints — never return SQLAlchemy model objects directly
- Use `PATCH` for partial updates (not `PUT`)

### Never
- Never hardcode secrets, API keys, or credentials in source code — all secrets go in `.env`
- Never bypass the `get_current_user` auth dependency for routes that should be protected
- Never skip `audit_log` entries for admin actions, financial transactions, or auth events
- Never edit DB tables directly with ALTER TABLE in production — always use an Alembic migration
- Never store plaintext passwords, plaintext OTP codes, or unencrypted account credentials
- Never commit `.env` files — they are git-ignored and must stay local
- Never call `session.commit()` inside a router — commit in the service layer after all writes succeed




---

<a name="file-53-docs-06-engineering-deployment-md"></a>

## File: docs/06_engineering/DEPLOYMENT.md

---

# DEPLOYMENT.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Engineering Guide
- **Tags:** `documentation`, `deployment`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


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
| `b1124db5` | 2026-04-11 | Org onboarding fields; team management invitation engine **(latest)** |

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




---

<a name="file-54-docs-06-engineering-testing-md"></a>

## File: docs/06_engineering/TESTING.md

---

# TESTING.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Engineering Guide
- **Tags:** `documentation`, `testing`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> Testing strategy, how to run tests, and guidance for adding new tests.

---

## 1. Overview

**Test runner:** pytest >= 8.0.0  
**Async support:** pytest-asyncio >= 0.23.0  
**API testing:** FastAPI `TestClient` (wraps httpx)

There is currently no `conftest.py`, `pytest.ini`, or shared fixture infrastructure. Tests are standalone scripts that create and clean up their own test data. Three focused test scripts exist alongside several utility scripts for manual verification.

---

## 2. Running Tests

All commands assume you are in `cypher-backend/` with the virtualenv active:

```bash
cd cypher-backend
venv/Scripts/activate      # Windows
# source venv/bin/activate  # macOS/Linux
```

```bash
# Bounty calculation logic
python smoke_test.py

# KYC submission endpoint (POST /kyc/verify)
python test_kyc_submit.py

# NDA signing workflow (POST /applications/{id}/sign-nda)
python test_sign_nda.py
```

Each script exits with a printed result or raises on failure. No pytest runner is needed — they are self-contained.

---

## 3. Test Files

### `smoke_test.py`
**What it tests:** Bounty tier midpoint calculation and down-payment invoice generation.

| Scenario | Expected |
|---|---|
| Full tier config (low/medium/high/critical all set) | Midpoints calculated correctly for each severity |
| Cascading bottom tier (low/medium disabled, high enabled) | Selects next-available lowest tier as base |
| Down-payment invoice | Invoice created at correct 20% of total bounty |

**Approach:** Calls service functions directly with a live DB session. Rolls back all test data after each assertion.

---

### `test_kyc_submit.py`
**What it tests:** `POST /kyc/verify` end-to-end.

**Approach:** Uses FastAPI `TestClient`; queries the database for an existing researcher user; mocks the `get_current_user` dependency via `app.dependency_overrides`; submits dummy base64-encoded images for `id_front`, `id_back`, and `selfie`.

**Output:** Prints response status and body. Writes exception traceback to `err2.txt` on failure.

**Prerequisites:** A researcher user must exist in the database (`verify_user.py` can activate one).

---

### `test_sign_nda.py`
**What it tests:** `POST /applications/{application_id}/sign-nda` full researcher onboarding flow.

**Approach:**
1. Creates a temporary `User` (RESEARCHER type)
2. Creates a `Researcher` profile
3. Creates a `Program` and `Program_Researcher` record (status=ACCEPTED)
4. Creates an `Application` (status=ACCEPTED)
5. Mocks `get_current_user` to return the test user
6. Calls the endpoint and asserts `application.status` transitions correctly
7. Rolls back all created records on teardown

---

## 4. Utility Scripts

These scripts are not tests — they are one-off helpers for manual verification and database inspection.

| Script | Purpose | How to run |
|---|---|---|
| `check_db.py` | Print all `Program_Researcher`, `Application`, and `Invoice` records | `python check_db.py` |
| `verify_user.py` | Set `is_active=True`, `is_verified=True` for a user by email | Edit target email in file, then `python verify_user.py` |
| `seed_egyptian_data.py` | Populate database with realistic Egyptian test data (users, orgs, programs, reports) | `python seed_egyptian_data.py` |
| `debug_admin.py` / `debug_login.py` | Debug admin account and login issues | `python debug_admin.py` |
| `reset_admin_password.py` | Reset the admin user's password | `python reset_admin_password.py` |

---

## 5. Coverage Gaps

The following areas have **no automated test coverage** today:

- Auth endpoints (register, login, MFA, password reset, token refresh)
- Program lifecycle (create, publish, close)
- Application workflow (apply, select, accept)
- Report submission and triage pipeline
- Financial system (escrow, invoices, payouts, withdrawals)
- Reviews and disputes
- Admin actions
- No CI/CD pipeline (GitHub Actions, etc.) is configured

---

## 6. Adding New Tests

### Pattern: endpoint test with mocked auth

```python
from fastapi.testclient import TestClient
from app.main import app
from app.dependencies import get_current_user

def test_my_endpoint(db_session):
    # 1. Create test data
    user = User(...)
    db_session.add(user)
    db_session.flush()

    # 2. Mock auth dependency
    app.dependency_overrides[get_current_user] = lambda: user

    # 3. Call endpoint
    client = TestClient(app)
    response = client.post("/some/endpoint", json={...})
    assert response.status_code == 200

    # 4. Always rollback
    db_session.rollback()
    app.dependency_overrides.clear()
```

### Rules
- Use `app.dependency_overrides[get_current_user] = lambda: user` to inject a test user
- Always call `db.rollback()` (or wrap in a transaction) to clean up test data
- Use `db.flush()` (not `commit()`) when you need an ID but want the transaction to remain open for rollback
- Test files that hit the DB need a live PostgreSQL connection — ensure `DATABASE_URL` is set in `.env`

---

## Related

- [ARCHITECTURE.md](ARCHITECTURE.md) — service layer patterns used in tests
- [DATABASE.md](DATABASE.md) — table schemas for constructing test fixtures

---

*Last updated: 2026-04-15 — auto-generated by md-sync.*




---

<a name="file-55-docs-06-engineering-ui-ux-system-md"></a>

## File: docs/06_engineering/UI_UX_SYSTEM.md

---

# UI/UX System — Visual Design Guidelines & Theme Architecture

## Document Metadata
- **Type:** Engineering Reference
- **Tags:** `ui`, `ux`, `design-system`, `theme`, `zustand`, `tailwind`
- **Related Links:** [COMPONENT_RULES.md](COMPONENT_RULES.md), [ARCHITECTURE.md](../01_core_system/ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## 1. Theme Architecture

```mermaid
graph LR
    ThemeStore[Zustand themeStore] --> CSS[CSS Variables]
    CSS --> Components[React Components]
    ThemeStore --> LocalStorage[Persisted to localStorage]
    System[OS Preference] --> ThemeStore
```

### Theme Modes
| Mode | Description |
|---|---|
| `light` | Light background, dark text |
| `dark` | Dark background, light text |
| `system` | Follow OS preference (prefers-color-scheme) |

### Zustand Theme Store
```javascript
const useThemeStore = create(persist((set) => ({
  theme: 'system', // 'light' | 'dark' | 'system'
  setTheme: (theme) => set({ theme }),
}), { name: 'cypher-theme' }));
```

---

## 2. Color Palette

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--bg-primary` | `#FFFFFF` | `#0F172A` | Page background |
| `--bg-secondary` | `#F1F5F9` | `#1E293B` | Card/panel background |
| `--text-primary` | `#0F172A` | `#F8FAFC` | Body text |
| `--text-secondary` | `#64748B` | `#94A3B8` | Muted text |
| `--accent` | `#6366F1` | `#818CF8` | Primary action buttons |
| `--success` | `#22C55E` | `#4ADE80` | Success states |
| `--warning` | `#F59E0B` | `#FBBF24` | Warning states |
| `--error` | `#EF4444` | `#F87171` | Error states |
| `--border` | `#E2E8F0` | `#334155` | Borders and dividers |

---

## 3. Typography

| Level | Font | Size | Weight | Line Height |
|---|---|---|---|---|
| H1 | Inter | 2.25rem (36px) | 800 | 1.2 |
| H2 | Inter | 1.875rem (30px) | 700 | 1.25 |
| H3 | Inter | 1.5rem (24px) | 600 | 1.3 |
| Body | Inter | 1rem (16px) | 400 | 1.5 |
| Small | Inter | 0.875rem (14px) | 400 | 1.4 |
| Caption | Inter | 0.75rem (12px) | 500 | 1.3 |

---

## 4. Spacing & Layout

| Token | Value | Usage |
|---|---|---|
| `--space-xs` | 4px | Tight inline spacing |
| `--space-sm` | 8px | Between related elements |
| `--space-md` | 16px | Standard padding |
| `--space-lg` | 24px | Section spacing |
| `--space-xl` | 32px | Page section gaps |
| `--space-2xl` | 48px | Major section dividers |

### Responsive Breakpoints
| Breakpoint | Width | Target |
|---|---|---|
| `sm` | 640px | Mobile landscape |
| `md` | 768px | Tablet |
| `lg` | 1024px | Small desktop |
| `xl` | 1280px | Desktop |
| `2xl` | 1536px | Large desktop |

---

## 5. Animation Standards

| Animation | Duration | Easing | Usage |
|---|---|---|---|
| Page transition | 300ms | ease-in-out | Route changes |
| Modal open/close | 200ms | ease-out | Dialog overlays |
| Hover effect | 150ms | ease | Button/card hover |
| Toast entry | 400ms | spring | Notification popups |
| Loading skeleton | 1.5s | linear (loop) | Content placeholders |

### Libraries
- **Framer Motion** — page transitions, modal animations, list reordering
- **GSAP** — complex scroll-based animations, landing page effects
- **Three.js + React Three Fiber** — 3D elements on public pages

---

## 6. Accessibility

| Requirement | Standard |
|---|---|
| Color contrast | WCAG AA (4.5:1 for text) |
| Focus indicators | Visible outline on all interactive elements |
| Screen reader | aria-labels on buttons, form inputs, navigation |
| Keyboard navigation | Tab order follows visual layout |
| Reduced motion | Respect `prefers-reduced-motion` media query |




---

<a name="file-56-docs-06-engineering-versioning-md"></a>

## File: docs/06_engineering/VERSIONING.md

---

# Versioning — API Versioning & Migration Tracking

## Document Metadata
- **Type:** Engineering Reference
- **Tags:** `versioning`, `api`, `migrations`, `changelog`
- **Related Links:** [API.md](../01_core_system/API.md), [DEPLOYMENT.md](DEPLOYMENT.md)
- **Last Updated:** 2026-05-20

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




---

<a name="file-57-docs-06-engineering-navigation-md"></a>

## File: docs/06_engineering/navigation.md

---

# 🧭 Cypher Platform Navigation (Exhaustive List)

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `navigation`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


This document provides direct links to **every page** within the Cypher platform. Ensure your local development server is running (`npm run dev`) at **http://localhost:5173**.

---

## 🧬 1. Researcher Section
Pages for security researchers to find work, submit reports, and track earnings.

| Page Name | Direct Link | Description |
| :--- | :--- | :--- |
| **Home Page (Researcher)** | [Visit Home](http://localhost:5173/) | Main landing page |
| **Researcher Dashboard** | [Go to Dashboard](http://localhost:5173/researcher/dashboard) | Overview of activity, stats, and reports |
| **Onboarding Wizard** | [Start Onboarding](http://localhost:5173/researcher/onboarding) | KYC and profile setup for researchers |
| **Program Directory** | [Explore Programs](http://localhost:5173/programs) | Browse all active bug bounty programs |
| **Program Detail** | [View Example Program](http://localhost:5173/programs/1) | Specific program rules and scope |
| **My Applications** | [View Applications](http://localhost:5173/researcher/applications) | Track program invitations and approvals |
| **NDA Review Page** | [Open NDA Flow](http://localhost:5173/researcher/applications/1/nda) | Full-page legal review and signature step for accepted applications |
| **My Reports** | [View Reports](http://localhost:5173/researcher/reports) | History of all submitted vulnerabilities |
| **Submit New Report** | [Submit Vulnerability](http://localhost:5173/researcher/reports/new) | Vulnerability submission form |
| **Report Details** | [View Example Report](http://localhost:5173/researcher/reports/1) | Status updates and chat for a specific report |
| **Researcher Wallet** | [Open Wallet](http://localhost:5173/researcher/wallet) | Balance, transactions, and withdrawal |
| **VPN Environment** | [Connect to VPN](http://localhost:5173/researcher/vpn) | Virtual testing lab and credentials |
| **Leaderboard** | [View Leaderboard](http://localhost:5173/researcher/leaderboard) | Top researchers by rank and points |

*Last updated: 2026-05-18 — auto-generated by md-sync.*
| **Reviews & Disputes** | [Reviews Center](http://localhost:5173/researcher/reviews) | Manage ratings and open disputes |
| **Researcher Settings** | [Account Settings](http://localhost:5173/researcher/settings) | Profile, security, and preferences |
| **Notifications** | [My Notifications](http://localhost:5173/researcher/notifications) | System alerts and message center |

---

## 🏢 2. Organization Section
Pages for companies to manage their bounty programs and review security researcher submissions.

| Page Name | Direct Link | Description |
| :--- | :--- | :--- |
| **Org Dashboard** | [Go to Dashboard](http://localhost:5173/org/dashboard) | Enterprise oversight and security posture |
| **Org Onboarding** | [Complete Setup](http://localhost:5173/org/onboarding) | Company verification and setup |
| **Team Management** | [Manage Team](http://localhost:5173/org/team) | Invite and manage internal security staff |
| **Program Management** | [Manage Programs](http://localhost:5173/org/programs) | List of all company bounty programs |
| **Create New Program** | [Launch Program](http://localhost:5173/org/programs/create) | Program builder and scope editor |
| **Program Detail (Org)** | [View Example Program](http://localhost:5173/org/programs/1) | Organization view of a program |
| **Program Activity** | [Program Activity](http://localhost:5173/org/programs/1/activity) | Timeline of program events |
| **Program Analytics** | [Program Analytics](http://localhost:5173/org/programs/1/analytics) | Deep dive into program performance |
| **Review Submissions** | [Review Reports](http://localhost:5173/org/reports) | Triage and reward vulnerability reports |
| **Researcher Applications** | [View Applications](http://localhost:5173/org/applications) | Approve/Reject researcher access |
| **Documents & KYC** | [Org Documents](http://localhost:5173/org/documents) | Legal filings and verification docs |
| **Organization Wallet** | [Org Wallet](http://localhost:5173/org/wallet) | Company balance and funding |
| **Payment History** | [Billing & Payments](http://localhost:5173/org/payments) | Invoices and bounty payout history |
| **Escrow Authorization** | [Authorize Pending Escrow](http://localhost:5173/org/payments/escrow/1) | Full-page Visa funding and OTP authorization flow |
| **Company Profile** | [Edit Profile](http://localhost:5173/org/profile) | Public-facing company information |
| **Reviews & Disputes** | [Dispute Center](http://localhost:5173/org/reviews) | Handle researcher rating disputes |
| **Settings** | [Org Settings](http://localhost:5173/org/settings) | Org-wide security and configs |
| **Notifications** | [Org Notifications](http://localhost:5173/org/notifications) | Enterprise alerts |

---

## 🛡️ 3. Admin Section
Platform-wide administrative controls and operational monitoring.

| Page Name | Direct Link | Description |
| :--- | :--- | :--- |
| **Admin Dashboard** | [Go to Dashboard](http://localhost:5173/admin/dashboard) | Master platform overview |
| **Command Center (NOC)** | [System Status](http://localhost:5173/admin/command-center) | Real-time platform health monitoring |
| **User Management** | [Manage Users](http://localhost:5173/admin/users) | Admin control over all user accounts |
| **Organization Management** | [Manage Orgs](http://localhost:5173/admin/organizations) | Oversight of company accounts |
| **Report Oversight** | [Global Reports](http://localhost:5173/admin/reports) | Monitor all submissions platform-wide |
| **Finance Oversight** | [Platform Finance](http://localhost:5173/admin/finance) | Revenue and escrow monitoring |
| **Audit Logs** | [View System Logs](http://localhost:5173/admin/audit-logs) | Detailed security and action logs |
| **Dispute Center** | [Resolve Disputes](http://localhost:5173/admin/disputes) | Final authority on report disputes |
| **VPN Infrastructure** | [VPN Monitor](http://localhost:5173/admin/vpn) | Researcher testing environment monitor |
| **Abuse Management** | [Abuse Controls](http://localhost:5173/admin/abuse) | Fraud detection and banning tools |
| **Admin Management** | [Admin Roles](http://localhost:5173/admin/management) | Manage other administrator accounts |
| **Support Center** | [Support Tickets](http://localhost:5173/admin/support) | Internal helpdesk for users |
| **Global Settings** | [System Settings](http://localhost:5173/admin/settings) | Platform-wide configuration |
| **Admin Notifications** | [Admin Alerts](http://localhost:5173/admin/notifications) | High-priority platform alerts |

---

## 🔍 4. Triage Section (Triagers/Staff)
Specialized workflow for the triage team to verify and validate vulnerability reports.

| Page Name | Direct Link | Description |
| :--- | :--- | :--- |
| **Triage Dashboard** | [Go to Dashboard](http://localhost:5173/triage/dashboard) | Personal triage activity overview |
| **Verification Queue** | [Open Queue](http://localhost:5173/triage/queue) | Active list of reports pending validation |
| **Report Detail (Triage)** | [Review Report Example](http://localhost:5173/triage/reports/1) | Expert review interface for reports |
| **AI Triage Logs** | [View AI Analysis](http://localhost:5173/triage/ai-logs) | Logs of AI-assisted vulnerability scoring |
| **Team Performance** | [My Stats](http://localhost:5173/triage/performance) | Individual triager efficiency metrics |
| **Triage Team Load** | [Team Overview](http://localhost:5173/triage/team) | Resource management for triage staff |
| **Triage Settings** | [Triage Settings](http://localhost:5173/triage/settings) | Triage workflow preferences |
| **Triage Notifications** | [Triage Alerts](http://localhost:5173/triage/notifications) | New submission alerts |

---

## 🌐 5. Public & Auth Section
General pages, discovery, and authentication flows.

| Page Name | Direct Link | Description |
| :--- | :--- | :--- |
| **Main Landing Page** | [Visit Home](http://localhost:5173/) | Global entry point |
| **Login** | [Sign In](http://localhost:5173/login) | Authentication gateway |
| **Register** | [Sign Up](http://localhost:5173/register) | Account creation |
| **MFA Authentication** | [MFA Entry](http://localhost:5173/mfa) | Multi-factor login |
| **Forgot Password** | [Reset Form](http://localhost:5173/forgot-password) | Recovery request |
| **Reset Password** | [New Password](http://localhost:5173/reset-password) | Password update page |
| **Verify Email** | [Verification](http://localhost:5173/verify-email) | Email confirmation flow |
| **Explore Platform** | [Browse](http://localhost:5173/explore) | Public overview of capabilities |
| **Explore Researcher** | [Researcher Info](http://localhost:5173/explore/researcher) | Info for security professionals |
| **Explore Org** | [Organization Info](http://localhost:5173/explore/organization) | Info for corporate security teams |
| **Intelligence Feed** | [Cyber Intelligence](http://localhost:5173/intelligence) | Public threat intelligence feed |
| **Researcher Profile** | [Researcher Example Profile](http://localhost:5173/researchers/1) | Public profile of a researcher |
| **FAQ** | [Help Center](http://localhost:5173/faq) | Frequently Asked Questions |
| **About Us** | [Our Mission](http://localhost:5173/about) | Team and platform history |
| **Privacy Policy** | [View Privacy](http://localhost:5173/privacy) | Data handling policies |
| **Terms of Service** | [Terms](http://localhost:5173/terms) | Legal agreement |




---

<a name="file-58-docs-07-business-and-operations-business-model-canvas-md"></a>

## File: docs/07_business_and_operations/BUSINESS_MODEL_CANVAS.md

---

# Business Model Canvas — Cypher

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `business-model-canvas`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


## 1. Customer Segments

| Segment | Description |
|---|---|
| **Security Researchers** | Freelance ethical hackers, pentesters, and bug hunters seeking paid vulnerability disclosure opportunities |
| **Organizations (Companies)** | Egyptian and regional businesses (fintech, e-commerce, SaaS, gov-adjacent) that need continuous security coverage without a full internal red team |
| **Enterprise / High-Value Targets** | Larger firms requiring managed, scoped programs with SLA-backed triage and isolated VPN testing environments |

---

## 2. Value Propositions

### For Researchers
- Access to a curated marketplace of paid bug bounty programs
- KYC-verified identity = credibility and trust with organizations
- Transparent wallet + double-entry ledger for instant, auditable payouts
- Isolated VPN testing environments — safe, legal scope enforcement
- Reputation system and CVSS-scored report feedback

### For Organizations
- On-demand access to a vetted researcher pool — no recruitment cost
- Managed triage layer (Cypher staff reviews before org sees anything)
- AI-assisted duplicate detection and severity scoring
- Full audit trail, dispute resolution, and compliance documentation
- Controlled program scoping with VPN-enforced boundaries

---

## 3. Channels

- **Platform website** — public program explorer, researcher/org landing pages
- **Direct sales** — org onboarding and account management
- **Community & word-of-mouth** — researcher reputation leaderboards, social sharing of disclosed CVEs
- **Partner referrals** — cybersecurity firms, compliance consultancies
- **Content marketing** — FAQ, educational pages, disclosed vulnerability writeups

---

## 4. Customer Relationships

| Type | How |
|---|---|
| **Self-service** | Researchers sign up, complete KYC, browse and join programs autonomously |
| **Assisted onboarding** | Org onboarding wizard + account manager for enterprise clients |
| **Managed service** | Cypher triage team handles report validation before org involvement |
| **Community** | Leaderboards, reputation scores, and researcher performance dashboards |
| **Support** | In-platform support tickets, dispute resolution, admin command center |

---

## 5. Revenue Streams

| Stream | Model |
|---|---|
| **Platform fee on payouts** | % commission taken from each bounty paid to researchers (primary revenue) |
| **Organization subscription / program fee** | Monthly or per-program fee for orgs to publish and manage programs |
| **Managed triage SLA tier** | Premium tier for guaranteed triage turnaround time |
| **VPN environment provisioning** | Usage-based fee for isolated testing infrastructure |
| **Enterprise contracts** | Fixed-fee managed programs for large orgs with custom scopes |

---

## 6. Key Resources

| Resource | Detail |
|---|---|
| **Platform** | FastAPI backend, React frontend, PostgreSQL, Celery async workers |
| **Triage team** | Cypher staff who validate and score incoming vulnerability reports |
| **KYC pipeline** | OCR + face-liveness verification ensuring researcher identity |
| **VPN infrastructure** | Isolated environments for safe, scoped security testing |
| **AI models** | Duplicate detection, CVSS scoring, reputation recalculation |
| **Researcher community** | Verified pool of ethical hackers (the supply side of the marketplace) |

---

## 7. Key Activities

- Vetting and onboarding security researchers (KYC, reputation tracking)
- Running the triage pipeline (AI pre-screening → staff review → org delivery)
- Maintaining VPN testing environments for scoped program access
- Processing payouts through a compliant double-entry ledger
- Dispute resolution and audit logging for every sensitive action
- Org program lifecycle management (create, scope, publish, close)

---

## 8. Key Partnerships

| Partner | Role |
|---|---|
| **Payment / banking rails** | Wallet funding and researcher withdrawals (local Egyptian + international) |
| **KYC / OCR providers** | EasyOCR, face liveness APIs for identity verification |
| **Cloud / VPN infrastructure** | VPN provisioning and isolated environment hosting |
| **Compliance & legal** | Responsible disclosure legal frameworks, data protection (Egypt PDPL) |
| **Cybersecurity firms** | Referral partners who recommend Cypher to their clients |

---

## 9. Cost Structure

| Cost | Type |
|---|---|
| **Engineering & platform** | Salaries, hosting, CI/CD — largest fixed cost |
| **Triage team** | Staff salaries for report validation (scales with volume) |
| **VPN infrastructure** | Variable — scales with active programs |
| **KYC verification** | Per-submission API costs (OCR, face match) |
| **Payment processing** | Transaction fees on withdrawals and deposits |
| **Sales & marketing** | Org acquisition, researcher community growth |
| **Legal & compliance** | Responsible disclosure policies, data privacy |

---

## Summary

Cypher is a **managed bug bounty marketplace** positioned for the Egyptian and regional market. It captures value by sitting between organizations that need security coverage and researchers who supply it — taking a platform fee on every bounty while differentiating through a human-backed triage layer, KYC-verified researchers, AI-assisted scoring, and controlled VPN testing environments.




---

<a name="file-59-docs-07-business-and-operations-compliance-md"></a>

## File: docs/07_business_and_operations/COMPLIANCE.md

---

# Compliance — Regulatory Standards & Data Protection

## Document Metadata
- **Type:** Business & Legal Reference
- **Tags:** `compliance`, `gdpr`, `kyc`, `kyb`, `iso`, `data-protection`
- **Related Links:** [SECURITY.md](../04_security_and_vpn/SECURITY.md), [LEGAL.md](LEGAL.md)
- **Last Updated:** 2026-05-20

---

## 1. Data Protection (GDPR Alignment)

| Principle | Implementation |
|---|---|
| **Lawful Basis** | Consent (registration) + Legitimate Interest (security research) |
| **Data Minimization** | Collect only required fields for each role |
| **Purpose Limitation** | PII used only for verification and platform operations |
| **Storage Limitation** | Retention policies per data category (see below) |
| **Right to Access** | Users can download their data via settings page |
| **Right to Erasure** | Users can request account deletion (admin-approved) |
| **Data Portability** | Reports and profile data exportable as JSON/PDF |
| **Breach Notification** | Admin notified within 1 hour; users within 72 hours |

---

## 2. KYC/KYB Compliance

### KYC (Know Your Customer) — Researchers
| Check | Method | Compliance Standard |
|---|---|---|
| Identity Document | OCR extraction (EasyOCR) | Government-issued ID required |
| Face Liveness | Webcam capture + YuNet/SFace match | Anti-spoofing: requires live camera |
| Document Authenticity | Pattern matching + admin visual review | Manual verification gate |
| Daily Submission Limit | Max 3 per day | Prevents abuse |
| Face Match Threshold | 85% minimum | Configurable via `KYC_FACE_MATCH_THRESHOLD` |

### KYB (Know Your Business) — Organizations
| Check | Method | Compliance Standard |
|---|---|---|
| Commercial Registration | Document upload + NIM vision analysis | Government-issued document |
| Tax Registration | Document upload + admin review | Valid tax ID verification |
| Utility Bill | Document upload for address verification | Recent (< 3 months) |
| Admin Review | Human verification of all documents | Final approval gate |

---

## 3. Data Retention Policies

| Data Category | Retention Period | After Expiry |
|---|---|---|
| User accounts (active) | Indefinite | Maintained |
| User accounts (deleted) | 30 days soft-delete, then anonymize | PII removed |
| KYC/KYB documents | 2 years after verification | Securely deleted |
| Vulnerability reports | 5 years | Archived (read-only) |
| Financial records | 7 years | Legal compliance hold |
| Audit logs | 2 years (security), 5 years (financial) | Archived |
| VPN session logs | 1 year | Deleted |
| Chat messages | 2 years | Archived |

---

## 4. Security Compliance Alignment

| Standard | Status | Notes |
|---|---|---|
| **ISO 27001** | Aligned | Information security management practices followed |
| **SOC 2 Type II** | Planned | Audit trail + access controls in place |
| **PCI DSS** | N/A | No direct payment card processing (escrow model) |
| **OWASP Top 10** | Addressed | Input validation, auth, injection prevention |

---

## 5. Encryption Standards

| Data State | Method | Standard |
|---|---|---|
| Data at rest (DB) | PostgreSQL TDE or disk encryption | AES-256 |
| Data at rest (files) | Encrypted filesystem | AES-256 |
| Data in transit (API) | TLS 1.3 | HTTPS required |
| Data in transit (VPN) | WireGuard | ChaCha20-Poly1305 |
| Passwords | bcrypt | Cost factor 12 |
| JWT signing | HMAC | HS256 |

---

## 6. Access Auditing

All access to PII is logged:
- Who accessed what data
- When it was accessed
- From which IP address
- What action was performed

See [AUDIT_LOGGING.md](../04_security_and_vpn/AUDIT_LOGGING.md) for full schema.




---

<a name="file-60-docs-07-business-and-operations-decisions-md"></a>

## File: docs/07_business_and_operations/DECISIONS.md

---

# DECISIONS.md — Cypher Architecture Decision Records

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `decisions`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


---

## UUID Primary Keys
Date: early 2025
Decision: All primary keys use the `UUIDType` TypeDecorator from `uuid_helpers.py`, backed by PostgreSQL's native `uuid` column type.
Reason: Native UUIDs are efficient on PostgreSQL (stored as 16 bytes internally), produce human-readable values in DB tools, and eliminate the binary-blob conversion complexity of `BINARY(16)`. `uuid_to_bin()` and `bin_to_uuid()` are pass-throughs on PostgreSQL, preserving the same API surface for future portability.
Trade-offs: Developers must still call `bin_to_uuid()` when returning IDs to the frontend and use `UUIDType` for all PK/FK columns — skipping these causes subtle bugs. Note: earlier design documents referenced `BINARY(16)` (from a prior MySQL design); the live PostgreSQL schema uses native `uuid`.

---

## SQLAlchemy (2.0) Over Raw SQL
Date: early 2025
Decision: All database interaction goes through SQLAlchemy 2.0 ORM. Raw SQL is not used in application code.
Reason: Type-safe queries reduce runtime errors, ORM relationships simplify join logic, Alembic integration provides a structured migration workflow, and declarative models serve as documentation of the schema.
Trade-offs: ORM introduces overhead on complex queries; some advanced PostgreSQL features require workarounds or `text()` calls. Developers must understand SQLAlchemy session lifecycle to avoid N+1 query issues.

---

## FastAPI Over Django or Flask
Date: early 2025
Decision: FastAPI chosen as the backend framework.
Reason: Async-first design matches the workload (many I/O-bound operations); native Pydantic v2 integration eliminates a validation layer; automatic OpenAPI/Swagger docs at `/docs` reduce documentation overhead; dependency injection system is clean and testable.
Trade-offs: Smaller ecosystem than Django; no built-in admin panel (we built our own); less "batteries included" — auth, email, and file handling required separate libraries.

---

## JWT HS256 with Short-Lived Access Tokens
Date: early 2025
Decision: Stateless JWT authentication using HS256 algorithm. Access tokens expire in 30 minutes; refresh tokens expire in 7 days.
Reason: Stateless tokens eliminate DB lookups on every request; short access token lifetime limits damage from token theft; refresh tokens provide session continuity without long-lived access risk.
Trade-offs: Cannot revoke individual access tokens before expiry (only refresh tokens can be revoked). Token blacklisting would require adding Redis-based state, which partially negates the stateless benefit.

---

## Multi-Method MFA (TOTP + Email + SMS + Face ID)
Date: early 2025
Decision: Support four MFA methods: TOTP (authenticator apps), email OTP, SMS OTP (Firebase Phone Auth), and Face ID.
Reason: Different user populations have different device access; researchers may be in regions where SMS is more reliable than authenticator apps; offering multiple methods increases adoption rate over requiring a single method.
Trade-offs: More code paths to maintain; Firebase and email provider dependencies for non-TOTP methods; if those services are unavailable, affected MFA methods fail. All non-TOTP methods require external service credentials to be configured.

---

## TF-IDF Duplicate Detection Over External ML API
Date: early 2025
Decision: Duplicate bug detection uses scikit-learn TF-IDF vectorization with cosine similarity, running locally on the Celery worker.
Reason: No per-request API cost; no data sent to third parties (important for security-sensitive vulnerability content); low latency on small-to-medium corpus sizes; sufficient accuracy for the use case (80% similarity threshold).
Trade-offs: Accuracy is lower than embedding-based models (e.g., OpenAI embeddings). TF-IDF degrades as corpus grows past tens of thousands of reports. CVSS scoring is keyword-based, not contextual. Upgrading to a proper ML model will require a migration plan.

---

## Celery + Redis for Async Tasks
Date: early 2025
Decision: All heavy background operations (email delivery, AI analysis, reputation recalculation, withdrawal processing) run as Celery tasks with Redis as broker and result backend.
Reason: Keeps API response times fast by offloading work; provides built-in retry logic for transient failures (email provider or infrastructure downtime); enables task monitoring; scales horizontally by adding more Celery workers.
Trade-offs: Adds operational complexity (Redis + Celery worker process must be running); task failures are silent unless monitored; eventual consistency for reputation scores (lag between review and score update).

---

## 10% Platform Fee with Double-Entry Ledger
Date: early 2025
Decision: Platform charges 10% of every bounty payout as a fee. All financial movements are recorded as double-entry ledger entries; no mutable balance column.
Reason: 10% is a standard marketplace fee. Double-entry ledger provides a tamper-evident, auditable financial record — balance can always be reconstructed from ledger history. Prevents accidental balance corruption from partial writes.
Trade-offs: Balance queries require aggregation (SUM of ledger entries) rather than a simple column read. Complex payout math must be implemented carefully to ensure ledger stays balanced.

---

## Local Filesystem for File Storage
Date: early 2025
Decision: Uploaded files (KYC documents, NDAs, report attachments) are stored on the local server filesystem under `uploads/`.
Reason: Zero infrastructure cost during development; no cloud storage configuration needed to get started; simplifies initial build.
Trade-offs: Does not scale horizontally (files are node-local); no redundancy or backup; production deployment would need to migrate to object storage (S3, GCS, etc.). This decision is explicitly flagged as a short-term choice.

---

## Hybrid VPN Access Model
Date: 2026
Decision: Support both org-managed and cypher-managed VPN flows. Org-managed programs use encrypted credential upload/reveal/download (`/vpn/credentials*`), while cypher-managed programs use generated access data with optional wg-easy peer configuration.
Reason: Different organizations require different operational models, and the platform needs to support both externally managed tunnels and platform-assisted provisioning.
Trade-offs: More operational complexity, more endpoint surface area, and stricter security requirements (encryption key management, MFA-gated reveal/download, reveal rate limiting).




---

<a name="file-61-docs-07-business-and-operations-kpis-md"></a>

## File: docs/07_business_and_operations/KPIS.md

---

# KPIs — Platform Performance Metrics & Targets

## Document Metadata
- **Type:** Business Reference
- **Tags:** `kpis`, `metrics`, `performance`, `targets`, `analytics`
- **Related Links:** [REPUTATION.md](../02_platform_modules/REPUTATION.md), [ADMIN.md](../02_platform_modules/ADMIN.md)
- **Last Updated:** 2026-05-20

---

## 1. Platform Health KPIs

| Metric | Definition | Target | Measurement |
|---|---|---|---|
| **MTTR** | Mean Time to Triage Resolution | < 48 hours | From SUBMITTED → triage decision |
| **MTTP** | Mean Time to Payout | < 7 days | From ACCEPTED → PAID |
| **API Uptime** | Backend availability | 99.5% | Health check monitoring |
| **API Response Time (P95)** | 95th percentile response time | < 500ms | Endpoint latency tracking |

---

## 2. Researcher KPIs

| Metric | Definition | Target | Tracked In |
|---|---|---|---|
| **Acceptance Rate** | % of submitted reports accepted | > 40% | researcher profile |
| **Avg Severity** | Average severity of accepted reports | — | reputation system |
| **Response Time** | Time to respond to NEEDS_INFO requests | < 48 hours | report timeline |
| **Duplicate Rate** | % of submissions flagged as duplicate | < 15% | AI pipeline logs |
| **KYC Completion** | % of registered researchers who complete KYC | > 70% | onboarding funnel |

---

## 3. Organization KPIs

| Metric | Definition | Target | Tracked In |
|---|---|---|---|
| **Program Fill Rate** | % of program slots filled by researchers | > 60% | program analytics |
| **Payout Authorization Time** | Time from ACCEPTED → org authorizes | < 72 hours | finance timeline |
| **Dispute Rate** | % of payouts disputed | < 5% | dispute logs |
| **Researcher Satisfaction** | Average review score from researchers | > 4.0 / 5.0 | reviews system |
| **Escrow Utilization** | % of escrow funds released as bounties | > 50% | ledger analytics |

---

## 4. AI Pipeline KPIs

| Metric | Definition | Target | Tracked In |
|---|---|---|---|
| **AI Accuracy** | % of AI severity matching staff final decision | > 75% | override logs |
| **Duplicate Precision** | % of flagged duplicates confirmed by staff | > 80% | duplicate logs |
| **Pipeline Latency** | Total AI processing time per report | < 25 seconds | task metrics |
| **NIM Availability** | % of time NIM API is responsive | > 95% | health checks |
| **False Positive Rate** | % of non-duplicates flagged as duplicate | < 10% | override logs |

---

## 5. Financial KPIs

| Metric | Definition | Target |
|---|---|---|
| **Total Bounties Paid** | Sum of all bounty payouts (monthly) | Growth trend |
| **Platform Revenue** | Sum of platform fees collected | Growth trend |
| **Average Bounty** | Mean payout per accepted report | > $500 |
| **Withdrawal Fulfillment** | % of withdrawals processed within 48h | > 95% |
| **Escrow Balance** | Total funds held in escrow across programs | Monitoring only |

---

## 6. Admin Dashboard Metrics

The admin command center displays real-time KPIs:

```
┌────────────────────────────────────────────┐
│  📊 Platform Metrics (Last 30 Days)        │
│                                            │
│  Reports Submitted:    142                 │
│  Reports Accepted:      68  (47.9%)        │
│  Avg Triage Time:      18.5 hours          │
│  Total Payouts:        $47,200             │
│  Platform Revenue:     $4,720              │
│  Active Researchers:   89                  │
│  Active Programs:      12                  │
│  AI Accuracy:          78.3%               │
│  API Uptime:           99.7%               │
└────────────────────────────────────────────┘
```




---

<a name="file-62-docs-07-business-and-operations-legal-md"></a>

## File: docs/07_business_and_operations/LEGAL.md

---

# Legal — NDA Contracts, Platform Terms & Policies

## Document Metadata
- **Type:** Business & Legal Reference
- **Tags:** `legal`, `nda`, `terms`, `policies`, `contracts`
- **Related Links:** [COMPLIANCE.md](COMPLIANCE.md), [PROGRAMS.md](../02_platform_modules/PROGRAMS.md)
- **Last Updated:** 2026-05-20

---

## 1. NDA (Non-Disclosure Agreement)

### When Required
- Before a researcher gains access to program details and testing scope
- Signed digitally within the platform (browser-based)

### NDA Key Clauses
| Clause | Description |
|---|---|
| **Confidentiality** | All vulnerability details are confidential until publicly disclosed by org |
| **Scope Restriction** | Testing limited to in-scope assets defined by program |
| **No Public Disclosure** | Researcher may not publish findings without org written consent |
| **Duration** | 2 years from signing date |
| **Breach Penalty** | Account ban + potential legal action |
| **Safe Harbor** | Good-faith security research protected from legal retaliation |

### Signing Flow
```mermaid
sequenceDiagram
    autonumber
    actor R as Researcher
    participant P as Platform
    actor O as Organization

    R ->> P: Apply to Program
    P ->> R: Present NDA Document
    R ->> P: Review + Digital Signature
    P ->> P: Record signature timestamp + IP + user-agent
    P ->> O: Notify NDA signed
    O ->> P: Confirm & fund escrow
    P ->> R: Access granted
```

---

## 2. Platform Terms of Service

### User Obligations
| Rule | Applies To |
|---|---|
| Accurate registration information | All users |
| Complete KYC/KYB verification | Researchers / Organizations |
| Respect program scope boundaries | Researchers |
| Timely payment of accepted bounties | Organizations |
| No automated scanning without permission | Researchers |
| No denial-of-service testing | Researchers |
| No social engineering attacks | Researchers |

### Platform Rights
| Right | Description |
|---|---|
| Account suspension | For rule violations, pending investigation |
| Account termination | For repeated or severe violations |
| Content moderation | Remove inappropriate report content |
| Fee adjustment | Modify platform fee with 30-day notice |
| Service modification | Update platform features and policies |

---

## 3. Privacy Policy Highlights

| Topic | Policy |
|---|---|
| **Data Collection** | Name, email, role, KYC documents, IP addresses, usage analytics |
| **Data Sharing** | Never sold to third parties; shared with orgs only as needed for reports |
| **Cookies** | Essential cookies only (auth token, theme preference) |
| **Analytics** | Anonymous usage metrics for platform improvement |
| **Third-Party Services** | NVIDIA NIM (AI), Resend (email), Firebase (phone auth) |

---

## 4. Dispute Resolution Policy

| Stage | Timeline | Process |
|---|---|---|
| **Filing** | Within 7 days of report decision | Either party files via dispute form |
| **Admin Review** | Within 14 days of filing | Admin reviews evidence, audit logs, communication |
| **Decision** | At review completion | Admin issues binding decision |
| **Appeal** | Within 7 days of decision | One appeal allowed to super admin |
| **Final** | At appeal resolution | Decision is final and binding |

### Dispute Grounds
- Incorrect severity rating affecting bounty amount
- Report wrongly marked as duplicate
- Org refusing to pay accepted report
- Researcher violating scope but claiming valid finding

---

## 5. Safe Harbor Statement

> Cypher supports coordinated vulnerability disclosure. Researchers acting in good faith within program scope are protected from legal retaliation. Organizations participating on Cypher agree to safe harbor provisions for authorized testing activities.

### Safe Harbor Conditions
1. Researcher has signed the program NDA
2. Testing stays within defined program scope
3. No intentional damage to production systems
4. Findings reported exclusively through the platform
5. No data exfiltration beyond minimum PoC requirements




---

<a name="file-63-docs-07-business-and-operations-roadmap-md"></a>

## File: docs/07_business_and_operations/ROADMAP.md

---

# ROADMAP.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `roadmap`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


## Phase 1: Foundation ✅ Complete

- [x] User registration and authentication (all user types: Researcher, Org Member, Staff, Admin)
- [x] Multi-factor authentication — TOTP, Email OTP, SMS OTP via Firebase, and Face ID
- [x] JWT-based session management with refresh tokens
- [x] Email verification and password reset flows
- [x] MFA lockout after 5 failed attempts (15-minute cooldown)
- [x] Role-based route protection in frontend (`ProtectedRoute.jsx`)
- [x] Audit logging on all auth events
- [x] Firebase phone authentication for SMS MFA (`firebase_service.py`)
- [x] Phone number verification enforcement before SMS MFA (`phone_verified` column)
- [x] reCAPTCHA pre-rendering before OTP send
- [x] Resend API for transactional email (`RESEND_API_KEY`)
- [x] Privacy Policy (`/privacy`) and Terms of Service (`/terms`) pages
- [x] Vercel deployment configuration for frontend (`vercel.json`)

---

## Phase 2: Program Management ✅ Complete

- [x] Program creation with status lifecycle (DRAFT → PUBLISHED → CLOSED → ARCHIVED)
- [x] Scope definition (in-scope / out-of-scope assets with instructions)
- [x] Tiered reward configuration per severity level (LOW / MEDIUM / HIGH / CRITICAL)
- [x] Program settings (disclosure policy, duplicate handling, testing limits, public disclosure)
- [x] Public and private program visibility
- [x] Direct researcher invitations to programs
- [x] Organization creation, member management, and invitations
- [x] KYC document upload for organization verification
- [x] Admin document review and approval workflow

---

## Phase 3: Researcher Application Workflow ✅ Complete

- [x] Researcher applications with cover letter
- [x] 3-way handshake: Org selects → Researcher accepts → NDA signed
- [x] NDA document generation and signing flow
- [x] VPN credential generation on NDA completion
- [x] Application status tracking (PENDING / SELECTED / ACCEPTED / ACTIVE / REJECTED / CANCELLED)
- [x] Email and SMS notifications at each handshake step
- [x] Cancel-selecting-researcher workflow

---

## Phase 4: Vulnerability Reporting ✅ Complete

- [x] Multi-bug vulnerability reports (one report, multiple bugs)
- [x] Bug classification: type, severity (NONE/LOW/MEDIUM/HIGH/CRITICAL), CVSS score
- [x] File attachments on reports (screenshots, proof-of-concept files)
- [x] Encrypted account details storage per bug
- [x] Report comments (public and internal)
- [x] Report status lifecycle (DRAFT → SUBMITTED → IN_REVIEW → ACCEPTED/REJECTED/RESOLVED/DISPUTED)
- [x] Org review and decision on accepted reports

---

## Phase 5: Triage & AI Analysis ✅ Complete

- [x] Automated AI analysis via Celery on report submission (TF-IDF duplicate detection, CVSS keyword scoring)
- [x] Triage queue for staff review
- [x] Staff triage decisions (ACCEPTED / REJECTED / DUPLICATE / NEEDS_INFO)
- [x] Similar bug detection and linking
- [x] AI-suggested severity visible to triage staff (overridable)
- [x] Triage team assignment

---

## Phase 6: Financial System ✅ Complete

- [x] Per-user and per-org wallets
- [x] Double-entry ledger for all financial transactions
- [x] Bounty payout calculation (90% researcher / 10% platform fee)
- [x] Invoice generation and management (DRAFT → SENT → PAID)
- [x] Payment recording (credit card, bank transfer, IBAN)
- [x] Researcher withdrawal requests (PENDING → PROCESSING → COMPLETED)
- [x] Multiple withdrawal methods (bank transfer, mobile wallet)
- [x] Encrypted withdrawal account details
- [x] Escrow payment system: org funds a bounty pool before researcher starts testing
  - `POST /payments/hold-escrow` — Mastercard hold with Luhn validation
  - `POST /payments/down-payment` — 20% down payment on accepted reports
  - `POST /payments/final-payment` — releases bounties to researcher wallet on confirmed bugs
  - `GET /payments/pending-escrows` — lists researchers awaiting escrow funding

---

## Phase 7: Reviews, Disputes & Admin ✅ Complete

- [x] Researcher and organization reviews with 1–5 star ratings
- [x] Dispute filing (review disputes and payment disputes)
- [x] Dispute lifecycle (PENDING → UNDER_REVIEW → RESOLVED/CLOSED)
- [x] Admin dispute resolution with verdict (RESOLVED_RESEARCHER / RESOLVED_ORGANIZATION / CLOSED)
- [x] Reputation score recalculation (async Celery task)
- [x] Admin dashboard: user list, document review, dispute management

---

## Phase 8: Researcher KYC Identity Verification ✅ Complete

- [x] Multi-step KYC wizard in frontend (ID front, ID back, live selfie capture)
- [x] Base64 image upload and server-side storage under `uploads/kyc/{user_id}/`
- [x] OCR extraction of ID document fields (name, DOB, ID number, nationality, expiry)
- [x] Face liveness detection and face-match confidence scoring
- [x] Cross-validation of OCR data against stored researcher profile fields
- [x] `kyc_verification_report` table with PROCESSING → PENDING_ADMIN_REVIEW → APPROVED/REJECTED lifecycle
- [x] Admin KYC review panel: validation table, face confidence, admin override with reason
- [x] Celery task pipeline for asynchronous OCR + face matching processing
- [x] KYC status served from latest `kyc_verification_report` record
- [x] Gemini AI (`gemini-2.0-flash`) visual analysis for organization verification documents
  - Async `doc_tasks.process_org_document` Celery task
  - Returns GOOD / MODERATE / BAD score + feedback stored on `verification_document` table
  - Graceful fallback to MODERATE when `GEMINI_API_KEY` is absent

---

## Phase 9: Onboarding & Team Management ✅ Complete

- [x] Researcher onboarding wizard (multi-step: skills, expertise, vulnerability types, technology areas, collaboration preferences)
- [x] Organization onboarding flow (legal company name, billing contact, tax ID, logo upload)
- [x] Organization team management (invite by email or hex code, revoke invitations, remove members)
- [x] `org_invitation` table with hex_code + token dual-invite system
- [x] Registration page with URL-based org invitation pre-filling
- [x] Role-based routing and protected route logic for all four user types

---

## Phase 10: VPN Session Monitoring ✅ Complete

- [x] VPN session connect/disconnect logging endpoints
- [x] Device compliance posture submission
- [x] MFA confirmation for VPN access
- [x] RBAC access matrix view for admin
- [x] Admin VPN session list with filters
- [x] Admin access review report
- [x] Org activity summary per program
- [x] Triage VPN activity sidebar per report
- [x] Anomaly detection thresholds in config (business hours, high-transfer bytes)

> **Note**: VPN supports both org-managed credential uploads and cypher-managed provisioning with optional wg-easy integration.

---

## In Progress

- General enhancement and polish pass across the platform
- Railway cloud deployment (backend live; Redis SSL enabled)

---

## Planned (Not Started)

- **External Payment Gateway**: Integrate a real payment processor (Stripe / PayPal / local gateway) for org invoice payments.
- **In-App Notification Center**: Real-time or near-real-time notification feed inside the dashboard (WebSocket or polling).
- **Rate Limiting Enforcement UI**: Admin view showing rate limit violations and abuse scores with moderation actions.
- **Researcher Leaderboard**: Public leaderboard by reputation score and total earnings.
- **Report PDF Export**: Allow orgs and researchers to export reports as PDFs.

---

*Last updated: 2026-05-09*

---

## Out of Scope

- **Mobile application (iOS/Android)** — web-first; no mobile app planned in the near term. _Why: web platform covers all use cases; mobile adds significant dev overhead without proportional value at this stage._
- **Public CVE database sync** — no integration with NVD, Mitre CVE, or similar. _Why: Cypher's reports are confidential by default; automatic CVE sync conflicts with the disclosure workflow._
- **Multi-tenancy / white-labeling** — the platform runs as a single instance for all users. _Why: single-tenant is significantly simpler; multi-tenancy would require full data isolation redesign._
- **Deep learning ML models for triage** — staying with TF-IDF + keyword matching. _Why: avoids API cost, data privacy concerns with sending vulnerability details externally, and sufficient accuracy at current scale._

---

## Open Questions

- Which payment gateway? (Stripe, PayPal, or a region-appropriate gateway for Egyptian market)
- Should withdrawal processing be automated or require manual admin approval?
- How should VPN environments be isolated per program (shared vs. per-program networks)?




---

<a name="file-64-docs-08-flows-and-states-ai-review-states-md"></a>

## File: docs/08_flows_and_states/AI_REVIEW_STATES.md

---

# AI Review States — Automated Analysis Pipeline States

## Document Metadata
- **Type:** State Machine Reference
- **Tags:** `states`, `ai`, `nlp`, `triage`, `automation`
- **Related Links:** [AI_PIPELINES.md](../03_ai_and_automation/AI_PIPELINES.md), [REPORT_STATES.md](REPORT_STATES.md)
- **Last Updated:** 2026-05-20

---

## AI Review Pipeline State Diagram

```mermaid
stateDiagram-v2
    [*] --> QUEUED : Report submitted — Celery task enqueued

    QUEUED --> NLP_RUNNING : Celery worker picks up task

    NLP_RUNNING --> DUPLICATE_CHECK : Local MLP classifier outputs severity scores
    NLP_RUNNING --> NLP_FAILED : Local model unavailable or error

    NLP_FAILED --> NLP_RUNNING : Retry (max 3 attempts, exponential backoff)
    NLP_FAILED --> MANUAL_REVIEW : All retries exhausted — fallback to human

    DUPLICATE_CHECK --> NIM_ANALYSIS : Similarity < 0.80 — not a duplicate
    DUPLICATE_CHECK --> DUPLICATE_FLAGGED : Similarity >= 0.80 — duplicate candidate

    DUPLICATE_FLAGGED --> NIM_ANALYSIS : Staff overrides duplicate flag
    DUPLICATE_FLAGGED --> RESOLVED_DUPLICATE : Staff confirms duplicate — report closed

    NIM_ANALYSIS --> CVSS_CONSENSUS : NIM returns severity estimation
    NIM_ANALYSIS --> NIM_FAILED : NIM API unavailable or rate-limited

    NIM_FAILED --> CVSS_CONSENSUS : Fallback — use NLP score only (no NIM)

    CVSS_CONSENSUS --> TRIAGE_READY : Consensus severity computed — staff can review
    MANUAL_REVIEW --> TRIAGE_READY : Admin escalates to triage

    TRIAGE_READY --> [*] : Handed off to human triage flow
    RESOLVED_DUPLICATE --> [*]
```

---

## State Definitions

| State | Description |
|---|---|
| `QUEUED` | Task sitting in Redis Celery queue, not yet picked up |
| `NLP_RUNNING` | Local SentenceTransformer + MLP classifier running on CPU |
| `NLP_FAILED` | Local model error — retrying |
| `DUPLICATE_CHECK` | TF-IDF cosine similarity running against accepted report corpus |
| `DUPLICATE_FLAGGED` | Similarity threshold breached — flagged for staff confirmation |
| `RESOLVED_DUPLICATE` | Confirmed duplicate — no further AI processing |
| `NIM_ANALYSIS` | NVIDIA NIM (deepseek-r1) queried for CVSS + severity reasoning |
| `NIM_FAILED` | NIM API rate-limited or key missing — fallback activated |
| `CVSS_CONSENSUS` | Final severity computed by combining NLP + NIM scores |
| `TRIAGE_READY` | AI pipeline complete — report placed in triage queue |
| `MANUAL_REVIEW` | All automated pipelines failed — escalated to admin |

---

## AI Score Confidence Thresholds

| Score Range | Decision |
|---|---|
| Confidence >= 0.90 | Auto-assign NIM severity — staff sees suggestion |
| 0.70 – 0.89 | Suggest severity — staff must confirm |
| < 0.70 | Flag low-confidence — staff must manually set severity |
| Duplicate >= 0.80 | Flag as DUPLICATE candidate — staff confirms |
| Duplicate >= 0.95 | Auto-close as DUPLICATE (if admin toggle enabled) |




---

<a name="file-65-docs-08-flows-and-states-payment-states-md"></a>

## File: docs/08_flows_and_states/PAYMENT_STATES.md

---

# Payment States — Payout & Escrow Lifecycle

## Document Metadata
- **Type:** State Machine Reference
- **Tags:** `states`, `payment`, `escrow`, `ledger`, `payout`
- **Related Links:** [PAYOUTS.md](../02_platform_modules/PAYOUTS.md), [REPORT_STATES.md](REPORT_STATES.md)
- **Last Updated:** 2026-05-20

---

## Payment State Diagram

```mermaid
stateDiagram-v2
    [*] --> ESCROW_PENDING : Org funds escrow wallet before program start

    ESCROW_PENDING --> ESCROW_ACTIVE : Funds confirmed in ledger

    ESCROW_ACTIVE --> PAYOUT_REQUESTED : Report accepted — org notified to release
    PAYOUT_REQUESTED --> PAYOUT_AUTHORIZED : Org authorizes bounty release (OTP confirmed)
    PAYOUT_REQUESTED --> DISPUTED : Org disputes the report validity

    PAYOUT_AUTHORIZED --> PAYOUT_PROCESSING : System executes double-entry ledger debit/credit
    PAYOUT_PROCESSING --> PAID : Funds credited to researcher wallet

    DISPUTED --> PAYOUT_AUTHORIZED : Admin rules in researcher's favor
    DISPUTED --> PAYOUT_CANCELLED : Admin rules in org's favor

    PAID --> WITHDRAWAL_REQUESTED : Researcher requests fiat withdrawal
    WITHDRAWAL_REQUESTED --> WITHDRAWAL_APPROVED : Admin approves withdrawal
    WITHDRAWAL_REQUESTED --> WITHDRAWAL_REJECTED : Admin rejects request
    WITHDRAWAL_APPROVED --> WITHDRAWAL_PROCESSING : Transfer initiated
    WITHDRAWAL_PROCESSING --> WITHDRAWAL_COMPLETE : Transfer confirmed

    PAYOUT_CANCELLED --> [*]
    WITHDRAWAL_COMPLETE --> [*]
```

---

## State Definitions

| State | Description | Actor |
|---|---|---|
| `ESCROW_PENDING` | Org invoice created, payment not yet confirmed | Org |
| `ESCROW_ACTIVE` | Funds confirmed in platform ledger — program live | System |
| `PAYOUT_REQUESTED` | Report accepted, org must authorize bounty release | System |
| `PAYOUT_AUTHORIZED` | Org confirmed release via OTP gate | Org |
| `PAYOUT_PROCESSING` | Double-entry ledger debit/credit being written | System |
| `PAID` | Bounty credited to researcher wallet | System |
| `DISPUTED` | Active dispute — funds held | Researcher / Org |
| `PAYOUT_CANCELLED` | Admin ruled against payout — funds returned to escrow | Admin |
| `WITHDRAWAL_REQUESTED` | Researcher submits withdrawal request | Researcher |
| `WITHDRAWAL_APPROVED` | Admin approved withdrawal | Admin |
| `WITHDRAWAL_REJECTED` | Admin rejected withdrawal (compliance issue) | Admin |
| `WITHDRAWAL_PROCESSING` | Fiat/crypto transfer in progress | System |
| `WITHDRAWAL_COMPLETE` | Transfer successfully delivered | System |

---

## Double-Entry Ledger Rules

Every financial event writes **two** ledger rows — never updates balances directly:

```
DEBIT  | org_wallet    | amount=500.00 | ref=report_uuid
CREDIT | researcher_wallet | amount=450.00 | ref=report_uuid  (after 10% platform fee)
CREDIT | platform_wallet   | amount=50.00  | ref=report_uuid  (platform fee)
```

- Wallet balance is always computed as: `SUM(CREDIT) - SUM(DEBIT)` — never a stored column.
- All ledger rows are **immutable** — no updates, only compensating entries for refunds.




---

<a name="file-66-docs-08-flows-and-states-program-states-md"></a>

## File: docs/08_flows_and_states/PROGRAM_STATES.md

---

# Program States — Bug Bounty Program Lifecycle

## Document Metadata
- **Type:** State Machine Reference
- **Tags:** `states`, `program`, `lifecycle`, `bounty`
- **Related Links:** [PROGRAMS.md](../02_platform_modules/PROGRAMS.md), [ORGANIZATION.md](../02_platform_modules/ORGANIZATION.md)
- **Last Updated:** 2026-05-20

---

## Program State Diagram

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Org creates program

    DRAFT --> REVIEW : Org submits program for admin review
    REVIEW --> PUBLISHED : Admin approves program
    REVIEW --> DRAFT : Admin returns for corrections

    PUBLISHED --> PAUSED : Org temporarily pauses program
    PAUSED --> PUBLISHED : Org resumes program

    PUBLISHED --> CLOSED : Org closes program (manually)
    PUBLISHED --> EXPIRED : Program end date reached

    CLOSED --> PUBLISHED : Org reopens program
    CLOSED --> ARCHIVED : Org archives (permanent)

    EXPIRED --> ARCHIVED : Automatic archival after 30 days
    ARCHIVED --> [*]
```

---

## State Definitions

| State | Description | Researcher Visibility |
|---|---|---|
| `DRAFT` | Program being configured by org — not yet submitted | Hidden |
| `REVIEW` | Submitted to admin for approval check | Hidden |
| `PUBLISHED` | Live — researchers can apply and submit reports | Public (or invite-only) |
| `PAUSED` | Temporarily halted — no new submissions | Hidden from search |
| `CLOSED` | Closed by org — no new applications | Hidden from search |
| `EXPIRED` | End date passed automatically | Hidden |
| `ARCHIVED` | Permanent historical record — read-only | Read-only (if public) |

---

## Program Visibility Types

| Type | Description |
|---|---|
| **Public** | Listed on the Explore page — any verified researcher can apply |
| **Private (Invite-Only)** | Not listed publicly — org manually invites specific researchers |
| **VPN-Required** | Requires active WireGuard session for report submission |

---

## Scope Definitions

Each program defines scopes that restrict what researchers may target:

```
scope: {
  in_scope: ["*.acme.com", "api.acme.com", "10.0.0.0/24"],
  out_of_scope: ["admin.acme.com", "legacy.acme.com"],
  asset_types: ["web_application", "api", "mobile_app"],
  testing_allowed: ["sql_injection", "xss", "broken_auth"],
  testing_forbidden: ["dos", "physical", "social_engineering"]
}
```




---

<a name="file-67-docs-08-flows-and-states-report-states-md"></a>

## File: docs/08_flows_and_states/REPORT_STATES.md

---

# Report States — Vulnerability Report Lifecycle

## Document Metadata
- **Type:** State Machine Reference
- **Tags:** `states`, `report`, `lifecycle`, `flow`
- **Related Links:** [SYSTEM_FLOWS.md](../01_core_system/SYSTEM_FLOWS.md), [TRIAGE.md](../02_platform_modules/TRIAGE.md)
- **Last Updated:** 2026-05-20

---

## State Diagram

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Researcher starts a report

    DRAFT --> SUBMITTED : Researcher clicks Submit
    DRAFT --> DRAFT : Researcher saves draft

    SUBMITTED --> AI_REVIEW : Celery async task triggered
    AI_REVIEW --> IN_TRIAGE : NLP + NIM analysis complete
    AI_REVIEW --> DUPLICATE : TF-IDF similarity > 80%

    IN_TRIAGE --> NEEDS_INFO : Staff requests PoC or extra evidence
    NEEDS_INFO --> IN_TRIAGE : Researcher provides update

    IN_TRIAGE --> ACCEPTED : Triage staff confirms valid vulnerability
    IN_TRIAGE --> REJECTED : Out-of-scope / invalid / unconfirmed

    DUPLICATE --> IN_TRIAGE : Staff manually overrides duplicate flag

    ACCEPTED --> PENDING_PAYMENT : Awaiting org escrow release
    PENDING_PAYMENT --> PAID : Org authorizes payout — ledger debit/credit executed
    PENDING_PAYMENT --> DISPUTED : Researcher or org opens dispute

    DISPUTED --> ACCEPTED : Admin rules in researcher's favor
    DISPUTED --> REJECTED : Admin rules in org's favor

    PAID --> [*]
    REJECTED --> [*]
```

---

## State Definitions

| State | Description | Who Sets It |
|---|---|---|
| `DRAFT` | Report is saved locally, not yet submitted | Researcher |
| `SUBMITTED` | Report submitted, awaiting AI pipeline | Researcher |
| `AI_REVIEW` | Celery task running NLP + NIM analysis | System |
| `IN_TRIAGE` | Awaiting human triage staff review | System / Staff |
| `NEEDS_INFO` | Staff needs more evidence from researcher | Triage Staff |
| `ACCEPTED` | Valid vulnerability confirmed | Triage Staff |
| `REJECTED` | Invalid, out-of-scope, or insufficient evidence | Triage Staff |
| `DUPLICATE` | Matched against existing accepted/open report | System / Staff |
| `PENDING_PAYMENT` | Accepted, awaiting org payment authorization | System |
| `PAID` | Bounty credited to researcher wallet | System / Org |
| `DISPUTED` | Active dispute opened | Researcher / Org |

---

## Transition Rules

### From `SUBMITTED`
- Only moves to `AI_REVIEW` automatically — no human gate here.
- If Celery is down/unavailable, task retries with exponential backoff (max 3).

### From `AI_REVIEW`
- If NIM is disabled (Redis toggle), skips NIM call and assigns AI-less severity.
- Similarity >= `0.80` cosine score → `DUPLICATE` candidate flagged (staff can override).

### From `NEEDS_INFO`
- 7-day deadline for researcher to respond; after which report auto-moves to `REJECTED`.

### From `ACCEPTED`
- Organization receives notification to authorize payout from their escrow wallet.
- No org action for 14 days → admin intervention triggered.




---

<a name="file-68-docs-08-flows-and-states-user-states-md"></a>

## File: docs/08_flows_and_states/USER_STATES.md

---

# User States — Researcher & Organization Account Lifecycle

## Document Metadata
- **Type:** State Machine Reference
- **Tags:** `states`, `user`, `researcher`, `organization`, `account`
- **Related Links:** [RESEARCHER.md](../02_platform_modules/RESEARCHER.md), [ORGANIZATION.md](../02_platform_modules/ORGANIZATION.md)
- **Last Updated:** 2026-05-20

---

## Researcher Account States

```mermaid
stateDiagram-v2
    [*] --> PENDING : Registration complete, email verified

    PENDING --> KYC_SUBMITTED : Researcher uploads ID + face liveness
    KYC_SUBMITTED --> ACTIVE : Admin approves KYC documents
    KYC_SUBMITTED --> KYC_REJECTED : Admin rejects documents

    KYC_REJECTED --> KYC_SUBMITTED : Researcher re-submits corrected docs

    ACTIVE --> SUSPENDED : Admin issues suspension (rule violation)
    ACTIVE --> BANNED : Admin issues permanent ban

    SUSPENDED --> ACTIVE : Admin lifts suspension
    BANNED --> [*] : Account permanently closed
```

### Researcher State Definitions

| State | Description |
|---|---|
| `PENDING` | Email verified, profile created, KYC not yet submitted |
| `KYC_SUBMITTED` | Documents under admin review |
| `KYC_REJECTED` | Admin rejected documents with reason note |
| `ACTIVE` | Fully verified — can apply to programs, submit reports, use VPN |
| `SUSPENDED` | Temporarily blocked — JWT tokens blacklisted in Redis |
| `BANNED` | Permanently removed — all sessions revoked, no re-registration |

---

## Organization Account States

```mermaid
stateDiagram-v2
    [*] --> PENDING : Org registered, owner onboarding incomplete

    PENDING --> KYB_SUBMITTED : Owner submits commercial documents
    KYB_SUBMITTED --> VERIFIED : Admin approves all KYB documents
    KYB_SUBMITTED --> KYB_REJECTED : Admin rejects one or more documents

    KYB_REJECTED --> KYB_SUBMITTED : Owner re-submits corrected documents

    VERIFIED --> ACTIVE : Org funds escrow wallet
    ACTIVE --> SUSPENDED : Admin suspends org (rule violation / payment default)
    ACTIVE --> CLOSED : Org self-closes account

    SUSPENDED --> ACTIVE : Admin lifts suspension
    CLOSED --> [*]
```

### Organization State Definitions

| State | Description |
|---|---|
| `PENDING` | Org created, onboarding wizard not yet completed |
| `KYB_SUBMITTED` | Documents under admin review |
| `KYB_REJECTED` | One or more docs rejected — must resubmit |
| `VERIFIED` | All docs approved — can now fund wallet and launch programs |
| `ACTIVE` | Fully operational — programs live, researcher applications open |
| `SUSPENDED` | Programs paused, VPN sessions revoked |
| `CLOSED` | Account permanently closed, data archived |

---

## Application Handshake States (Researcher ↔ Org)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Researcher applies to program

    PENDING --> SELECTED : Org selects researcher
    PENDING --> REJECTED_BY_ORG : Org rejects application
    PENDING --> WITHDRAWN : Researcher cancels application

    SELECTED --> NDA_PENDING : NDA sent to researcher
    NDA_PENDING --> NDA_SIGNED : Researcher signs NDA
    NDA_PENDING --> WITHDRAWN : Researcher declines NDA

    NDA_SIGNED --> PENDING_ESCROW : Awaiting org escrow confirmation
    PENDING_ESCROW --> ACTIVE : Escrow funded — engagement live

    ACTIVE --> COMPLETED : Engagement window closes
    ACTIVE --> SUSPENDED : Compliance violation detected
```




---

<a name="file-69-docs-08-flows-and-states-vpn-states-md"></a>

## File: docs/08_flows_and_states/VPN_STATES.md

---

# VPN States — WireGuard Session Lifecycle

## Document Metadata
- **Type:** State Machine Reference
- **Tags:** `states`, `vpn`, `wireguard`, `lifecycle`, `security`
- **Related Links:** [VPN.md](../04_security_and_vpn/VPN.md), [REPORT_STATES.md](REPORT_STATES.md)
- **Last Updated:** 2026-05-20

---

## VPN Session State Diagram

```mermaid
stateDiagram-v2
    [*] --> PROVISIONING : Researcher requests VPN config

    PROVISIONING --> PENDING_MFA : WireGuard keypair generated, config ready
    PENDING_MFA --> COMPLIANCE_CHECK : MFA code verified successfully
    PENDING_MFA --> PROVISIONING : MFA failed — session reset

    COMPLIANCE_CHECK --> ACTIVE : Device posture check passed
    COMPLIANCE_CHECK --> BLOCKED : Device fails compliance scan

    ACTIVE --> IDLE : No traffic for 30 minutes
    IDLE --> ACTIVE : Traffic resumes
    IDLE --> EXPIRED : No traffic for 24 hours

    ACTIVE --> TERMINATED : Researcher manually disconnects
    ACTIVE --> REVOKED : Admin force-revokes session
    ACTIVE --> ANOMALY_HOLD : Anomaly detection flags session

    ANOMALY_HOLD --> ACTIVE : Admin clears anomaly flag
    ANOMALY_HOLD --> REVOKED : Admin confirms threat

    EXPIRED --> [*]
    TERMINATED --> [*]
    REVOKED --> [*]
    BLOCKED --> [*]
```

---

## State Definitions

| State | Description |
|---|---|
| `PROVISIONING` | WireGuard keypair being generated server-side |
| `PENDING_MFA` | Config delivered — awaiting researcher MFA verification |
| `COMPLIANCE_CHECK` | Local agent scanning device posture (AV, disk encryption, OS version) |
| `ACTIVE` | Tunnel established — researcher has split-tunnel routing access to org scope |
| `IDLE` | Session open but no data packets in 30 min |
| `EXPIRED` | Session automatically expired after 24h idle |
| `TERMINATED` | Clean disconnect by researcher |
| `REVOKED` | Admin force-terminated — peer entry removed from routing table |
| `ANOMALY_HOLD` | Suspicious traffic pattern detected — session rate-limited |
| `BLOCKED` | Device compliance failed — session denied, no access granted |

---

## The 5-Phase Gate

Each VPN session must pass all 5 phases sequentially:

| Phase | Gate | Check |
|---|---|---|
| **1** | Server Setup | WireGuard keypair generation + config file creation |
| **2** | MFA Confirmation | TOTP / Email / SMS / WhatsApp / Face ID verified |
| **3** | Device Compliance | Anti-virus active, disk encrypted, OS patched |
| **4** | Session Activation | Peer config inserted into routing table — tunnel live |
| **5** | Anomaly Monitoring | Continuous traffic pattern analysis — auto-alert on deviation |

---

## VPN Mode Types

| Mode | Description |
|---|---|
| `ORG_MANAGED` | Organization runs its own WireGuard server — Cypher provisions keys only |
| `CYPHER_MANAGED` | Cypher operates the VPN server — full routing and monitoring control |




---

<a name="file-70-docs-09-observability-and-recovery-alerting-md"></a>

## File: docs/09_observability_and_recovery/ALERTING.md

---

# Alerting — Threshold Levels & Critical Notification Routing

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `alerting`, `thresholds`, `notifications`, `severity`
- **Related Links:** [MONITORING.md](MONITORING.md), [INCIDENT_RESPONSE.md](../04_security_and_vpn/INCIDENT_RESPONSE.md)
- **Last Updated:** 2026-05-20

---

## 1. Alert Severity Levels

| Level | Color | Description | Response Time |
|---|---|---|---|
| **CRITICAL** | 🔴 Red | System down or data at risk | Immediate (< 15 min) |
| **HIGH** | 🟠 Orange | Degraded service, user impact | < 1 hour |
| **MEDIUM** | 🟡 Yellow | Performance issue, no data loss | < 4 hours |
| **LOW** | 🔵 Blue | Informational, trend warning | Next business day |

---

## 2. Alert Rules

| Alert | Condition | Severity | Notify |
|---|---|---|---|
| API down | Health check fails 3x consecutive | CRITICAL | All admins (email + SMS) |
| Database unreachable | Connection pool exhausted | CRITICAL | All admins (email + SMS) |
| Redis down | Connection refused | CRITICAL | All admins (email + SMS) |
| Celery no workers | Worker count = 0 | CRITICAL | All admins (email) |
| API P95 > 2s | 95th percentile > 2000ms for 5 min | HIGH | Admin dashboard |
| Error rate > 5% | 5xx responses > 5% for 10 min | HIGH | Admin email |
| NIM rate limit | Rate limit exhausted | MEDIUM | Admin dashboard |
| Queue depth > 50 | Celery queue backlog | MEDIUM | Admin dashboard |
| Disk usage > 80% | Server disk near capacity | MEDIUM | Admin email |
| Failed logins spike | > 20 failed logins in 5 min (any IP) | HIGH | Admin email |
| KYC backlog | > 10 pending KYC reviews | LOW | Admin dashboard |

---

## 3. Notification Routing

```mermaid
graph TD
    Alert[Alert Triggered] --> Severity{Severity Level}
    Severity -->|CRITICAL| AllChannels[Email + SMS + Dashboard + In-App]
    Severity -->|HIGH| EmailDash[Email + Dashboard + In-App]
    Severity -->|MEDIUM| Dashboard[Dashboard + In-App]
    Severity -->|LOW| DashOnly[Dashboard Only]
```

---

## 4. Escalation Policy

| Time Without Acknowledgment | Action |
|---|---|
| 5 minutes (CRITICAL) | Re-notify all admins |
| 15 minutes (CRITICAL) | Escalate to super admin via SMS |
| 30 minutes (HIGH) | Re-notify + escalate |
| 1 hour (MEDIUM) | Log as unacknowledged |

---

## 5. Alert Suppression

| Rule | Description |
|---|---|
| **Deduplication** | Same alert not repeated within 5-minute window |
| **Maintenance mode** | All alerts suppressed during scheduled maintenance |
| **Flap detection** | Rapid on/off toggling → single "unstable" alert |
| **Dependency** | If DB is down, suppress all dependent alerts (API, Celery) |




---

<a name="file-71-docs-09-observability-and-recovery-backups-md"></a>

## File: docs/09_observability_and_recovery/BACKUPS.md

---

# Backups — Database Backup & Restore Procedures

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `backups`, `database`, `pg_dump`, `restore`, `automation`
- **Related Links:** [FAILOVER_AND_RECOVERY.md](FAILOVER_AND_RECOVERY.md), [COMPLIANCE.md](../07_business_and_operations/COMPLIANCE.md)
- **Last Updated:** 2026-05-20

---

## 1. Backup Strategy

| Type | Frequency | Retention | Method |
|---|---|---|---|
| **Full backup** | Daily at 02:00 UTC | 30 days | `pg_dump` compressed |
| **Incremental** | Every 6 hours | 7 days | WAL archiving |
| **Pre-migration** | Before each Alembic migration | 90 days | `pg_dump` named snapshot |
| **On-demand** | Manual trigger by admin | Until deleted | `pg_dump` named snapshot |

---

## 2. Automated Full Backup Script

```bash
#!/bin/bash
# backup_database.sh — run via cron at 02:00 UTC daily

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/postgres"
DB_NAME="cypher_db"

# Create compressed backup
pg_dump -Fc -Z9 -f "${BACKUP_DIR}/cypher_${TIMESTAMP}.dump" "${DB_NAME}"

# Remove backups older than 30 days
find "${BACKUP_DIR}" -name "cypher_*.dump" -mtime +30 -delete

echo "[$(date)] Backup completed: cypher_${TIMESTAMP}.dump"
```

### Cron Schedule
```cron
0 2 * * * /scripts/backup_database.sh >> /var/log/backup.log 2>&1
```

---

## 3. Restore Procedures

### Full Restore
```bash
# Stop all services
npm run stop

# Restore from backup
pg_restore -c -d cypher_db /backups/postgres/cypher_20260520_020000.dump

# Run any pending migrations
cd cypher-backend && alembic upgrade head

# Restart services
npm run dev
```

### Point-in-Time Recovery (PITR)
```bash
# Restore base backup
pg_restore -c -d cypher_db /backups/postgres/base_backup.dump

# Replay WAL to specific time
recovery_target_time = '2026-05-20 15:00:00 UTC'
```

---

## 4. Backup Verification

| Check | Frequency | Method |
|---|---|---|
| Backup file exists | Daily (automated) | Script checks file creation |
| Backup file size | Daily (automated) | Alert if < 50% of previous size |
| Restore test | Weekly | Restore to test database and verify |
| Data integrity | Monthly | Row count comparison with production |

---

## 5. What's Backed Up

| Data | Included | Notes |
|---|---|---|
| All database tables | ✅ | Full schema + data |
| Uploaded files | ❌ | Separate file backup process |
| Redis data | ❌ | Ephemeral — reconstructed on restart |
| Environment files | ❌ | Managed separately (secrets manager) |
| ML model files | ❌ | Re-downloadable from HuggingFace |

### File Backup (Separate Process)
```bash
# Backup uploaded files
rsync -avz /app/uploads/ /backups/uploads/

# Run daily after database backup
```




---

<a name="file-72-docs-09-observability-and-recovery-failover-and-recovery-md"></a>

## File: docs/09_observability_and_recovery/FAILOVER_AND_RECOVERY.md

---

# Failover & Recovery — Disaster Recovery Procedures

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `failover`, `recovery`, `disaster`, `redis`, `database`, `celery`
- **Related Links:** [BACKUPS.md](BACKUPS.md), [MONITORING.md](MONITORING.md)
- **Last Updated:** 2026-05-20

---

## 1. Component Failure Matrix

| Component | Impact | Recovery Strategy | RTO |
|---|---|---|---|
| **FastAPI** | API unavailable | Auto-restart via process manager | < 1 min |
| **PostgreSQL** | All data operations fail | Restore from backup + replay WAL | < 30 min |
| **Redis** | Cache/queue/sessions lost | Redis restart + warm cache | < 5 min |
| **Celery Worker** | AI pipeline stops | Auto-restart, tasks re-queued | < 2 min |
| **NIM API** | AI analysis degraded | Automatic failover to local NLP | Immediate |
| **WireGuard** | VPN sessions drop | Service restart + peer re-sync | < 5 min |

---

## 2. PostgreSQL Recovery

### Failure: Connection Pool Exhausted
```bash
# Check active connections
SELECT count(*) FROM pg_stat_activity;

# Kill idle connections older than 10 minutes
SELECT pg_terminate_backend(pid) 
FROM pg_stat_activity 
WHERE state = 'idle' AND query_start < NOW() - INTERVAL '10 minutes';

# Restart connection pool (restart FastAPI)
```

### Failure: Data Corruption
1. Stop all services immediately
2. Identify corruption extent via `pg_amcheck`
3. Restore from latest backup (see [BACKUPS.md](BACKUPS.md))
4. Replay WAL logs to point-in-time
5. Verify data integrity
6. Restart services

---

## 3. Redis Recovery

### Failure: Redis Process Crash
```bash
# Restart Redis
redis-server --loadmodule /path/to/module.so

# Verify connectivity
redis-cli ping  # Should return PONG
```

### Impact of Redis Loss
| Data Lost | Recovery |
|---|---|
| Session tokens | All users must re-login |
| Presence data | Rebuilt automatically on reconnect |
| Rate limit counters | Reset to zero (temporary over-quota) |
| Celery task queue | In-progress tasks lost — must re-submit reports |
| AI toggle settings | Fall back to `.env` defaults |

---

## 4. Celery Worker Recovery

### Failure: Worker Crash
```bash
# Check worker status
celery -A app.tasks.celery_app inspect active

# Restart worker
celery -A app.tasks.celery_app worker --loglevel=info --pool=solo

# Check unprocessed tasks
celery -A app.tasks.celery_app inspect reserved
```

### Task Recovery
- Tasks in Redis queue are preserved across worker restarts
- Tasks mid-execution when worker crashes are lost — report stays in `SUBMITTED` state
- Admin can manually re-trigger AI analysis for stuck reports

---

## 5. Full System Recovery Procedure

```mermaid
graph TD
    Start[System Outage Detected] --> Assess[Assess Component Status]
    Assess --> DB{Database OK?}
    DB -->|No| RestoreDB[Restore from Backup]
    DB -->|Yes| Redis{Redis OK?}
    RestoreDB --> Redis
    Redis -->|No| RestartRedis[Restart Redis]
    Redis -->|Yes| API{API OK?}
    RestartRedis --> API
    API -->|No| RestartAPI[Restart FastAPI]
    API -->|Yes| Workers{Workers OK?}
    RestartAPI --> Workers
    Workers -->|No| RestartWorkers[Restart Celery]
    Workers -->|Yes| Verify[Run Health Checks]
    RestartWorkers --> Verify
    Verify --> Done[System Operational]
```




---

<a name="file-73-docs-09-observability-and-recovery-health-checks-md"></a>

## File: docs/09_observability_and_recovery/HEALTH_CHECKS.md

---

# Health Checks — Service Health Verification

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `health`, `checks`, `endpoints`, `monitoring`
- **Related Links:** [MONITORING.md](MONITORING.md), [FAILOVER_AND_RECOVERY.md](FAILOVER_AND_RECOVERY.md)
- **Last Updated:** 2026-05-20

---

## 1. Health Check Endpoint

```
GET /health
```

### Response (Healthy)
```json
{
  "status": "healthy",
  "version": "2.0.0",
  "timestamp": "2026-05-20T18:50:00Z",
  "checks": {
    "database": { "status": "up", "latency_ms": 5 },
    "redis": { "status": "up", "latency_ms": 2 },
    "celery": { "status": "up", "workers": 2 },
    "nim": { "status": "up", "calls_remaining": 12 }
  }
}
```

### Response (Degraded)
```json
{
  "status": "degraded",
  "version": "2.0.0",
  "timestamp": "2026-05-20T18:50:00Z",
  "checks": {
    "database": { "status": "up", "latency_ms": 5 },
    "redis": { "status": "up", "latency_ms": 2 },
    "celery": { "status": "up", "workers": 1 },
    "nim": { "status": "down", "error": "Rate limit exceeded" }
  }
}
```

---

## 2. Component Checks

| Component | Check Method | Healthy Condition |
|---|---|---|
| **PostgreSQL** | `SELECT 1` query | Response < 100ms |
| **Redis** | `PING` command | Response = `PONG` |
| **Celery** | `inspect.ping()` | At least 1 worker responds |
| **NIM API** | Check rate limit counter in Redis | Calls remaining > 0 |
| **File Storage** | Write/read test file | Success within 500ms |

---

## 3. Health Status Levels

| Status | HTTP Code | Condition |
|---|---|---|
| `healthy` | 200 | All components operational |
| `degraded` | 200 | Core services up, optional services down (NIM) |
| `unhealthy` | 503 | Core service down (DB, Redis, or API) |

---

## 4. Startup Checks

Before the FastAPI application accepts traffic, it verifies:

1. ✅ Database connection established
2. ✅ Alembic migrations are at HEAD
3. ✅ Redis connection established
4. ✅ Upload directory exists and is writable
5. ✅ JWT secret key is configured
6. ⚠️ NIM API key (optional — degrades gracefully)
7. ⚠️ Firebase service account JSON (optional — SMS MFA unavailable if missing)

---

## 5. Monitoring Integration

| Tool | Endpoint | Interval |
|---|---|---|
| Uptime monitor | `GET /health` | 60 seconds |
| Load balancer | `GET /health` | 30 seconds |
| Admin dashboard | `GET /health` (displayed) | 30 seconds |
| Alert system | `GET /health` (parsed) | 60 seconds |




---

<a name="file-74-docs-09-observability-and-recovery-monitoring-md"></a>

## File: docs/09_observability_and_recovery/MONITORING.md

---

# Monitoring — System Metrics & Endpoint Health

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `monitoring`, `metrics`, `health`, `endpoints`, `workers`
- **Related Links:** [OBSERVABILITY.md](OBSERVABILITY.md), [HEALTH_CHECKS.md](HEALTH_CHECKS.md)
- **Last Updated:** 2026-05-20

---

## 1. Monitored Components

| Component | Metrics | Check Interval |
|---|---|---|
| FastAPI Backend | Response time, error rate, request count | Continuous |
| PostgreSQL | Connection pool, query latency, active connections | 30 seconds |
| Redis | Memory usage, connected clients, key count | 30 seconds |
| Celery Workers | Queue depth, task success/failure rate, worker count | 30 seconds |
| NIM API | Response time, rate limit remaining, error count | Per request |
| VPN Server | Active peers, bandwidth usage, handshake success | 60 seconds |

---

## 2. API Endpoint Metrics

| Metric | Description | Alert Threshold |
|---|---|---|
| `http_request_duration_p50` | Median response time | Informational |
| `http_request_duration_p95` | 95th percentile response time | > 500ms |
| `http_request_duration_p99` | 99th percentile response time | > 2000ms |
| `http_requests_total` | Total request count by endpoint | Informational |
| `http_errors_total` | Total 4xx/5xx responses | > 5% error rate |
| `http_active_connections` | Current open connections | > 500 |

---

## 3. Worker Metrics

| Metric | Description | Alert Threshold |
|---|---|---|
| `celery_queue_depth` | Tasks waiting in Redis queue | > 50 tasks |
| `celery_active_tasks` | Tasks currently executing | Informational |
| `celery_task_success_rate` | % of tasks completing successfully | < 95% |
| `celery_task_avg_duration` | Average task processing time | > 30 seconds |
| `celery_worker_count` | Active worker processes | < 1 (critical) |

---

## 4. Database Metrics

| Metric | Description | Alert Threshold |
|---|---|---|
| `pg_active_connections` | Current open database connections | > 80% of max |
| `pg_query_duration_p95` | 95th percentile query time | > 100ms |
| `pg_deadlocks` | Deadlock count (rolling 1h) | > 0 |
| `pg_table_bloat` | Dead tuple ratio | > 20% |
| `pg_replication_lag` | Replica lag (if replicated) | > 5 seconds |

---

## 5. Redis Metrics

| Metric | Description | Alert Threshold |
|---|---|---|
| `redis_memory_used` | Current memory consumption | > 80% of max |
| `redis_connected_clients` | Active client connections | > 100 |
| `redis_keyspace_hits_ratio` | Cache hit rate | < 90% |
| `redis_evicted_keys` | Keys evicted due to memory pressure | > 0 |

---

## 6. Dashboard Layout

```
┌─────────────────────────────────────────────────┐
│  🖥️  System Health Dashboard                    │
├─────────────────────────────────────────────────┤
│  API: ✅ 99.8% uptime   │  P95: 180ms          │
│  DB:  ✅ 23 connections  │  Deadlocks: 0        │
│  Redis: ✅ 45MB / 256MB  │  Hit rate: 97.2%     │
│  Celery: ✅ 2 workers    │  Queue: 3 tasks      │
│  NIM: ⚠️ 18/20 calls    │  Avg: 8.2s           │
│  VPN: ✅ 7 active peers  │  Bandwidth: 12MB/s   │
└─────────────────────────────────────────────────┘
```




---

<a name="file-75-docs-09-observability-and-recovery-observability-md"></a>

## File: docs/09_observability_and_recovery/OBSERVABILITY.md

---

# Observability — Structured Logging & Distributed Tracing

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `observability`, `logging`, `tracing`, `redis`, `structured`
- **Related Links:** [MONITORING.md](MONITORING.md), [AUDIT_LOGGING.md](../04_security_and_vpn/AUDIT_LOGGING.md)
- **Last Updated:** 2026-05-20

---

## 1. Logging Architecture

```mermaid
graph TD
    App[FastAPI App] --> Logger[Python logging module]
    Celery[Celery Workers] --> Logger
    Logger --> Console[Console Output structured JSON]
    Logger --> File[Log Files rotating]
    Logger --> Redis[Redis log channel optional]
```

---

## 2. Structured Log Format

All logs use JSON format for machine parsing:

```json
{
  "timestamp": "2026-05-20T18:50:00Z",
  "level": "INFO",
  "logger": "app.routers.reports",
  "message": "Report submitted successfully",
  "request_id": "req-uuid-1234",
  "user_id": "user-uuid-5678",
  "method": "POST",
  "path": "/reports",
  "status_code": 201,
  "duration_ms": 145,
  "ip": "192.168.1.100"
}
```

---

## 3. Log Levels

| Level | Usage | Example |
|---|---|---|
| `DEBUG` | Development only — detailed internal state | Variable values, SQL queries |
| `INFO` | Normal operations | Request completed, task started |
| `WARNING` | Unusual but recoverable | Rate limit approached, retry triggered |
| `ERROR` | Operation failed | NIM API error, database connection lost |
| `CRITICAL` | System-wide failure | Worker crash, complete service outage |

---

## 4. Request Tracing

Every HTTP request is assigned a unique `request_id` via middleware:

```python
@app.middleware("http")
async def add_request_id(request: Request, call_next):
    request_id = str(uuid.uuid4())
    request.state.request_id = request_id
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response
```

This `request_id` propagates through:
- REST handler logs
- Service layer logs
- Celery task logs (passed as task argument)
- Database query logs

---

## 5. Redis Trace Keys

| Key Pattern | Value | TTL | Purpose |
|---|---|---|---|
| `trace:{request_id}` | JSON log array | 1 hour | Request lifecycle trace |
| `trace:celery:{task_id}` | JSON log array | 1 hour | Task execution trace |
| `metrics:api:response_times` | Sorted set | 24 hours | Response time percentiles |

---

## 6. Log Rotation

| Target | Rotation | Retention |
|---|---|---|
| Console | None (stdout) | Container runtime |
| Application log file | Daily rotation, 100MB max | 30 days |
| Error log file | Daily rotation, 50MB max | 90 days |
| Celery worker log | Daily rotation, 100MB max | 14 days |




---

<a name="file-76-docs-09-observability-and-recovery-performance-md"></a>

## File: docs/09_observability_and_recovery/PERFORMANCE.md

---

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




---

<a name="file-77-docs-10-troubleshooting-ai-troubleshooting-md"></a>

## File: docs/10_troubleshooting/AI_TROUBLESHOOTING.md

---

# Cypher AI Troubleshooting Guide: Preventing & Fixing White Screens

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `ai-troubleshooting`, `cypher`, `frontend`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [Frontend README](../cypher-frontend/README.md), [Root README](../README.md), [API](../API.md)
- **Last Updated:** 2026-05-09


This document is for AI coding assistants (and developers) working on the Cypher platform. It outlines standardized patterns to avoid "White Screen of Death" (WSoD) errors and how to recover when they occur.

---

## 1. Global Safety Net (The Error Boundary)

The application is wrapped in a global `ErrorBoundary` in `App.jsx`. If a component crashes, the user sees a professional error UI instead of a blank screen.

> [!IMPORTANT]
> Always ensure new top-level layouts or major features are wrapped in an `ErrorBoundary`. If the screen is still white, the error is likely happening **outside** the boundary (e.g., in a global provider or the boundary itself).

---

## 2. Common Causes & Solutions

### A. Missing Framer Motion Imports
**Symptoms**: Screen goes white immediately on navigation to a page using animations.
**Cause**: Using `<motion.div>` without importing `motion` from `framer-motion`.
**Fix**: Ensure `import { motion } from 'framer-motion';` is present in Every file using animations.

### B. Lucide Icon Mismatches
**Symptoms**: Runtime error "Icon is not a component".
**Cause**: Typo in an icon name (e.g., `UsersRound` vs `UserRound`) or importing a non-existent icon.
**Fix**: Verify icon names on [lucide.dev](https://lucide.dev).

### C. Recharts / ResponsiveContainer Crashes
**Symptoms**: Page crashes when rendering a chart.
**Cause**: `ResponsiveContainer` requires a parent with a defined height (e.g., `h-48`). If the parent has `h-full` but *its* parent has no height, it can crash or fail.
**Fix**: Always wrap charts in a container with a fixed height or a reliable flex-grow parent.

### D. Data access on `undefined` (The Optional Chaining Rule)
**Symptoms**: "Cannot read property 'x' of undefined".
**Cause**: Accessing properties on API data before it has loaded or when the API returns null.
**Fix**: ALWAYS use optional chaining for API data: `stats?.total_counts` or provide defaults: `(data || [])`.

### E. Missing / Moved Exports
**Symptoms**: White screen accompanied by terminal failure `Error: "X" is not exported by "Y"`.
**Cause**: A component (like `StaggerChildren`) was moved to a new file, but the imports in other files were not updated.
**Fix**: Use `npm run build` to catch these errors. Update all file imports to point to the correct path.

---

## 3. The "White Screen" Checklist for Future AIs

If the user reports a white screen after your last edit, check these in order:

1.  **Run Build**: Run `npm run build` in the frontend. This will instantly highlight any missing exports or strict syntax errors that Vite's HMR might obscure.
2.  **Check Layouts**: Did you add a new icon or component to `DashboardLayout.jsx`?
3.  **Check Modernization**: Did you recently "modernize" a component but forgot to import `motion` or `AnimatePresence`?
4.  **Check Exports**: Are you using a named export as a default or vice-versa? (e.g., `import PremiumCard` vs `import { PremiumCard }`).
5.  **Check Logic**: Are you calling `.map()` on something that might be `null`? Use `(data || []).map()`.

---

## 4. Standard Error Recovery Pattern

When a feature is expected to be unstable or relies on external data, wrap it locally:

```jsx
<ErrorBoundary fallback={<LocalErrorState />}>
    <MyComplexFeature />
</ErrorBoundary>
```




---

<a name="file-78-docs-10-troubleshooting-black-screen-fix-md"></a>

## File: docs/10_troubleshooting/BLACK_SCREEN_FIX.md

---

# Black Screen Fix — Cypher Frontend

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `black-screen-fix`, `cypher`, `frontend`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [Frontend README](../cypher-frontend/README.md), [Root README](../README.md), [API](../API.md)
- **Last Updated:** 2026-05-09


## Root Cause

React has no native fallback when a component throws during render. Without an **Error Boundary**, any JS crash in any component causes React to unmount the entire tree, leaving a completely black/blank screen with zero visible content.

## Fixes Applied

### 1. Global Error Boundary (`src/components/ErrorBoundary.jsx`)
A class component that catches any render-time error in the entire React tree and shows a readable "Something went wrong" screen instead of a blank black page.

### 2. Wrapped app root (`src/main.jsx`)
```jsx
<ErrorBoundary>
  <QueryClientProvider>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>
</ErrorBoundary>
```
This is the last-resort catch-all.

### 3. Per-layout Error Boundary (`src/layouts/DashboardLayout.jsx`)
Wraps `{children}` inside `MainLayout` so if one dashboard page crashes, the sidebar + header stay intact and only the page area shows the error — other pages remain navigable.

### 4. ProtectedRoute loading state (`src/components/ProtectedRoute.jsx`)
Added `style={{ background: 'var(--bg)' }}` to the spinner div. Previously the spinner rendered with no background, making the loading state invisible against the dark body color.

### 5. TriageReportDetail crash guard (`src/pages/triage/TriageReportDetail.jsx`)
Added a guard for `report.bugs?.length === 0` before accessing `report.bugs[activeBug].bug_id`, which previously threw a `TypeError: Cannot read property 'bug_id' of undefined` causing a full-page crash.

## How to Diagnose Future Black Screens

1. Open browser DevTools → Console tab
2. Look for red `Uncaught Error` or `Uncaught TypeError` messages
3. The error message + stack trace will point to the crashing component
4. With ErrorBoundary in place, the screen now shows the error message text instead of being blank

## Auth Pages (Dark Background is Intentional)

Auth pages (Login, Register, MFA) use `background: #050506` intentionally — this is the dark Matrix Rain design. They are NOT black screens; the canvas animation renders on top. If the animation fails (e.g. canvas API not available), the content form is still fully rendered and visible over the dark background.

## What NOT to do

- Do NOT change `--bg: #08090a` in `index.css` — this is the intentional dark theme
- Do NOT remove `bg-black/60` from modal overlays — these are backdrop dimming effects, not bugs
- The black screen bug is about **React crashes**, not dark color choices




---

<a name="file-79-docs-10-troubleshooting-context-md"></a>

## File: docs/10_troubleshooting/CONTEXT.md

---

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




---

<a name="file-80-docs-10-troubleshooting-troubleshooting-md"></a>

## File: docs/10_troubleshooting/TROUBLESHOOTING.md

---

# TROUBLESHOOTING.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Engineering Guide
- **Tags:** `documentation`, `troubleshooting`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> Common issues and their fixes. Each section corresponds to a problem that has actually been encountered during development.

---

## 1. Admin User Can't Log In

**Symptoms:** `POST /auth/login` returns 401 or 500 for the admin account.

**Step 1 — Check if the admin user exists:**
```bash
cd cypher-backend && venv/Scripts/activate
python find_admin.py
# Prints all ADMIN-type user emails in the database
```

**Step 2 — Inspect the admin record:**
```bash
python debug_admin.py
# Prints user_id type, is_active, user_type, password_hash prefix
# If is_active=False or password_hash is wrong format, proceed to step 3
```

**Step 3 — Reset the admin password hash:**
```bash
python fix_admin_hash.py
# Re-hashes the password for admin@cypher.platform using bcrypt
# Prints "Verify OK: True" on success
```

If your admin email is different (e.g. `testadmin@gmail.com`), edit the email and password in `reset_admin_password.py` and run:
```bash
python reset_admin_password.py
```

**Step 4 — Test the login endpoint directly:**
```bash
python debug_login.py
# Posts to /auth/login and prints full status, response body, and headers
```

**Root cause:** Admin accounts created via seed scripts or direct DB insert sometimes end up with plaintext passwords or incorrect `is_active=False` state.

---

## 2. Alembic Migration Errors

### 2a. "Multiple heads" error

**Symptom:**
```
ERROR [alembic.util.exc] Multiple head revisions are present
```

**Fix:** A merge migration already exists at `db8a5fc7aefa_merge_heads.py`. Run:
```bash
alembic upgrade head
```
If that fails, specify the merge head explicitly:
```bash
alembic upgrade db8a5fc7aefa
```

---

### 2b. ENUM type already exists

**Symptom:**
```
sqlalchemy.exc.ProgrammingError: type "kycstatus" already exists
```

**Fix:** Drop the conflicting enum types and re-run migrations:
```bash
cd cypher-backend && venv/Scripts/activate
python fix_alembic_version.py
# Drops kycstatus and capturemethod ENUMs, then re-runs
alembic upgrade head
```

---

### 2c. Alembic version mismatch

**Symptom:** Alembic reports the DB is ahead of or behind what it expects, or `alembic current` shows an unexpected revision.

**Fix:** Force the `alembic_version` table to a known-good revision:
```bash
python sync_alembic.py
# Forces version to b8b205da78a7 (escrow changes migration)
# Then re-apply from there:
alembic upgrade head
```

> Only use this if you understand which migrations have actually been applied to your database.

---

### 2d. Missing ENUM value (`PENDING_ESCROW`)

**Symptom:**
```
sqlalchemy.exc.DataError: invalid input value for enum programresearcherstatus: "PENDING_ESCROW"
```

**Fix:** The `PENDING_ESCROW` value was added in a migration. If your DB predates it, patch the enum directly:
```bash
python patch_db.py
# Runs: ALTER TYPE programresearcherstatus ADD VALUE IF NOT EXISTS 'PENDING_ESCROW'
```

---

## 3. Database Connection Failures

**Symptom:** FastAPI or Celery fails to start with a `psycopg2.OperationalError` or `connection refused`.

**Check 1 — Is PostgreSQL running?**
```bash
python wait_for_db.py
# Retries the connection every 2 seconds, up to 30 times
# Prints "Database is up!" on success or exits with code 1 on timeout
```

**Check 2 — Is `DATABASE_URL` correct?**

Verify `cypher-backend/.env`:
```env
DATABASE_URL=postgresql+psycopg2://user:password@host:5432/dbname
```
Common mistakes: wrong password, wrong port, `localhost` vs `127.0.0.1`, database name typo.

**Check 3 — XAMPP / local PostgreSQL:**

If using XAMPP, ensure the PostgreSQL module is started in the XAMPP control panel. Default port is 5432.

---

## 4. Redis / Celery Not Starting

**Symptom:** `npm run dev` starts but Celery worker exits immediately, or tasks never run (emails not sent, KYC not processed).

**Check 1 — Is Redis running?**
```bash
redis-cli ping
# Should return: PONG
```

**Check 2 — `REDIS_URL` in `.env`:**
```env
REDIS_URL=redis://127.0.0.1:6379/0
```

**Check 3 — Start Celery manually to see full error output:**
```bash
cd cypher-backend && venv/Scripts/activate
celery -A app.tasks.celery_app worker --loglevel=info --pool=solo
```

**Note:** `--pool=solo` is required on Windows. The `npm run dev` script already includes this flag.

---

## 5. KYC Pipeline Not Processing

**Symptom:** KYC submission returns 202 but status stays `PROCESSING` indefinitely.

**Cause:** The Celery worker is not running, so the `process_kyc_report` task never executes.

**Fix:** Ensure the Celery worker is running (see section 4 above).

**Check KYC submission manually:**
```bash
python test_kyc_submit.py
# Tests POST /kyc/verify with dummy base64 images
# Requires: a researcher user in the DB + API running on :8000
```

**Reset all users to unverified** (for testing the KYC flow from scratch):
```bash
python reset_verification.py
# Sets is_verified=False for ALL users — use with caution
```

**Restore all users to verified** (undo the above):
```bash
python restore.py
# Sets is_verified=True for ALL users
```

---

## 6. User Can't Log In (Not Admin)

**Symptom:** A non-admin user's login returns 401 even with correct credentials.

**Common causes:**
1. `is_active = False` — email not verified after registration
2. `is_verified = False` — email verification not completed

**Fix — Manually activate a user by email:**
```bash
python verify_user.py
# Edit the target email in the script, then run it
# Sets is_active=True and is_verified=True for that user
```

**Check the database state:**
```bash
python check_db.py
# Prints Program_Researcher, Application, and Invoice records for inspection
```

---

## 7. `python-magic` Import Error on Windows

**Symptom:**
```
ImportError: failed to find libmagic. Check your installation
```

**Fix:** `python-magic-bin` (Windows) and `python-magic` (Linux/Mac) are both in `requirements.txt` with platform guards. If the error still appears:
```bash
pip install python-magic-bin
```

---

## 8. Port Already In Use

**Symptom:** FastAPI fails to start: `[Errno 98] Address already in use` on port 8000.

**Fix:**
```bash
npm run stop
# or manually:
taskkill /F /IM python.exe /T
```

Then restart with `npm run dev`.

---

## 9. Frontend API Calls Failing (CORS)

**Symptom:** Browser console shows `CORS error` or `Network Error` on API calls.

**Check 1 — Is the backend running?** Visit http://localhost:8000/health.

**Check 2 — `VITE_API_URL` in `cypher-frontend/.env.local`:**
```env
VITE_API_URL=http://localhost:8000
```
This file is optional — if absent, the frontend defaults to `http://localhost:8000`. Create it if you're running the backend on a different port.

**Check 3 — `FRONTEND_URL` in `cypher-backend/.env`:**
```env
FRONTEND_URL=http://localhost:5173
```
Must match the actual Vite dev server origin.

---

## 10. Inspect Database State

Several scripts help inspect current DB state without writing a query manually:

| Script | What it shows |
|---|---|
| `check_db.py` | All `Program_Researcher`, `Application`, and `Invoice` records |
| `find_admin.py` | Email addresses of all ADMIN-type users |
| `debug_admin.py` | Full admin user record details (type, active, hash prefix) |
| `verify_user.py` | Lists all users if target email not found |


---

## 11. Celery Worker fails with `No module named 'ML_Cypher'`

**Symptom:**
Celery worker logs show:
```
[CELERY] [2026-05-23 20:58:38,785: ERROR/MainProcess] [AI] Local BERT classifier failed: No module named 'ML_Cypher'
```

**Cause:**
Python CLI executable run scripts on Windows (like `celery` inside `venv\Scripts`) do not automatically include the current working directory (`cypher-backend`) in `sys.path` like normal `python` runs do.

**Fix:**
Ensure the backend root directory is explicitly appended to `sys.path` at the entry points of Celery and task scripts. This is already implemented in `app/tasks/celery_app.py`, `app/services/ai_service.py`, and `app/tasks/finance_tasks.py`. If you introduce a new entry point that triggers tasks, add the following path bootstrap code at the very top:
```python
import os
import sys
backend_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if backend_root not in sys.path:
    sys.path.insert(0, backend_root)
```

---

## Related

- [DEPLOYMENT.md](DEPLOYMENT.md) — full setup guide and env variable reference
- [TESTING.md](TESTING.md) — manual test scripts
- [DATABASE.md](DATABASE.md) — table schemas and state machines

---

*Last updated: 2026-05-23 — updated by AI assistant.*




---

<a name="file-81-docs-10-troubleshooting-vpn-troubleshooting-md"></a>

## File: docs/10_troubleshooting/VPN_TROUBLESHOOTING.md

---

# Cypher VPN Setup Log

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `vpn`, `wireguard`, `wg-easy`, `cypher`
- **Relationships:** Complements [docs/VPN.md](docs/VPN.md), [README](README.md), and backend VPN service code.
- **Last Updated:** 2026-05-24

## Current Working Setup

This document describes only the current working production-style setup for the Cypher-managed VPN.

## Infrastructure Summary

### GCP VM
| Property | Value |
|----------|-------|
| Instance name | `cypher-vpn` |
| Project | `cypher-vpn-494214` |
| Zone | `us-central1-a` |
| External IP | `35.202.69.61` |
| Internal IP | `10.128.0.2` |
| Network interface | `ens4` |
| VPN software | `wg-easy` (`ghcr.io/wg-easy/wg-easy`) |

### Required GCE State
| Setting | Required value |
|---------|----------------|
| `canIpForward` | `true` |
| Instance status | `RUNNING` |

Verification:

```bash
gcloud compute instances describe cypher-vpn \
  --zone=us-central1-a \
  --format="get(canIpForward,status)"
```

Expected output:

```text
True    RUNNING
```

### Required Guest OS State

```bash
sudo sysctl -w net.ipv4.ip_forward=1
sudo sh -c 'printf "net.ipv4.ip_forward=1\n" > /etc/sysctl.d/99-ipforward.conf'
sudo sysctl --system
```

### `/etc/hosts` Fix

```bash
sudo sh -c 'printf "127.0.0.1 localhost\n127.0.1.1 cypher-vpn\n" > /etc/hosts'
```

## Active WireGuard / wg-easy Configuration

### Backend-facing values
| Key | Value |
|-----|-------|
| `VPN_SERVER_ENDPOINT` | `35.202.69.61:51820` |
| `VPN_SERVER_PUBLIC_KEY` | `mU4GBUEcLiKwS2qTIhzcbd8GwHxXAkqBYdMLzTjXXgE=` |
| `WG_EASY_URL` | `http://35.202.69.61:51821` |
| `WG_EASY_PASSWORD` | Stored in `cypher-backend/.env` |

### Open ports
| Purpose | Protocol | Port |
|---------|----------|------|
| WireGuard tunnel | UDP | `51820` |
| wg-easy UI / API | TCP | `51821` |

### GCP firewall requirements
| Rule | Protocol | Port |
|------|----------|------|
| WireGuard ingress | UDP | `51820` |
| wg-easy UI ingress | TCP | `51821` |

Example command used:

```bash
gcloud compute instances add-tags cypher-vpn --zone=us-central1-a --tags=wireguard && (gcloud compute firewall-rules create allow-wireguard --network=default --allow=udp:51820 --direction=INGRESS --source-ranges=0.0.0.0/0 --target-tags=wireguard || gcloud compute firewall-rules update allow-wireguard --allow=udp:51820 --source-ranges=0.0.0.0/0 --target-tags=wireguard)
```

## wg-easy Container Notes

### Important auth behavior

- The running `wg-easy` image must be started with `PASSWORD_HASH`.
- Starting the container with `PASSWORD` causes it to crash-loop.
- The Cypher backend still logs into the wg-easy HTTP API using the plaintext password from `WG_EASY_PASSWORD` via `POST /api/session`.

### Working container shape

The container must expose these host mappings:

```text
51820/udp -> 51820/udp
51821/tcp -> 51821/tcp
```

### Example recovery command

This pattern was used to recover the container with a bcrypt password hash:

```bash
sudo bash -lc 'docker rm -f wg-easy >/dev/null 2>&1 || true; HASH="$(docker run --rm --entrypoint node ghcr.io/wg-easy/wg-easy -e '\''console.log(require("bcryptjs").hashSync("YOUR_ADMIN_PASSWORD", 10))'\'')"; mkdir -p /home/cypherplatform/.wg-easy; docker run -d --name wg-easy --restart unless-stopped --cap-add NET_ADMIN --cap-add SYS_MODULE --sysctl net.ipv4.ip_forward=1 --sysctl net.ipv4.conf.all.src_valid_mark=1 -e LANG=en -e WG_HOST=35.202.69.61 -e PASSWORD_HASH="$HASH" -v /home/cypherplatform/.wg-easy:/etc/wireguard -p 51820:51820/udp -p 51821:51821/tcp ghcr.io/wg-easy/wg-easy'
```

## Backend Integration Expectations

The backend currently expects:

1. `WG_EASY_URL` to be reachable.
2. `WG_EASY_PASSWORD` to authenticate successfully against `POST /api/session`.
3. Peer management on:
   - `GET /api/wireguard/client`
   - `POST /api/wireguard/client`
   - `DELETE /api/wireguard/client/{id}`
   - `GET /api/wireguard/client/{id}/configuration`

## Verification Commands

### VM / container checks

```bash
sudo docker ps --filter name=wg-easy
sudo ss -ulnp | grep 51820
sudo ss -ltnp | grep 51821
sudo docker logs --tail=100 wg-easy
sudo docker exec wg-easy wg show
```

### API checks

```bash
python cypher-backend/test_vpn.py
python cypher-backend/test_conf_download.py
```

## UI Access

Open:

```text
http://35.202.69.61:51821
```

The login password must match the password used to generate the current container `PASSWORD_HASH` and the value configured in `cypher-backend/.env` as `WG_EASY_PASSWORD`.

## Known Good Outcome

When correctly configured:

1. The VM reports `canIpForward=True`.
2. The guest reports `net.ipv4.ip_forward = 1`.
3. `wg-easy` is healthy and listening on `51820/udp` and `51821/tcp`.
4. The backend can authenticate to wg-easy and fetch peer configs.
5. Generated Cypher-managed VPN access payloads return host `35.202.69.61` and port `51820`.




---

<a name="file-82-scripts-env-lib-site-packages-idna-3-15-dist-info-licenses-license-md"></a>

## File: scripts/env/Lib/site-packages/idna-3.15.dist-info/licenses/LICENSE.md

---

BSD 3-Clause License

Copyright (c) 2013-2026, Kim Davies and contributors.
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

1. Redistributions of source code must retain the above copyright
   notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright
   notice, this list of conditions and the following disclaimer in the
   documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED
TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.




---

<a name="file-83-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-core-src-npysort-x86-simd-sort-license-md"></a>

## File: scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/_core/src/npysort/x86-simd-sort/LICENSE.md

---

BSD 3-Clause License

Copyright (c) 2022, Intel. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.




---

<a name="file-84-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-fft-pocketfft-license-md"></a>

## File: scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/fft/pocketfft/LICENSE.md

---

Copyright (C) 2010-2018 Max-Planck-Society
All rights reserved.

Redistribution and use in source and binary forms, with or without modification,
are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.
* Redistributions in binary form must reproduce the above copyright notice, this
  list of conditions and the following disclaimer in the documentation and/or
  other materials provided with the distribution.
* Neither the name of the copyright holder nor the names of its contributors may
  be used to endorse or promote products derived from this software without
  specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR
ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON
ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.




---

<a name="file-85-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-license-md"></a>

## File: scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/LICENSE.md

---

**This software is dual-licensed under the The University of Illinois/NCSA
Open Source License (NCSA) and The 3-Clause BSD License**

# NCSA Open Source License
**Copyright (c) 2019 Kevin Sheppard. All rights reserved.**

Developed by: Kevin Sheppard (<kevin.sheppard@economics.ox.ac.uk>,
<kevin.k.sheppard@gmail.com>)
[http://www.kevinsheppard.com](http://www.kevinsheppard.com)

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal with
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

Redistributions of source code must retain the above copyright notice, this
list of conditions and the following disclaimers.

Redistributions in binary form must reproduce the above copyright notice, this
list of conditions and the following disclaimers in the documentation and/or
other materials provided with the distribution.

Neither the names of Kevin Sheppard, nor the names of any contributors may be
used to endorse or promote products derived from this Software without specific
prior written permission.

**THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
CONTRIBUTORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS WITH
THE SOFTWARE.**


# 3-Clause BSD License
**Copyright (c) 2019 Kevin Sheppard. All rights reserved.**

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice,
   this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors
   may be used to endorse or promote products derived from this software
   without specific prior written permission.

**THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF
THE POSSIBILITY OF SUCH DAMAGE.**

# Components

Many parts of this module have been derived from original sources, 
often the algorithm's designer. Component licenses are located with 
the component code.




---

<a name="file-86-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-distributions-license-md"></a>

## File: scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/distributions/LICENSE.md

---

## NumPy

Copyright (c) 2005-2017, NumPy Developers.
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

* Redistributions of source code must retain the above copyright
   notice, this list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above
   copyright notice, this list of conditions and the following
   disclaimer in the documentation and/or other materials provided
   with the distribution.

* Neither the name of the NumPy Developers nor the names of any
   contributors may be used to endorse or promote products derived
   from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.


## Julia

The ziggurat methods were derived from Julia.

Copyright (c) 2009-2019: Jeff Bezanson, Stefan Karpinski, Viral B. Shah,
and other contributors:

https://github.com/JuliaLang/julia/contributors

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.



---

<a name="file-87-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-mt19937-license-md"></a>

## File: scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/mt19937/LICENSE.md

---

# MT19937

Copyright (c) 2003-2005, Jean-Sebastien Roy (js@jeannot.org)

The rk_random and rk_seed functions algorithms and the original design of
the Mersenne Twister RNG:

  Copyright (C) 1997 - 2002, Makoto Matsumoto and Takuji Nishimura,
  All rights reserved.

  Redistribution and use in source and binary forms, with or without
  modification, are permitted provided that the following conditions
  are met:

  1. Redistributions of source code must retain the above copyright
  notice, this list of conditions and the following disclaimer.

  2. Redistributions in binary form must reproduce the above copyright
  notice, this list of conditions and the following disclaimer in the
  documentation and/or other materials provided with the distribution.

  3. The names of its contributors may not be used to endorse or promote
  products derived from this software without specific prior written
  permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED.  IN NO EVENT SHALL THE COPYRIGHT OWNER
OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

Original algorithm for the implementation of rk_interval function from
Richard J. Wagner's implementation of the Mersenne Twister RNG, optimised by
Magnus Jonsson.

Constants used in the rk_double implementation by Isaku Wada.

Permission is hereby granted, free of charge, to any person obtaining a
copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be included
in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.



---

<a name="file-88-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-pcg64-license-md"></a>

## File: scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/pcg64/LICENSE.md

---

# PCG64

## The MIT License

PCG Random Number Generation for C.

Copyright 2014 Melissa O'Neill <oneill@pcg-random.org>

Permission is hereby granted, free of charge, to any person obtaining 
a copy of this software and associated documentation files (the "Software"), 
to deal in the Software without restriction, including without limitation 
the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in 
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR 
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS 
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR 
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER 
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN 
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.




---

<a name="file-89-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-philox-license-md"></a>

## File: scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/philox/LICENSE.md

---

# PHILOX

Copyright 2010-2012, D. E. Shaw Research.
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

* Redistributions of source code must retain the above copyright
  notice, this list of conditions, and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright
  notice, this list of conditions, and the following disclaimer in the
  documentation and/or other materials provided with the distribution.

* Neither the name of D. E. Shaw Research nor the names of its
  contributors may be used to endorse or promote products derived from
  this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.




---

<a name="file-90-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-sfc64-license-md"></a>

## File: scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/sfc64/LICENSE.md

---

# SFC64

## The MIT License

Adapted from a C++ implementation of Chris Doty-Humphrey's SFC PRNG.

https://gist.github.com/imneme/f1f7821f07cf76504a97f6537c818083

Copyright (c) 2018 Melissa E. O'Neill

Permission is hereby granted, free of charge, to any person obtaining a
copy of this software and associated documentation files (the "Software"),
to deal in the Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, sublicense,
and/or sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.




---

<a name="file-91-scripts-env-lib-site-packages-numpy-2-4-6-dist-info-licenses-numpy-random-src-splitmix64-license-md"></a>

## File: scripts/env/Lib/site-packages/numpy-2.4.6.dist-info/licenses/numpy/random/src/splitmix64/LICENSE.md

---

# SPLITMIX64

Written in 2015 by Sebastiano Vigna (vigna@acm.org)

To the extent possible under law, the author has dedicated all copyright
and related and neighboring rights to this software to the public domain
worldwide. This software is distributed without any warranty.

See <http://creativecommons.org/publicdomain/zero/1.0/>.



---

<a name="file-92-scripts-env-lib-site-packages-numpy-random-license-md"></a>

## File: scripts/env/Lib/site-packages/numpy/random/LICENSE.md

---

**This software is dual-licensed under the The University of Illinois/NCSA
Open Source License (NCSA) and The 3-Clause BSD License**

# NCSA Open Source License
**Copyright (c) 2019 Kevin Sheppard. All rights reserved.**

Developed by: Kevin Sheppard (<kevin.sheppard@economics.ox.ac.uk>,
<kevin.k.sheppard@gmail.com>)
[http://www.kevinsheppard.com](http://www.kevinsheppard.com)

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal with
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

Redistributions of source code must retain the above copyright notice, this
list of conditions and the following disclaimers.

Redistributions in binary form must reproduce the above copyright notice, this
list of conditions and the following disclaimers in the documentation and/or
other materials provided with the distribution.

Neither the names of Kevin Sheppard, nor the names of any contributors may be
used to endorse or promote products derived from this Software without specific
prior written permission.

**THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
CONTRIBUTORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS WITH
THE SOFTWARE.**


# 3-Clause BSD License
**Copyright (c) 2019 Kevin Sheppard. All rights reserved.**

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice,
   this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors
   may be used to endorse or promote products derived from this software
   without specific prior written permission.

**THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF
THE POSSIBILITY OF SUCH DAMAGE.**

# Components

Many parts of this module have been derived from original sources, 
often the algorithm's designer. Component licenses are located with 
the component code.




---

<a name="file-93-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-skill-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/SKILL.md

---

---
name: playwright-cli
description: Automate browser interactions, test web pages and work with Playwright tests.
allowed-tools: Bash(playwright-cli:*) Bash(npx:*) Bash(npm:*)
---

# Browser Automation with playwright-cli

## Quick start

```bash
# open new browser
playwright-cli open
# navigate to a page
playwright-cli goto https://playwright.dev
# interact with the page using refs from the snapshot
playwright-cli click e15
playwright-cli type "page.click"
playwright-cli press Enter
# take a screenshot (rarely used, as snapshot is more common)
playwright-cli screenshot
# close the browser
playwright-cli close
```

## Commands

### Core

```bash
playwright-cli open
# open and navigate right away
playwright-cli open https://example.com/
playwright-cli goto https://playwright.dev
playwright-cli type "search query"
playwright-cli click e3
playwright-cli dblclick e7
# --submit presses Enter after filling the element
playwright-cli fill e5 "user@example.com"  --submit
playwright-cli drag e2 e8
# drop files or data onto an element (from outside the page)
playwright-cli drop e4 --path=./image.png
playwright-cli drop e4 --data="text/plain=hello world"
playwright-cli hover e4
playwright-cli select e9 "option-value"
playwright-cli upload ./document.pdf
playwright-cli check e12
playwright-cli uncheck e12
playwright-cli snapshot
playwright-cli eval "document.title"
playwright-cli eval "el => el.textContent" e5
# get element id, class, or any attribute not visible in the snapshot
playwright-cli eval "el => el.id" e5
playwright-cli eval "el => el.getAttribute('data-testid')" e5
playwright-cli dialog-accept
playwright-cli dialog-accept "confirmation text"
playwright-cli dialog-dismiss
playwright-cli resize 1920 1080
playwright-cli close
```

### Navigation

```bash
playwright-cli go-back
playwright-cli go-forward
playwright-cli reload
```

### Keyboard

```bash
playwright-cli press Enter
playwright-cli press ArrowDown
playwright-cli keydown Shift
playwright-cli keyup Shift
```

### Mouse

```bash
playwright-cli mousemove 150 300
playwright-cli mousedown
playwright-cli mousedown right
playwright-cli mouseup
playwright-cli mouseup right
playwright-cli mousewheel 0 100
```

### Save as

```bash
playwright-cli screenshot
playwright-cli screenshot e5
playwright-cli screenshot --filename=page.png
playwright-cli pdf --filename=page.pdf
```

### Tabs

```bash
playwright-cli tab-list
playwright-cli tab-new
playwright-cli tab-new https://example.com/page
playwright-cli tab-close
playwright-cli tab-close 2
playwright-cli tab-select 0
```

### Storage

```bash
playwright-cli state-save
playwright-cli state-save auth.json
playwright-cli state-load auth.json

# Cookies
playwright-cli cookie-list
playwright-cli cookie-list --domain=example.com
playwright-cli cookie-get session_id
playwright-cli cookie-set session_id abc123
playwright-cli cookie-set session_id abc123 --domain=example.com --httpOnly --secure
playwright-cli cookie-delete session_id
playwright-cli cookie-clear

# LocalStorage
playwright-cli localstorage-list
playwright-cli localstorage-get theme
playwright-cli localstorage-set theme dark
playwright-cli localstorage-delete theme
playwright-cli localstorage-clear

# SessionStorage
playwright-cli sessionstorage-list
playwright-cli sessionstorage-get step
playwright-cli sessionstorage-set step 3
playwright-cli sessionstorage-delete step
playwright-cli sessionstorage-clear
```

### Network

```bash
playwright-cli route "**/*.jpg" --status=404
playwright-cli route "https://api.example.com/**" --body='{"mock": true}'
playwright-cli route-list
playwright-cli unroute "**/*.jpg"
playwright-cli unroute
```

### DevTools

```bash
playwright-cli console
playwright-cli console warning
playwright-cli requests
playwright-cli request 5
playwright-cli run-code "async page => await page.context().grantPermissions(['geolocation'])"
playwright-cli run-code --filename=script.js
playwright-cli tracing-start
playwright-cli tracing-stop
playwright-cli video-start video.webm
playwright-cli video-chapter "Chapter Title" --description="Details" --duration=2000
playwright-cli video-stop

# launch the dashboard for UI review / design feedback — user annotates the page, you receive the annotated screenshot, snapshot, and notes
playwright-cli show --annotate

# generate a Playwright locator for an element from its ref or selector
playwright-cli generate-locator e5 --raw

# show a persistent highlight overlay for an element, optionally with a custom style
playwright-cli highlight e5
playwright-cli highlight e5 --style="outline: 3px dashed red"
# hide a single element highlight, or all page highlights when no target is given
playwright-cli highlight e5 --hide
playwright-cli highlight --hide
```

## Raw output

The global `--raw` option strips page status, generated code, and snapshot sections from the output, returning only the result value. Use it to pipe command output into other tools. Commands that don't produce output return nothing.

```bash
playwright-cli --raw eval "JSON.stringify(performance.timing)" | jq '.loadEventEnd - .navigationStart'
playwright-cli --raw eval "JSON.stringify([...document.querySelectorAll('a')].map(a => a.href))" > links.json
playwright-cli --raw snapshot > before.yml
playwright-cli click e5
playwright-cli --raw snapshot > after.yml
diff before.yml after.yml
TOKEN=$(playwright-cli --raw cookie-get session_id)
playwright-cli --raw localstorage-get theme
```

For structured output wrapping every reply as JSON, pass --json
```bash
playwright-cli list --json
```

## Open parameters
```bash
# Use specific browser when creating session
playwright-cli open --browser=chrome
playwright-cli open --browser=firefox
playwright-cli open --browser=webkit
playwright-cli open --browser=msedge

# Use persistent profile (by default profile is in-memory)
playwright-cli open --persistent
# Use persistent profile with custom directory
playwright-cli open --profile=/path/to/profile

# Connect to browser via Playwright Extension
playwright-cli attach --extension=chrome

# Connect to a running Chrome or Edge by channel name
playwright-cli attach --cdp=chrome
playwright-cli attach --cdp=msedge

# Connect to a running browser via CDP endpoint
playwright-cli attach --cdp=http://localhost:9222

# Start with config file
playwright-cli open --config=my-config.json

# Close the browser
playwright-cli close
# Detach from an attached browser (leaves the external browser running)
playwright-cli -s=msedge detach
# Delete user data for the default session
playwright-cli delete-data
```

## Snapshots

After each command, playwright-cli provides a snapshot of the current browser state.

```bash
> playwright-cli goto https://example.com
### Page
- Page URL: https://example.com/
- Page Title: Example Domain
### Snapshot
[Snapshot](.playwright-cli/page-2026-02-14T19-22-42-679Z.yml)
```

You can also take a snapshot on demand using `playwright-cli snapshot` command. All the options below can be combined as needed.

```bash
# default - save to a file with timestamp-based name
playwright-cli snapshot

# save to file, use when snapshot is a part of the workflow result
playwright-cli snapshot --filename=after-click.yaml

# snapshot an element instead of the whole page
playwright-cli snapshot "#main"

# limit snapshot depth for efficiency, take a partial snapshot afterwards
playwright-cli snapshot --depth=4
playwright-cli snapshot e34

# include each element's bounding box as [box=x,y,width,height]
playwright-cli snapshot --boxes
```

## Targeting elements

By default, use refs from the snapshot to interact with page elements.

```bash
# get snapshot with refs
playwright-cli snapshot

# interact using a ref
playwright-cli click e15
```

You can also use css selectors or Playwright locators.

```bash
# css selector
playwright-cli click "#main > button.submit"

# role locator
playwright-cli click "getByRole('button', { name: 'Submit' })"

# test id
playwright-cli click "getByTestId('submit-button')"
```

## Browser Sessions

```bash
# create new browser session named "mysession" with persistent profile
playwright-cli -s=mysession open example.com --persistent
# same with manually specified profile directory (use when requested explicitly)
playwright-cli -s=mysession open example.com --profile=/path/to/profile
playwright-cli -s=mysession click e6
playwright-cli -s=mysession close  # stop a named browser
playwright-cli -s=mysession delete-data  # delete user data for persistent session

playwright-cli list
# Close all browsers
playwright-cli close-all
# Forcefully kill all browser processes
playwright-cli kill-all
```

## Installation

If global `playwright-cli` command is not available, try a local version via `npx playwright-cli`:

```bash
npx --no-install playwright-cli --version
```

When local version is available, use `npx playwright-cli` in all commands. Otherwise, install `playwright-cli` as a global command:

```bash
npm install -g @playwright/cli@latest
```

## Example: Form submission

```bash
playwright-cli open https://example.com/form
playwright-cli snapshot

playwright-cli fill e1 "user@example.com"
playwright-cli fill e2 "password123"
playwright-cli click e3
playwright-cli snapshot
playwright-cli close
```

## Example: Multi-tab workflow

```bash
playwright-cli open https://example.com
playwright-cli tab-new https://example.com/other
playwright-cli tab-list
playwright-cli tab-select 0
playwright-cli snapshot
playwright-cli close
```

## Example: Debugging with DevTools

```bash
playwright-cli open https://example.com
playwright-cli click e4
playwright-cli fill e7 "test"
playwright-cli console
playwright-cli requests
playwright-cli close
```

```bash
playwright-cli open https://example.com
playwright-cli tracing-start
playwright-cli click e4
playwright-cli fill e7 "test"
playwright-cli tracing-stop
playwright-cli close
```

## Example: Interactive session

Ask the user for UI review or design feedback. The user draws boxes on the live page and types comments; you receive the annotated screenshot, the snapshot of the marked region, and the user's notes. Use this whenever the user asks for "UI review", "design feedback", or to "ask the user what they think / want / mean":

```bash
playwright-cli open https://example.com
playwright-cli show --annotate
```

## Specific tasks

* **Running and Debugging Playwright tests** [references/playwright-tests.md](references/playwright-tests.md)
* **Request mocking** [references/request-mocking.md](references/request-mocking.md)
* **Running Playwright code** [references/running-code.md](references/running-code.md)
* **Browser session management** [references/session-management.md](references/session-management.md)
* **Spec-driven testing (plan / generate / heal)** [references/spec-driven-testing.md](references/spec-driven-testing.md)
* **Storage state (cookies, localStorage)** [references/storage-state.md](references/storage-state.md)
* **Test generation** [references/test-generation.md](references/test-generation.md)
* **Tracing** [references/tracing.md](references/tracing.md)
* **Video recording** [references/video-recording.md](references/video-recording.md)
* **Inspecting element attributes** [references/element-attributes.md](references/element-attributes.md)




---

<a name="file-94-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-element-attributes-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/element-attributes.md

---

# Inspecting Element Attributes

When the snapshot doesn't show an element's `id`, `class`, `data-*` attributes, or other DOM properties, use `eval` to inspect them.

## Examples

```bash
playwright-cli snapshot
# snapshot shows a button as e7 but doesn't reveal its id or data attributes

# get the element's id
playwright-cli eval "el => el.id" e7

# get all CSS classes
playwright-cli eval "el => el.className" e7

# get a specific attribute
playwright-cli eval "el => el.getAttribute('data-testid')" e7
playwright-cli eval "el => el.getAttribute('aria-label')" e7

# get a computed style property
playwright-cli eval "el => getComputedStyle(el).display" e7
```




---

<a name="file-95-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-playwright-tests-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/playwright-tests.md

---

# Running Playwright Tests

To run Playwright tests, use the `npx playwright test` command, or a package manager script. To avoid opening the interactive html report, use `PLAYWRIGHT_HTML_OPEN=never` environment variable.

```bash
# Run all tests
PLAYWRIGHT_HTML_OPEN=never npx playwright test

# Run all tests through a custom npm script
PLAYWRIGHT_HTML_OPEN=never npm run special-test-command
```

# Debugging Playwright Tests

To debug a failing Playwright test, run it with `--debug=cli` option. This command will pause the test at the start and print the debugging instructions.

**IMPORTANT**: run the command in the background and check the output until "Debugging Instructions" is printed. Make sure to stop the command after you have finished.

Once instructions containing a session name are printed, use `playwright-cli` to attach the session and explore the page.

```bash
# Run the test
PLAYWRIGHT_HTML_OPEN=never npx playwright test --debug=cli
# ...
# ... debugging instructions for "tw-abcdef" session ...
# ...

# Attach to the test
playwright-cli attach tw-abcdef
```

Keep the test running in the background while you explore and look for a fix.
The test is paused at the start, so you should step over or pause at a particular location
where the problem is most likely to be.

Every action you perform with `playwright-cli` generates corresponding Playwright TypeScript code.
This code appears in the output and can be copied directly into the test. Most of the time, a specific locator or an expectation should be updated, but it could also be a bug in the app. Use your judgement.

After fixing the test, stop the background test run. Rerun to check that test passes.




---

<a name="file-96-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-request-mocking-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/request-mocking.md

---

# Request Mocking

Intercept, mock, modify, and block network requests.

## CLI Route Commands

```bash
# Mock with custom status
playwright-cli route "**/*.jpg" --status=404

# Mock with JSON body
playwright-cli route "**/api/users" --body='[{"id":1,"name":"Alice"}]' --content-type=application/json

# Mock with custom headers
playwright-cli route "**/api/data" --body='{"ok":true}' --header="X-Custom: value"

# Remove headers from requests
playwright-cli route "**/*" --remove-header=cookie,authorization

# List active routes
playwright-cli route-list

# Remove a route or all routes
playwright-cli unroute "**/*.jpg"
playwright-cli unroute
```

## URL Patterns

```
**/api/users           - Exact path match
**/api/*/details       - Wildcard in path
**/*.{png,jpg,jpeg}    - Match file extensions
**/search?q=*          - Match query parameters
```

## Advanced Mocking with run-code

For conditional responses, request body inspection, response modification, or delays:

### Conditional Response Based on Request

```bash
playwright-cli run-code "async page => {
  await page.route('**/api/login', route => {
    const body = route.request().postDataJSON();
    if (body.username === 'admin') {
      route.fulfill({ body: JSON.stringify({ token: 'mock-token' }) });
    } else {
      route.fulfill({ status: 401, body: JSON.stringify({ error: 'Invalid' }) });
    }
  });
}"
```

### Modify Real Response

```bash
playwright-cli run-code "async page => {
  await page.route('**/api/user', async route => {
    const response = await route.fetch();
    const json = await response.json();
    json.isPremium = true;
    await route.fulfill({ response, json });
  });
}"
```

### Simulate Network Failures

```bash
playwright-cli run-code "async page => {
  await page.route('**/api/offline', route => route.abort('internetdisconnected'));
}"
# Options: connectionrefused, timedout, connectionreset, internetdisconnected
```

### Delayed Response

```bash
playwright-cli run-code "async page => {
  await page.route('**/api/slow', async route => {
    await new Promise(r => setTimeout(r, 3000));
    route.fulfill({ body: JSON.stringify({ data: 'loaded' }) });
  });
}"
```




---

<a name="file-97-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-running-code-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/running-code.md

---

# Running Custom Playwright Code

Use `run-code` to execute arbitrary Playwright code for advanced scenarios not covered by CLI commands.

## Syntax

```bash
playwright-cli run-code "async page => {
  // Your Playwright code here
  // Access page.context() for browser context operations
}"
```

You can also load the function from a file:

```bash
playwright-cli run-code --filename=./my-script.js
```


The code must be a single function expression, it is wrapped in `(...)` and evaluated.
import/export/require syntax is not supported.

## Geolocation

```bash
# Grant geolocation permission and set location
playwright-cli run-code "async page => {
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: 37.7749, longitude: -122.4194 });
}"

# Set location to London
playwright-cli run-code "async page => {
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: 51.5074, longitude: -0.1278 });
}"

# Clear geolocation override
playwright-cli run-code "async page => {
  await page.context().clearPermissions();
}"
```

## Permissions

```bash
# Grant multiple permissions
playwright-cli run-code "async page => {
  await page.context().grantPermissions([
    'geolocation',
    'notifications',
    'camera',
    'microphone'
  ]);
}"

# Grant permissions for specific origin
playwright-cli run-code "async page => {
  await page.context().grantPermissions(['clipboard-read'], {
    origin: 'https://example.com'
  });
}"
```

## Media Emulation

```bash
# Emulate dark color scheme
playwright-cli run-code "async page => {
  await page.emulateMedia({ colorScheme: 'dark' });
}"

# Emulate light color scheme
playwright-cli run-code "async page => {
  await page.emulateMedia({ colorScheme: 'light' });
}"

# Emulate reduced motion
playwright-cli run-code "async page => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
}"

# Emulate print media
playwright-cli run-code "async page => {
  await page.emulateMedia({ media: 'print' });
}"
```

## Wait Strategies

```bash
# Wait for network idle
playwright-cli run-code "async page => {
  await page.waitForLoadState('networkidle');
}"

# Wait for specific element
playwright-cli run-code "async page => {
  await page.locator('.loading').waitFor({ state: 'hidden' });
}"

# Wait for function to return true
playwright-cli run-code "async page => {
  await page.waitForFunction(() => window.appReady === true);
}"

# Wait with timeout
playwright-cli run-code "async page => {
  await page.locator('.result').waitFor({ timeout: 10000 });
}"
```

## Frames and Iframes

```bash
# Work with iframe
playwright-cli run-code "async page => {
  const frame = page.locator('iframe#my-iframe').contentFrame();
  await frame.locator('button').click();
}"

# Get all frames
playwright-cli run-code "async page => {
  const frames = page.frames();
  return frames.map(f => f.url());
}"
```

## File Downloads

```bash
# Handle file download
playwright-cli run-code "async page => {
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download' }).click();
  const download = await downloadPromise;
  await download.saveAs('./downloaded-file.pdf');
  return download.suggestedFilename();
}"
```

## Clipboard

```bash
# Read clipboard (requires permission)
playwright-cli run-code "async page => {
  await page.context().grantPermissions(['clipboard-read']);
  return await page.evaluate(() => navigator.clipboard.readText());
}"

# Write to clipboard
playwright-cli run-code "async page => {
  await page.evaluate(text => navigator.clipboard.writeText(text), 'Hello clipboard!');
}"
```

## Page Information

```bash
# Get page title
playwright-cli run-code "async page => {
  return await page.title();
}"

# Get current URL
playwright-cli run-code "async page => {
  return page.url();
}"

# Get page content
playwright-cli run-code "async page => {
  return await page.content();
}"

# Get viewport size
playwright-cli run-code "async page => {
  return page.viewportSize();
}"
```

## JavaScript Execution

```bash
# Execute JavaScript and return result
playwright-cli run-code "async page => {
  return await page.evaluate(() => {
    return {
      userAgent: navigator.userAgent,
      language: navigator.language,
      cookiesEnabled: navigator.cookieEnabled
    };
  });
}"

# Pass arguments to evaluate
playwright-cli run-code "async page => {
  const multiplier = 5;
  return await page.evaluate(m => document.querySelectorAll('li').length * m, multiplier);
}"
```

## Error Handling

```bash
# Try-catch in run-code
playwright-cli run-code "async page => {
  try {
    await page.getByRole('button', { name: 'Submit' }).click({ timeout: 1000 });
    return 'clicked';
  } catch (e) {
    return 'element not found';
  }
}"
```

## Complex Workflows

```bash
# Login and save state
playwright-cli run-code "async page => {
  await page.goto('https://example.com/login');
  await page.getByRole('textbox', { name: 'Email' }).fill('user@example.com');
  await page.getByRole('textbox', { name: 'Password' }).fill('secret');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/dashboard');
  await page.context().storageState({ path: 'auth.json' });
  return 'Login successful';
}"

# Scrape data from multiple pages
playwright-cli run-code "async page => {
  const results = [];
  for (let i = 1; i <= 3; i++) {
    await page.goto(\`https://example.com/page/\${i}\`);
    const items = await page.locator('.item').allTextContents();
    results.push(...items);
  }
  return results;
}"
```




---

<a name="file-98-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-session-management-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/session-management.md

---

# Browser Session Management

Run multiple isolated browser sessions concurrently with state persistence.

## Named Browser Sessions

Use `-s` flag to isolate browser contexts:

```bash
# Browser 1: Authentication flow
playwright-cli -s=auth open https://app.example.com/login

# Browser 2: Public browsing (separate cookies, storage)
playwright-cli -s=public open https://example.com

# Commands are isolated by browser session
playwright-cli -s=auth fill e1 "user@example.com"
playwright-cli -s=public snapshot
```

## Browser Session Isolation Properties

Each browser session has independent:
- Cookies
- LocalStorage / SessionStorage
- IndexedDB
- Cache
- Browsing history
- Open tabs

## Browser Session Commands

```bash
# List all browser sessions
playwright-cli list

# Stop a browser session (close the browser)
playwright-cli close                # stop the default browser
playwright-cli -s=mysession close   # stop a named browser

# Stop all browser sessions
playwright-cli close-all

# Forcefully kill all daemon processes (for stale/zombie processes)
playwright-cli kill-all

# Delete browser session user data (profile directory)
playwright-cli delete-data                # delete default browser data
playwright-cli -s=mysession delete-data   # delete named browser data
```

## Environment Variable

Set a default browser session name via environment variable:

```bash
export PLAYWRIGHT_CLI_SESSION="mysession"
playwright-cli open example.com  # Uses "mysession" automatically
```

## Common Patterns

### Concurrent Scraping

```bash
#!/bin/bash
# Scrape multiple sites concurrently

# Start all browsers
playwright-cli -s=site1 open https://site1.com &
playwright-cli -s=site2 open https://site2.com &
playwright-cli -s=site3 open https://site3.com &
wait

# Take snapshots from each
playwright-cli -s=site1 snapshot
playwright-cli -s=site2 snapshot
playwright-cli -s=site3 snapshot

# Cleanup
playwright-cli close-all
```

### A/B Testing Sessions

```bash
# Test different user experiences
playwright-cli -s=variant-a open "https://app.com?variant=a"
playwright-cli -s=variant-b open "https://app.com?variant=b"

# Compare
playwright-cli -s=variant-a screenshot
playwright-cli -s=variant-b screenshot
```

### Persistent Profile

By default, browser profile is kept in memory only. Use `--persistent` flag on `open` to persist the browser profile to disk:

```bash
# Use persistent profile (auto-generated location)
playwright-cli open https://example.com --persistent

# Use persistent profile with custom directory
playwright-cli open https://example.com --profile=/path/to/profile
```

## Attaching to a Running Browser

Use `attach` to connect to a browser that is already running, instead of launching a new one.

### Attach by channel name

Connect to a running Chrome or Edge instance by its channel name. The browser must have remote debugging enabled — navigate to `chrome://inspect/#remote-debugging` in the target browser and check "Allow remote debugging for this browser instance".

```bash
# Attach to Chrome
playwright-cli attach --cdp=chrome

# Attach to Chrome Canary
playwright-cli attach --cdp=chrome-canary

# Attach to Microsoft Edge
playwright-cli attach --cdp=msedge

# Attach to Edge Dev
playwright-cli attach --cdp=msedge-dev
```

Supported channels: `chrome`, `chrome-beta`, `chrome-dev`, `chrome-canary`, `msedge`, `msedge-beta`, `msedge-dev`, `msedge-canary`.

When `--session` is not provided, the session is named after the channel (e.g. `--cdp=msedge` creates a session called `msedge`), so parallel attaches to Chrome and Edge don't collide on `default`. Pass `--session=<name>` to override.

### Attach via CDP endpoint

Connect to a browser that exposes a Chrome DevTools Protocol endpoint:

```bash
playwright-cli attach --cdp=http://localhost:9222
```

### Attach via browser extension

Connect to a browser with the Playwright extension installed:

```bash
playwright-cli attach --extension
```

### Detach

Tear down an attached session without affecting the external browser:

```bash
# Detach the default attached session
playwright-cli detach

# Detach a specific attached session
playwright-cli -s=msedge detach
```

`detach` only works on sessions created via `attach`. For sessions created via `open`, use `close`.

## Default Browser Session

When `-s` is omitted, commands use the default browser session:

```bash
# These use the same default browser session
playwright-cli open https://example.com
playwright-cli snapshot
playwright-cli close  # Stops default browser
```

## Browser Session Configuration

Configure a browser session with specific settings when opening:

```bash
# Open with config file
playwright-cli open https://example.com --config=.playwright/my-cli.json

# Open with specific browser
playwright-cli open https://example.com --browser=firefox

# Open in headed mode
playwright-cli open https://example.com --headed

# Open with persistent profile
playwright-cli open https://example.com --persistent
```

## Best Practices

### 1. Name Browser Sessions Semantically

```bash
# GOOD: Clear purpose
playwright-cli -s=github-auth open https://github.com
playwright-cli -s=docs-scrape open https://docs.example.com

# AVOID: Generic names
playwright-cli -s=s1 open https://github.com
```

### 2. Always Clean Up

```bash
# Stop browsers when done
playwright-cli -s=auth close
playwright-cli -s=scrape close

# Or stop all at once
playwright-cli close-all

# If browsers become unresponsive or zombie processes remain
playwright-cli kill-all
```

### 3. Delete Stale Browser Data

```bash
# Remove old browser data to free disk space
playwright-cli -s=oldsession delete-data
```




---

<a name="file-99-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-spec-driven-testing-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/spec-driven-testing.md

---

# Spec-driven testing (plan → generate → heal)

End-to-end workflow for authoring and maintaining Playwright tests using `playwright-cli`. The three sections below can be used independently:

- **Planning** — explore the app, produce a spec file describing what to test.
- **Generate** — turn a spec into Playwright test files. Update the spec if it's vague or stale.
- **Heal** — diagnose failing tests, fix the code, reconcile the spec with reality.

All three lean on the same mechanic: run `npx playwright test --debug=cli` in the background, then `playwright-cli attach tw-XXXX` to drive the paused page interactively. See [playwright-tests.md](playwright-tests.md) for the debug/attach mechanics and [test-generation.md](test-generation.md) for how every `playwright-cli` action emits Playwright TypeScript.

---

## 1. Planning

Goal: produce a spec file (e.g. `specs/<feature>.plan.md`) that enumerates the scenarios to test. **Always** write the spec to a file.

### 1.1 Prerequisite: workspace

Check the workspace has Playwright installed before anything else:

```bash
# Either of these confirms a workspace:
test -f playwright.config.ts || test -f playwright.config.js
npx --no-install playwright --version
```

If there is no Playwright install, bootstrap one and let the user pick the defaults:

```bash
npm init playwright@latest
```

### 1.2 Prerequisite: seed test

A **seed test** is a minimal test that lands the page in the state every scenario starts from: navigation to the app, any required login, feature flags, etc. Scenarios assume a fresh start *after* the seed. `--debug=cli` pauses *inside* this test, so the seed is where every planning and generation session begins.

Minimum viable seed:

```ts
// tests/seed.spec.ts
import { test } from '@playwright/test';

test('seed', async ({ page }) => {
  await page.goto('https://example.com/');
});
```

Preferred — push navigation into a fixture so scenario tests reuse it:

```ts
// tests/fixtures.ts
import { test as baseTest } from '@playwright/test';
export { expect } from '@playwright/test';

export const test = baseTest.extend({
  page: async ({ page }, use) => {
    await page.goto('https://example.com/');
    await use(page);
  },
});
```

```ts
// tests/seed.spec.ts
import { test } from './fixtures';

test('seed', async ({ page }) => {
  // Fixture already navigates. This empty body tells agents where to start.
});
```

If no seed exists, create one that at least navigates to the app.

### 1.3 Explore the app

Launch the app via the seed in the background and attach:

```bash
PLAYWRIGHT_HTML_OPEN=never npx playwright test tests/seed.spec.ts --debug=cli
# wait for "Debugging Instructions" and the session name tw-XXXX
playwright-cli attach tw-XXXX
```

Resume so the seed runs, then probe the app:

```bash
playwright-cli resume                   # resume so that seed test runs fully
playwright-cli snapshot                 # inventory of interactive elements
playwright-cli click e5                 # follow a flow
playwright-cli eval "location.href"     # read URL / state
playwright-cli show --annotate          # ask the user to point at something
```

Map out:

- Interactive surfaces (forms, buttons, lists, filters, modals).
- Primary user journeys end-to-end.
- Edge cases: empty states, validation errors, very long input, boundary values.
- Persistence: reload, local/session storage, URL fragments.
- Navigation: which controls change the URL, back/forward behaviour.

**Important**: Do not just open the app url with playwright-cli, always go through the test to capture any custom setup done there.
**Important**: Stop the background test when done exploring.

### 1.4 Write the spec file

Save under `specs/<feature>.plan.md`. Use this structure:

```markdown
# <Feature> Test Plan

## Application Overview

<One paragraph describing what the feature does and why it matters.>

## Test Scenarios

### 1. <Group Name>

**Seed:** `tests/seed.spec.ts`

#### 1.1. <kebab-case-scenario-name>

**File:** `tests/<group>/<kebab-case-scenario-name>.spec.ts`

**Steps:**
  1. <Concrete user step>
    - expect: <observable outcome>
    - expect: <another observable outcome>
  2. <Next step>
    - expect: <outcome>

#### 1.2. <next-scenario>
...

### 2. <Next Group>

**Seed:** `tests/seed.spec.ts`
...
```

Guidelines:

- Each scenario is independent and starts from the seed's fresh state — never chain scenarios.
- Scenario names are kebab-case and match the test file name (`should-add-single-todo` → `should-add-single-todo.spec.ts`).
- Cover happy path, edge cases, validation, negative flows, persistence.
- Write steps at the user level ("Type 'Buy milk' into the input"), not the API level ("call `fill`").
- Put observable outcomes in `- expect:` bullets; each becomes an assertion during generation.

---

## 2. Generate

Goal: take a spec file and produce Playwright test files. Optionally update the spec if it has drifted.

### 2.1 Inputs

- **Spec file**, e.g. `specs/basic-operations.plan.md`.
- **Target**: either a single scenario (e.g. `1.2`), a whole group (`1`), or all.
- **Seed file**, read from the `**Seed:**` line of the scenario's group.

### 2.2 Generate one scenario

For each target scenario, in sequence (never in parallel — scenarios share the seed session):

```bash
PLAYWRIGHT_HTML_OPEN=never npx playwright test <seed-file> --debug=cli   # background
playwright-cli attach tw-XXXX
# resume
```

**Do not** just open the app url with playwright-cli, always go through the test to capture any custom setup done there.

Walk the scenario's `Steps:` one by one with `playwright-cli`, treating the spec as the plan and the live app as the source of truth. If a step is vague ("click the button" — which button?), references an element that no longer exists, or contradicts the app's actual behaviour, use your judgement: update the spec to match what the app really does, then keep going. Editing the spec mid-generation is expected.

Every action prints the equivalent Playwright TypeScript (see [test-generation.md](test-generation.md)):

```bash
playwright-cli snapshot                         # find refs
playwright-cli fill e3 "John Doe"               # -> page.getByRole('textbox', {...}).fill(...)
playwright-cli press Enter
playwright-cli click e7
```

For each `- expect:` bullet, add an explicit assertion. See [test-generation.md](test-generation.md) for details.

Collect the generated code and write the test file at the path given in the spec:

```ts
// spec: specs/basic-operations.plan.md
// seed: tests/seed.spec.ts
import { test, expect } from './fixtures';   // or '@playwright/test' if no fixtures file

test.describe('Singing in and out', () => {
  test('should sign in', async ({ page }) => {
    // 1. Navigate to the application
    // (handled by the seed fixture)

    // 2. Type 'John Doe' into the username field
    await page.getByRole('textbox', { name: 'username' }).fill('John Doe');

    // 3. Type password
    await page.getByRole('textbox', { name: 'password' }).fill('TestPassword');

    // 4. Press Enter to submit
    await page.getByRole('textbox', { name: 'password' }).press('Enter');

    await expect(page.getByRole('heading')).toContainText('Welcome, John Doe!');
  });
});
```

Rules:

- **One test per file.** File path, describe name, and test name come verbatim from the spec (minus the ordinal).
- Prefix each numbered step with a `// N. <step text>` comment before its actions.
- Use the describe group name verbatim from the spec (no `1.` ordinal).
- Import from `./fixtures` if the project has one; otherwise `@playwright/test`.
- **Important**: close the CLI session and stop the background test before moving to the next scenario.

### 2.3 Generate multiple scenarios

Loop 2.2 over the targeted scenarios one at a time, restarting the seed between each so every test starts from a clean page. This is safe to parallelise due to unique generated session names - just make sure each test run is stopped.

### 2.4 Run generated tests

After generation, run the new tests once:

```bash
PLAYWRIGHT_HTML_OPEN=never npx playwright test tests/<group>/<scenario>.spec.ts
```

Any failure goes to Section 3.

---

## 3. Heal

Goal: fix failing tests, and update the spec if the app's intended behaviour changed.

### 3.1 Find failing tests

```bash
PLAYWRIGHT_HTML_OPEN=never npx playwright test
```

Record the list of failing `<file>:<line>` entries and process them one at a time. Do not attempt parallel fixes — shared state and the single CLI session make that fragile.

### 3.2 Debug one failure

Run the single failing test in debug mode in the background, then attach:

```bash
PLAYWRIGHT_HTML_OPEN=never npx playwright test tests/<group>/<scenario>.spec.ts:<line> --debug=cli
# wait for "Debugging Instructions" and the tw-XXXX session name
playwright-cli attach tw-XXXX
```

The test is paused at the start. Step forward or run to until just before the failing action or assertion, then diagnose:

```bash
playwright-cli snapshot                # did the element change / move / rename?
playwright-cli console                 # app-side errors?
playwright-cli network                 # failed request? wrong payload?
playwright-cli show --annotate         # ask the user to point somewhere
```

Common causes: selector drift, new wrapper element, label/ARIA rename, timing (transition, async load), assertion text updated in the app, test data leaking between runs.

Rehearse the corrected interaction with `playwright-cli` — the generated code in the output is what you paste back into the test.

### 3.3 Apply the fix

Edit the test file: update the locator, assertion, step order, or inputs to match the corrected behaviour. Stop the background debug run. Rerun the single test to confirm green.

Never skip hooks or add sleeps as a fix. Never use `networkidle`.

### 3.4 Reconcile with the spec

Open the spec referenced by the `// spec:` header in the test file and locate the scenario that matches the test.

- **Fix was purely technical** (locator drift, better assertion shape) and the spec's user-level behaviour still matches the app → leave the spec alone.
- **Fix changed user-visible steps, inputs, order, or expected outcomes** that the spec describes → update the spec to match reality. Keep the scenario id and file path stable; only the step / expect lines change.
- **Unclear whether the app change is intentional** (spec is stale) **or a regression** (test was right, app is wrong) → **stop and ask the user**. Provide:
  - the scenario id (e.g. `2.3`),
  - the spec lines that no longer match,
  - the observed app behaviour (quote a snapshot excerpt or a concrete outcome).

Only after the user answers, either update the spec (intentional change) or file/flag the test as covering a bug (regression).

### 3.5 Iteration and giving up

- Fix failures one at a time; rerun after each.
- If after thorough investigation you are confident the test is correct but the app is wrong *and* the user has confirmed it's a bug: mark the test `test.fixme(...)` with a comment pointing at the user's decision or issue link. Never silently skip.

---

## Cross-references

| For... | See |
|---|---|
| `--debug=cli` / attach mechanics | [playwright-tests.md](playwright-tests.md) |
| How `playwright-cli` actions become TS | [test-generation.md](test-generation.md) |
| Mocking requests during exploration/generation | [request-mocking.md](request-mocking.md) |
| Managing the CLI browser session | [session-management.md](session-management.md) |




---

<a name="file-100-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-storage-state-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/storage-state.md

---

# Storage Management

Manage cookies, localStorage, sessionStorage, and browser storage state.

## Storage State

Save and restore complete browser state including cookies and storage.

### Save Storage State

```bash
# Save to auto-generated filename (storage-state-{timestamp}.json)
playwright-cli state-save

# Save to specific filename
playwright-cli state-save my-auth-state.json
```

### Restore Storage State

```bash
# Load storage state from file
playwright-cli state-load my-auth-state.json

# Reload page to apply cookies
playwright-cli open https://example.com
```

### Storage State File Format

The saved file contains:

```json
{
  "cookies": [
    {
      "name": "session_id",
      "value": "abc123",
      "domain": "example.com",
      "path": "/",
      "expires": 1735689600,
      "httpOnly": true,
      "secure": true,
      "sameSite": "Lax"
    }
  ],
  "origins": [
    {
      "origin": "https://example.com",
      "localStorage": [
        { "name": "theme", "value": "dark" },
        { "name": "user_id", "value": "12345" }
      ]
    }
  ]
}
```

## Cookies

### List All Cookies

```bash
playwright-cli cookie-list
```

### Filter Cookies by Domain

```bash
playwright-cli cookie-list --domain=example.com
```

### Filter Cookies by Path

```bash
playwright-cli cookie-list --path=/api
```

### Get Specific Cookie

```bash
playwright-cli cookie-get session_id
```

### Set a Cookie

```bash
# Basic cookie
playwright-cli cookie-set session abc123

# Cookie with options
playwright-cli cookie-set session abc123 --domain=example.com --path=/ --httpOnly --secure --sameSite=Lax

# Cookie with expiration (Unix timestamp)
playwright-cli cookie-set remember_me token123 --expires=1735689600
```

### Delete a Cookie

```bash
playwright-cli cookie-delete session_id
```

### Clear All Cookies

```bash
playwright-cli cookie-clear
```

### Advanced: Multiple Cookies or Custom Options

For complex scenarios like adding multiple cookies at once, use `run-code`:

```bash
playwright-cli run-code "async page => {
  await page.context().addCookies([
    { name: 'session_id', value: 'sess_abc123', domain: 'example.com', path: '/', httpOnly: true },
    { name: 'preferences', value: JSON.stringify({ theme: 'dark' }), domain: 'example.com', path: '/' }
  ]);
}"
```

## Local Storage

### List All localStorage Items

```bash
playwright-cli localstorage-list
```

### Get Single Value

```bash
playwright-cli localstorage-get token
```

### Set Value

```bash
playwright-cli localstorage-set theme dark
```

### Set JSON Value

```bash
playwright-cli localstorage-set user_settings '{"theme":"dark","language":"en"}'
```

### Delete Single Item

```bash
playwright-cli localstorage-delete token
```

### Clear All localStorage

```bash
playwright-cli localstorage-clear
```

### Advanced: Multiple Operations

For complex scenarios like setting multiple values at once, use `run-code`:

```bash
playwright-cli run-code "async page => {
  await page.evaluate(() => {
    localStorage.setItem('token', 'jwt_abc123');
    localStorage.setItem('user_id', '12345');
    localStorage.setItem('expires_at', Date.now() + 3600000);
  });
}"
```

## Session Storage

### List All sessionStorage Items

```bash
playwright-cli sessionstorage-list
```

### Get Single Value

```bash
playwright-cli sessionstorage-get form_data
```

### Set Value

```bash
playwright-cli sessionstorage-set step 3
```

### Delete Single Item

```bash
playwright-cli sessionstorage-delete step
```

### Clear sessionStorage

```bash
playwright-cli sessionstorage-clear
```

## IndexedDB

### List Databases

```bash
playwright-cli run-code "async page => {
  return await page.evaluate(async () => {
    const databases = await indexedDB.databases();
    return databases;
  });
}"
```

### Delete Database

```bash
playwright-cli run-code "async page => {
  await page.evaluate(() => {
    indexedDB.deleteDatabase('myDatabase');
  });
}"
```

## Common Patterns

### Authentication State Reuse

```bash
# Step 1: Login and save state
playwright-cli open https://app.example.com/login
playwright-cli snapshot
playwright-cli fill e1 "user@example.com"
playwright-cli fill e2 "password123"
playwright-cli click e3

# Save the authenticated state
playwright-cli state-save auth.json

# Step 2: Later, restore state and skip login
playwright-cli state-load auth.json
playwright-cli open https://app.example.com/dashboard
# Already logged in!
```

### Save and Restore Roundtrip

```bash
# Set up authentication state
playwright-cli open https://example.com
playwright-cli eval "() => { document.cookie = 'session=abc123'; localStorage.setItem('user', 'john'); }"

# Save state to file
playwright-cli state-save my-session.json

# ... later, in a new session ...

# Restore state
playwright-cli state-load my-session.json
playwright-cli open https://example.com
# Cookies and localStorage are restored!
```

## Security Notes

- Never commit storage state files containing auth tokens
- Add `*.auth-state.json` to `.gitignore`
- Delete state files after automation completes
- Use environment variables for sensitive data
- By default, sessions run in-memory mode which is safer for sensitive operations




---

<a name="file-101-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-test-generation-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/test-generation.md

---

# Test Generation

Generate Playwright test code automatically as you interact with the browser.

## How It Works

Every action you perform with `playwright-cli` generates corresponding Playwright TypeScript code.
This code appears in the output and can be copied directly into your test files.

## Example Workflow

```bash
# Start a session
playwright-cli open https://example.com/login

# Take a snapshot to see elements
playwright-cli snapshot
# Output shows: e1 [textbox "Email"], e2 [textbox "Password"], e3 [button "Sign In"]

# Fill form fields - generates code automatically
playwright-cli fill e1 "user@example.com"
# Ran Playwright code:
# await page.getByRole('textbox', { name: 'Email' }).fill('user@example.com');

playwright-cli fill e2 "password123"
# Ran Playwright code:
# await page.getByRole('textbox', { name: 'Password' }).fill('password123');

playwright-cli click e3
# Ran Playwright code:
# await page.getByRole('button', { name: 'Sign In' }).click();
```

## Building a Test File

Collect the generated code into a Playwright test:

```typescript
import { test, expect } from '@playwright/test';

test('login flow', async ({ page }) => {
  // Generated code from playwright-cli session:
  await page.goto('https://example.com/login');
  await page.getByRole('textbox', { name: 'Email' }).fill('user@example.com');
  await page.getByRole('textbox', { name: 'Password' }).fill('password123');
  await page.getByRole('button', { name: 'Sign In' }).click();

  // Add assertions
  await expect(page).toHaveURL(/.*dashboard/);
});
```

## Best Practices

### 1. Use Semantic Locators

The generated code uses role-based locators when possible, which are more resilient:

```typescript
// Generated (good - semantic)
await page.getByRole('button', { name: 'Submit' }).click();

// Avoid (fragile - CSS selectors)
await page.locator('#submit-btn').click();
```

### 2. Explore Before Recording

Take snapshots to understand the page structure before recording actions:

```bash
playwright-cli open https://example.com
playwright-cli snapshot
# Review the element structure
playwright-cli click e5
```

### 3. Add Assertions Manually

Generated code captures actions but not assertions. Add expectations in your test using one of the recommended matchers:

- `toBeVisible()` — element is rendered and visible
- `toHaveText(text)` — element text content matches
- `toHaveValue(value) / toBeEmpty()` — input/select value matches
- `toBeChecked() / toBeUnchecked()` — checkbox state matches
- `toMatchAriaSnapshot(snapshot)` — page (or locator) matches a partial accessibility snapshot

Use `playwright-cli generate-locator <target>` to produce the locator expression for the assertion, and the snapshot/eval commands to capture the expected value.

When asserting text content, make sure that generated locator does not contain text from the element itself. `getByTestId()` or `getByLabel()` usually work well with asserting text. When locator is text-based, prefer `toBeVisible()` instead.

Snapshot to be matched does not have to contain all the information - only capture what's necessary for the assertion. You can use regular expressions for unstable values.

```bash
# Get a stable locator for an element ref to use in the assertion
playwright-cli --raw generate-locator e5
# getByRole('button', { name: 'Submit' })

# Capture expected text content for toHaveText
playwright-cli --raw eval "el => el.textContent" e5

# Capture expected input value for toHaveValue/toBeEmpty
playwright-cli --raw eval "el => el.value" e5

# Capture expected aria snapshot for toMatchAriaSnapshot/toBeChecked
# (whole page, or use a ref to scope to a region)
playwright-cli --raw snapshot
playwright-cli --raw snapshot e5
```

```typescript
// Generated action
await page.getByRole('button', { name: 'Submit' }).click();

// Manual assertions using the outputs above:
await expect(page.getByRole('alert', { name: 'Success' })).toBeVisible();
await expect(page.getByTestId('main-header')).toHaveText('Welcome, user');
await expect(page.getByRole('textbox', { name: 'Email' })).toHaveValue('user@example.com');
await expect(page.getByRole('checkbox', { name: 'Enable notifications' })).toBeChecked();

// toMatchAriaSnapshot on the whole page, finds a matching region
await expect(page).toMatchAriaSnapshot(`
  - heading "Welcome, user"
  - link /\\d+ new messages?/
  - button "Sign out"
`);

// toMatchAriaSnapshot scoped to a region
await expect(page.getByRole('navigation')).toMatchAriaSnapshot(`
  - link "Home"
  - link /\\d+ new messages?/
  - link "Profile"
`);
```




---

<a name="file-102-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-tracing-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/tracing.md

---

# Tracing

Capture detailed execution traces for debugging and analysis. Traces include DOM snapshots, screenshots, network activity, and console logs.

## Basic Usage

```bash
# Start trace recording
playwright-cli tracing-start

# Perform actions
playwright-cli open https://example.com
playwright-cli click e1
playwright-cli fill e2 "test"

# Stop trace recording
playwright-cli tracing-stop
```

## Trace Output Files

When you start tracing, Playwright creates a `traces/` directory with several files:

### `trace-{timestamp}.trace`

**Action log** - The main trace file containing:
- Every action performed (clicks, fills, navigations)
- DOM snapshots before and after each action
- Screenshots at each step
- Timing information
- Console messages
- Source locations

### `trace-{timestamp}.network`

**Network log** - Complete network activity:
- All HTTP requests and responses
- Request headers and bodies
- Response headers and bodies
- Timing (DNS, connect, TLS, TTFB, download)
- Resource sizes
- Failed requests and errors

### `resources/`

**Resources directory** - Cached resources:
- Images, fonts, stylesheets, scripts
- Response bodies for replay
- Assets needed to reconstruct page state

## What Traces Capture

| Category | Details |
|----------|---------|
| **Actions** | Clicks, fills, hovers, keyboard input, navigations |
| **DOM** | Full DOM snapshot before/after each action |
| **Screenshots** | Visual state at each step |
| **Network** | All requests, responses, headers, bodies, timing |
| **Console** | All console.log, warn, error messages |
| **Timing** | Precise timing for each operation |

## Use Cases

### Debugging Failed Actions

```bash
playwright-cli tracing-start
playwright-cli open https://app.example.com

# This click fails - why?
playwright-cli click e5

playwright-cli tracing-stop
# Open trace to see DOM state when click was attempted
```

### Analyzing Performance

```bash
playwright-cli tracing-start
playwright-cli open https://slow-site.com
playwright-cli tracing-stop

# View network waterfall to identify slow resources
```

### Capturing Evidence

```bash
# Record a complete user flow for documentation
playwright-cli tracing-start

playwright-cli open https://app.example.com/checkout
playwright-cli fill e1 "4111111111111111"
playwright-cli fill e2 "12/25"
playwright-cli fill e3 "123"
playwright-cli click e4

playwright-cli tracing-stop
# Trace shows exact sequence of events
```

## Trace vs Video vs Screenshot

| Feature | Trace | Video | Screenshot |
|---------|-------|-------|------------|
| **Format** | .trace file | .webm video | .png/.jpeg image |
| **DOM inspection** | Yes | No | No |
| **Network details** | Yes | No | No |
| **Step-by-step replay** | Yes | Continuous | Single frame |
| **File size** | Medium | Large | Small |
| **Best for** | Debugging | Demos | Quick capture |

## Best Practices

### 1. Start Tracing Before the Problem

```bash
# Trace the entire flow, not just the failing step
playwright-cli tracing-start
playwright-cli open https://example.com
# ... all steps leading to the issue ...
playwright-cli tracing-stop
```

### 2. Clean Up Old Traces

Traces can consume significant disk space:

```bash
# Remove traces older than 7 days
find .playwright-cli/traces -mtime +7 -delete
```

## Limitations

- Traces add overhead to automation
- Large traces can consume significant disk space
- Some dynamic content may not replay perfectly




---

<a name="file-103-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-cli-client-skill-references-video-recording-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/cli-client/skill/references/video-recording.md

---

# Video Recording

Capture browser automation sessions as video for debugging, documentation, or verification. Produces WebM (VP8/VP9 codec).

## Basic Recording

```bash
# Open browser first
playwright-cli open

# Start recording
playwright-cli video-start demo.webm

# Add a chapter marker for section transitions
playwright-cli video-chapter "Getting Started" --description="Opening the homepage" --duration=2000

# Navigate and perform actions
playwright-cli goto https://example.com
playwright-cli snapshot
playwright-cli click e1

# Add another chapter
playwright-cli video-chapter "Filling Form" --description="Entering test data" --duration=2000
playwright-cli fill e2 "test input"

# Stop and save
playwright-cli video-stop
```

## Best Practices

### 1. Use Descriptive Filenames

```bash
# Include context in filename
playwright-cli video-start recordings/login-flow-2024-01-15.webm
playwright-cli video-start recordings/checkout-test-run-42.webm
```

### 2. Record entire hero scripts.

When recording a video for the user or as a proof of work, it is best to create a code snippet and execute it with run-code.
It allows pulling appropriate pauses between the actions and annotating the video. There are new Playwright APIs for that.

1) Perform scenario using CLI and take note of all locators and actions. You'll need those locators to request their bounding boxes for highlight.
2) Create a file with the intended script for video (below). Use pressSequentially w/ delay for nice typing, make reasonable pauses.
3) Use playwright-cli run-code --filename your-script.js

**Important**: Overlays are `pointer-events: none` — they do not interfere with page interactions. You can safely keep sticky overlays visible while clicking, filling, or performing any actions on the page.

```js
async page => {
  await page.screencast.start({ path: 'video.webm', size: { width: 1280, height: 800 } });
  await page.goto('https://demo.playwright.dev/todomvc');

  // Show a chapter card — blurs the page and shows a dialog.
  // Blocks until duration expires, then auto-removes.
  // Use this for simple use cases, but always feel free to hand-craft your own beautiful
  // overlay via await page.screencast.showOverlay().
  await page.screencast.showChapter('Adding Todo Items', {
    description: 'We will add several items to the todo list.',
    duration: 2000,
  });

  // Perform action
  await page.getByRole('textbox', { name: 'What needs to be done?' }).pressSequentially('Walk the dog', { delay: 60 });
  await page.getByRole('textbox', { name: 'What needs to be done?' }).press('Enter');
  await page.waitForTimeout(1000);

  // Show next chapter
  await page.screencast.showChapter('Verifying Results', {
    description: 'Checking the item appeared in the list.',
    duration: 2000,
  });

  // Add a sticky annotation that stays while you perform actions.
  // Overlays are pointer-events: none, so they won't block clicks.
  const annotation = await page.screencast.showOverlay(`
    <div style="position: absolute; top: 8px; right: 8px;
      padding: 6px 12px; background: rgba(0,0,0,0.7);
      border-radius: 8px; font-size: 13px; color: white;">
      ✓ Item added successfully
    </div>
  `);

  // Perform more actions while the annotation is visible
  await page.getByRole('textbox', { name: 'What needs to be done?' }).pressSequentially('Buy groceries', { delay: 60 });
  await page.getByRole('textbox', { name: 'What needs to be done?' }).press('Enter');
  await page.waitForTimeout(1500);

  // Remove the annotation when done
  await annotation.dispose();

  // You can also highlight relevant locators and provide contextual annotations.
  const bounds = await page.getByText('Walk the dog').boundingBox();
  await page.screencast.showOverlay(`
    <div style="position: absolute;
      top: ${bounds.y}px;
      left: ${bounds.x}px;
      width: ${bounds.width}px;
      height: ${bounds.height}px;
      border: 1px solid red;">
    </div>
    <div style="position: absolute;
      top: ${bounds.y + bounds.height + 5}px;
      left: ${bounds.x + bounds.width / 2}px;
      transform: translateX(-50%);
      padding: 6px;
      background: #808080;
      border-radius: 10px;
      font-size: 14px;
      color: white;">Check it out, it is right above this text
    </div>
  `, { duration: 2000 });

  await page.screencast.stop();
}
```

Embrace creativity, overlays are powerful.

### Overlay API Summary

| Method | Use Case |
|--------|----------|
| `page.screencast.showChapter(title, { description?, duration?, styleSheet? })` | Full-screen chapter card with blurred backdrop — ideal for section transitions |
| `page.screencast.showOverlay(html, { duration? })` | Custom HTML overlay — use for callouts, labels, highlights |
| `disposable.dispose()` | Remove a sticky overlay added without duration |
| `page.screencast.hideOverlays()` / `page.screencast.showOverlays()` | Temporarily hide/show all overlays |

## Tracing vs Video

| Feature | Video | Tracing |
|---------|-------|---------|
| Output | WebM file | Trace file (viewable in Trace Viewer) |
| Shows | Visual recording | DOM snapshots, network, console, actions |
| Use case | Demos, documentation | Debugging, analysis |
| Size | Larger | Smaller |

## Limitations

- Recording adds slight overhead to automation
- Large recordings can consume significant disk space




---

<a name="file-104-scripts-env-lib-site-packages-playwright-driver-package-lib-tools-trace-skill-md"></a>

## File: scripts/env/Lib/site-packages/playwright/driver/package/lib/tools/trace/SKILL.md

---

---
name: playwright-trace
description: Inspect Playwright trace files from the command line — list actions, view requests, console, errors, snapshots and screenshots.
allowed-tools: Bash(npx:*)
---

# Playwright Trace CLI

Inspect `.zip` trace files produced by Playwright tests without opening a browser.

## Workflow

1. Start with `trace open <trace.zip>` to extract the trace and see its metadata.
2. Use `trace actions` to see all actions with their action IDs.
3. Use `trace action <action-id>` to drill into a specific action — see parameters, logs, source location, and available snapshots.
4. Use `trace requests`, `trace console`, or `trace errors` for cross-cutting views.
5. Use `trace snapshot <action-id>` to get the DOM snapshot, or run a browser command against it.
6. Use `trace close` to remove the extracted trace data when done.

All commands after `open` operate on the currently opened trace — no need to pass the trace file again. Opening a new trace replaces the previous one.

## Commands

### Open a trace

```bash
# Extract trace and show metadata: browser, viewport, duration, action/error counts
npx playwright trace open <trace.zip>
```

### Close a trace

```bash
# Remove extracted trace data
npx playwright trace close
```

### Actions

```bash
# List all actions as a tree with action IDs and timing
npx playwright trace actions

# Filter by action title (regex, case-insensitive)
npx playwright trace actions --grep "click"

# Only failed actions
npx playwright trace actions --errors-only
```

### Action details

```bash
# Show full details for one action: params, result, logs, source, snapshots
npx playwright trace action <action-id>
```

The `action` command displays available snapshot phases (before, input, after) and the exact command to extract them.

### Requests

```bash
# All network requests: method, status, URL, duration, size
npx playwright trace requests

# Filter by URL pattern
npx playwright trace requests --grep "api"

# Filter by HTTP method
npx playwright trace requests --method POST

# Only failed requests (status >= 400)
npx playwright trace requests --failed
```

### Request details

```bash
# Show full details for one request: headers, body, security
npx playwright trace request <request-id>
```

### Console

```bash
# All console messages and stdout/stderr
npx playwright trace console

# Only errors
npx playwright trace console --errors-only

# Only browser console (no stdout/stderr)
npx playwright trace console --browser

# Only stdout/stderr (no browser console)
npx playwright trace console --stdio
```

### Errors

```bash
# All errors with stack traces and associated actions
npx playwright trace errors
```

### Snapshots

The `snapshot` command loads the DOM snapshot for an action into a headless browser and runs a single browser command against it. Without a browser command, it returns the accessibility snapshot.

```bash
# Get the accessibility snapshot (default)
npx playwright trace snapshot <action-id>

# Use a specific phase
npx playwright trace snapshot <action-id> --name before

# Run eval to query the DOM
npx playwright trace snapshot <action-id> -- eval "document.title"
npx playwright trace snapshot <action-id> -- eval "document.querySelector('#error').textContent"

# Eval on a specific element ref (from the snapshot)
npx playwright trace snapshot <action-id> -- eval "el => el.getAttribute('data-testid')" e5

# Take a screenshot of the snapshot
npx playwright trace snapshot <action-id> -- screenshot

# Redirect output to a file
npx playwright trace snapshot <action-id> -- eval "document.body.outerHTML" --filename=page.html
npx playwright trace snapshot <action-id> -- screenshot --filename=screenshot.png
```

Only three browser commands are useful on a frozen snapshot: `snapshot`, `eval`, and `screenshot`.

### Attachments

```bash
# List all trace attachments
npx playwright trace attachments

# Extract an attachment by its number
npx playwright trace attachment 1
npx playwright trace attachment 1 -o out.png
```

## Typical investigation

```bash
# 1. Open the trace and see what's inside
npx playwright trace open test-results/my-test/trace.zip

# 2. What actions ran?
npx playwright trace actions

# 3. Which action failed?
npx playwright trace actions --errors-only

# 4. What went wrong?
npx playwright trace action 12

# 5. What did the page look like at that moment?
npx playwright trace snapshot 12

# 6. Query the DOM for more detail
npx playwright trace snapshot 12 -- eval "document.querySelector('.error-message').textContent"

# 7. Any relevant network failures?
npx playwright trace requests --failed

# 8. Any console errors?
npx playwright trace console --errors-only
```




---

<a name="file-105-scripts-env-lib-site-packages-scipy-fft-pocketfft-license-md"></a>

## File: scripts/env/Lib/site-packages/scipy/fft/_pocketfft/LICENSE.md

---

Copyright (C) 2010-2019 Max-Planck-Society
All rights reserved.

Redistribution and use in source and binary forms, with or without modification,
are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.
* Redistributions in binary form must reproduce the above copyright notice, this
  list of conditions and the following disclaimer in the documentation and/or
  other materials provided with the distribution.
* Neither the name of the copyright holder nor the names of its contributors may
  be used to endorse or promote products derived from this software without
  specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR
ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON
ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
