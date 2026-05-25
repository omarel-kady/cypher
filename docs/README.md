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

*Last updated: 2026-05-23*
