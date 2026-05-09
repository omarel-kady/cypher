# Cypher Platform — Architecture Document

## Document Metadata
- **Type:** Architecture & System
- **Tags:** `documentation`, `cypher-architecture`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> **Version:** 2.0.0 | **Date:** 2026-04-30 | **Status:** Production

---

## 1. System Overview

Cypher is a **full-stack AI-powered bug bounty and vulnerability disclosure platform** connecting security researchers with organizations. It orchestrates the complete lifecycle: researcher onboarding → program discovery → application → NDA signing → escrow funding → VPN-secured testing → vulnerability reporting → AI-assisted triage → bounty payout → reviews.

### Key Numbers
| Metric | Value |
|--------|-------|
| User Roles | 4 (Researcher, Org Member, Staff, Admin) |
| Database Tables | 30+ |
| API Routers | 15 |
| Service Modules | 16 |
| Celery Task Modules | 5 |
| AI Models Integrated | 6 (4 NIM + 1 Gemini + 1 local ML) |
| Frontend Pages | 50+ |

---

## 2. High-Level Architecture

```mermaid
graph TB
    subgraph Client["Browser — SPA"]
        React["React 19 + Vite"]
        Zustand["Zustand Stores<br/>(auth, ui, theme)"]
        TQ["TanStack Query<br/>(server state cache)"]
        FaceAPI["face-api.js<br/>(browser liveness)"]
        ThreeJS["Three.js<br/>(3D landing globe)"]
    end

    subgraph API["FastAPI — Port 8000"]
        Routers["15 Routers<br/>(HTTP layer)"]
        Services["16 Services<br/>(business logic)"]
        Models["SQLAlchemy 2.0<br/>(ORM models)"]
        Deps["dependencies.py<br/>(JWT auth guard)"]
    end

    subgraph Workers["Celery Workers"]
        ET["email_tasks"]
        FT["finance_tasks"]
        KT["kyc_tasks"]
        DT["doc_tasks"]
        AT["ai_tasks"]
    end

    subgraph Data["Data Stores"]
        PG[("PostgreSQL")]
        Redis[("Redis")]
        FS["Local FS<br/>(uploads/)"]
    end

    subgraph External["External Services"]
        Twilio["Twilio SMS/WA"]
        SMTP["SMTP / Resend"]
        NIM["NVIDIA NIM API"]
        Gemini["Google Gemini"]
        Firebase["Firebase Auth"]
    end

    React -->|"HTTPS + JWT"| Routers
    Routers --> Deps
    Routers --> Services
    Services --> Models --> PG
    Services -->|"enqueue"| Redis
    Redis --> Workers
    Workers --> PG
    Workers --> FS
    Workers --> SMTP
    Workers --> Twilio
    AT --> NIM
    DT --> Gemini
    API -->|"StaticFiles /uploads"| FS
    React --> FaceAPI
    React --> ThreeJS
```

---

## 3. Layered Architecture (Backend)

```mermaid
graph LR
    subgraph Presentation["Presentation Layer"]
        R1["auth.py"]
        R2["users.py"]
        R3["programs.py"]
        R4["reports.py"]
        R5["triage.py"]
        R6["payments.py"]
        R7["admin.py"]
        R8["+ 8 more routers"]
    end

    subgraph Business["Service Layer"]
        S1["auth_service"]
        S2["scoring_service"]
        S3["ai_service"]
        S4["nvidia_nim_service"]
        S5["face_service"]
        S6["kyc_service"]
        S7["vpn_service"]
        S8["triage_service"]
    end

    subgraph Domain["Domain Layer"]
        M1["user.py"]
        M2["program.py"]
        M3["report.py"]
        M4["finance.py"]
        M5["triage.py"]
        M6["kyc.py"]
    end

    subgraph Infra["Infrastructure"]
        DB[("PostgreSQL")]
        RD[("Redis")]
        FS2["Filesystem"]
    end

    Presentation --> Business
    Business --> Domain
    Domain --> Infra
```

### Layer Responsibilities

| Layer | Role | Rules |
|-------|------|-------|
| **Routers** | HTTP parsing, Pydantic validation, response serialization | No business logic; delegates to services |
| **Services** | Business rules, state machine enforcement, orchestration | Owns transactions; calls external APIs |
| **Models** | SQLAlchemy ORM definitions, relationships | No logic; pure data schema |
| **Tasks** | Async heavy operations (AI, email, KYC) | Runs in Celery workers; reads/writes DB directly |

---

## 4. Frontend Architecture

```mermaid
graph TB
    subgraph App["App.jsx — Root"]
        EB["ErrorBoundary"]
        AP["AnimationProvider"]
        TA["ThemeApplier"]
        IR["InitialRouter"]
        GND["GlobalNavDock"]
    end

    subgraph Routing["Role-Based Routing"]
        PUB["Public Routes<br/>/, /about, /faq, /explore"]
        AUTH["Auth Routes<br/>/login, /register, /mfa"]
        RES["Researcher Routes<br/>/researcher/*"]
        ORG["Org Routes<br/>/org/*"]
        TRI["Triage Routes<br/>/triage/*"]
        ADM["Admin Routes<br/>/admin/*"]
    end

    subgraph State["State Management"]
        AS["authStore<br/>(user, token)"]
        US["uiStore<br/>(sidebar, modals)"]
        TS["themeStore<br/>(dark/light/system)"]
        TQS["TanStack Query<br/>(server cache)"]
    end

    subgraph UI["Design System"]
        PM["PremiumUI Components"]
        FM["Framer Motion"]
        TW["Tailwind CSS"]
        GL["Glassmorphism"]
    end

    IR --> Routing
    Routing -->|"ProtectedRoute"| State
    State --> UI
```

### Frontend File Map

| Directory | Contents | Count |
|-----------|----------|-------|
| `pages/admin/` | Dashboard, CommandCenter, Users, VPN, Finance, etc. | 14 pages |
| `pages/researcher/` | Dashboard, Programs, Reports, Wallet, VPN, Onboarding | 10+ pages |
| `pages/org/` | Dashboard, Programs, Applications, Reports, Payments | 12+ pages |
| `pages/triage/` | Dashboard, Queue, ReportDetail, TeamLoad, AILogs | 7 pages |
| `pages/auth/` | Login, Register, MFA, ForgotPassword, VerifyEmail | 6 pages |
| `pages/public/` | Home, About, FAQ, Privacy, Terms, Explore | 8 pages |
| `components/` | PremiumUI, Stepper, NotificationBell, KYC wizard, 3D globe | 25+ |
| `store/` | authStore, uiStore, themeStore | 3 stores |

---

## 5. Database Architecture

```mermaid
erDiagram
    USER ||--o| RESEARCHER : "is a"
    USER ||--o| STAFF : "is a"
    USER ||--o| ADMIN : "is a"
    USER ||--o{ ORG_MEMBER : "belongs to"
    ORGANIZATION ||--o{ ORG_MEMBER : "has"
    ORGANIZATION ||--o{ PROGRAM : "owns"
    PROGRAM ||--o{ SCOPE : "defines"
    PROGRAM ||--o| REWARD_CONFIG : "configures"
    PROGRAM ||--o{ APPLICATION : "receives"
    RESEARCHER ||--o{ APPLICATION : "submits"
    APPLICATION ||--o| PROGRAM_RESEARCHER : "leads to"
    PROGRAM ||--o{ VULN_REPORT : "contains"
    RESEARCHER ||--o{ VULN_REPORT : "submits"
    VULN_REPORT ||--o{ BUG : "has"
    VULN_REPORT ||--o{ ATTACHMENT : "has"
    BUG ||--o| TRIAGE : "analyzed by"
    BUG ||--o{ AI_VERIFICATION : "verified by"
    TRIAGE ||--o{ SIMILAR_BUG : "links"
    WALLET ||--o{ LEDGER_ENTRY : "tracks"
    INVOICE ||--o{ PAYMENT : "paid via"
    BUG ||--o{ BOUNTY_PAYOUT : "earns"
    USER ||--o{ KYC_REPORT : "submits"
    USER ||--o{ AUDIT_LOG : "generates"
```

### Table Groups

| Domain | Tables | Purpose |
|--------|--------|---------|
| **Identity** | `user`, `researcher`, `staff`, `admin` | Role-polymorphic user system |
| **Organization** | `organization`, `organization_member`, `org_invitation` | Company management |
| **Programs** | `program`, `scope`, `program_setting`, `program_reward_config`, `program_invitation` | Bounty program configuration |
| **Engagement** | `application`, `program_researcher` | Researcher-program lifecycle |
| **Reports** | `vulnerability_report`, `bug`, `attachment`, `report_comment` | Vulnerability submissions |
| **Triage** | `triage`, `triage_team`, `similar_bug`, `triage_message`, `cypher_ai_verification` | AI + human analysis |
| **Finance** | `wallet`, `ledger_entry`, `invoice`, `payment`, `bounty_payout`, `withdrawal`, `currency` | Double-entry ledger system |
| **KYC** | `kyc_verification_report`, `verification_document` | Identity verification |
| **Security** | `audit_log`, `rate_limit`, `abuse_score`, `vpn_session_log`, `vpn_device_compliance` | Audit & monitoring |
| **Social** | `review`, `dispute`, `notification` | Feedback & notifications |

---

## 6. Core Data Flows

### 6.1 Report Submission & AI Analysis

```mermaid
sequenceDiagram
    participant R as Researcher
    participant API as FastAPI
    participant DB as PostgreSQL
    participant Q as Redis
    participant W as Celery Worker
    participant NIM as NVIDIA NIM

    R->>API: POST /reports (JWT)
    API->>DB: INSERT report + bugs
    API->>Q: enqueue analyze_report_ai
    API-->>R: 201 Created

    W->>DB: load report + bugs
    W->>W: TF-IDF similarity check
    W->>NIM: analyze_vulnerability()
    NIM-->>W: severity, CVSS, confidence
    W->>DB: INSERT triage record
    W->>DB: INSERT similar_bug links
```

### 6.2 Researcher Onboarding Pipeline

```mermaid
stateDiagram-v2
    [*] --> Register: Create account
    Register --> VerifyEmail: Verification link
    VerifyEmail --> Onboarding: Skills & profile
    Onboarding --> KYC: Identity verification
    KYC --> ProgramDiscovery: Browse programs
    ProgramDiscovery --> Apply: Submit application
    Apply --> Selected: Org selects
    Selected --> Accepted: Researcher accepts
    Accepted --> NDA: Sign NDA
    NDA --> EscrowFunded: Org funds escrow
    EscrowFunded --> VPN: Setup VPN tunnel
    VPN --> Testing: Active testing
    Testing --> [*]: Submit reports
```

### 6.3 Payment & Escrow Flow

```mermaid
sequenceDiagram
    participant Org as Organization
    participant API as FastAPI
    participant DB as PostgreSQL
    participant R as Researcher

    Note over DB: program_researcher.status = PENDING_ESCROW
    Org->>API: POST /payments/hold-escrow
    API->>DB: INSERT payment (HELD)
    API->>DB: CREDIT org wallet (ledger)
    API->>DB: program_researcher → ACTIVE
    API-->>Org: hold_reference

    Note over R: Researcher submits & gets accepted
    Org->>API: POST /payments/final-payment
    API->>DB: INSERT bounty_payout
    API->>DB: CREDIT researcher wallet
    API->>DB: DEBIT org wallet
    API-->>Org: payment confirmed

    R->>API: POST /wallet/withdraw
    API->>DB: INSERT withdrawal (PENDING)
    API->>DB: DEBIT researcher wallet
```

---

## 7. Security Architecture

```mermaid
graph TB
    subgraph AuthN["Authentication"]
        JWT["JWT HS256<br/>30min access + 7d refresh"]
        MFA["5 MFA Methods<br/>TOTP, Email, SMS, WhatsApp, Face ID"]
        Firebase2["Firebase Phone OTP"]
        FaceONNX["YuNet + SFace<br/>ONNX face matching"]
    end

    subgraph AuthZ["Authorization"]
        RBAC["4-Role RBAC<br/>Researcher, Org, Staff, Admin"]
        SubRoles["Sub-roles<br/>staff_type, admin_level, is_owner"]
        Protected["ProtectedRoute<br/>allowedRoles guard"]
    end

    subgraph DataSec["Data Security"]
        AES["AES-256 Encryption<br/>account_details, NDA files"]
        Audit["Audit Log<br/>all mutations tracked"]
        RateLimit["Rate Limiting<br/>per-action DB tracking"]
        Abuse["Abuse Scoring<br/>automated moderation"]
    end

    subgraph NetSec["Network Security"]
        CORS2["CORS Whitelist<br/>frontend origins only"]
        VPN2["WireGuard VPN<br/>5-phase secure tunneling"]
        Compliance["Device Compliance<br/>posture checks"]
    end

    subgraph AISec["AI Security"]
        Sanitize["Prompt Sanitization<br/>injection pattern stripping"]
        Toggle["Runtime Kill Switch<br/>Redis nim_enabled flag"]
        RateLimitAI["NIM Rate Limit<br/>20 calls/user/hour"]
    end
```

### Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant API as FastAPI
    participant DB as PostgreSQL

    U->>API: POST /auth/login (email, password)
    API->>DB: verify bcrypt hash
    alt MFA disabled
        API-->>U: {access_token, refresh_token}
    else MFA enabled
        API-->>U: {session_token, mfa_required: true}
        U->>API: POST /auth/login/2fa (code or face)
        API->>DB: verify MFA
        API-->>U: {access_token, refresh_token}
    end
```

### VPN 5-Phase Security Gates

| Phase | Gate | Check |
|-------|------|-------|
| **1** | Credential Provisioning | KYC verified, program ACTIVE |
| **2** | MFA Confirmation | TOTP code validated |
| **3** | Device Compliance | AV, OS patch, encryption, firewall |
| **4** | RBAC Matrix | Role-based IP allowlist |
| **5** | Anomaly Detection | IP changes, concurrent sessions, data volume |

---

## 8. AI Integration Architecture

```mermaid
graph TB
    subgraph NIMModels["NVIDIA NIM Models"]
        Llama70B["llama-3.3-70b-instruct<br/>Vulnerability Analysis"]
        Llama3B["llama-3.2-3b-instruct<br/>Executive Summary"]
        Llama405B["llama-3.1-405b-instruct<br/>Remediation Guide"]
        Llama11B["llama-3.2-11b-vision<br/>Document Analysis"]
    end

    subgraph LocalML["Local ML"]
        TFIDF["TF-IDF<br/>Duplicate Detection"]
        SevClassifier["Severity Classifier<br/>scikit-learn NLP"]
        FaceModels["YuNet + SFace<br/>ONNX face recognition"]
        OCR["EasyOCR<br/>ID document text extraction"]
    end

    subgraph Fallback["Fallback Chain"]
        GeminiAI["Google Gemini<br/>Document analysis backup"]
        StubValues["Stub Values<br/>severity=MEDIUM, CVSS=5.0"]
    end

    NIMModels -->|"unavailable"| Fallback
    Llama11B -->|"NIM down"| GeminiAI
    GeminiAI -->|"key missing"| StubValues
```

### AI Pipeline Detail

| Capability | Model | Trigger | Output |
|-----------|-------|---------|--------|
| **Vulnerability Analysis** | llama-3.3-70b | Bug submitted → Celery task | severity, CVSS 0-10, attack vector, confidence |
| **Executive Summary** | llama-3.2-3b | Triage requests summary | 3-5 sentence CISO brief |
| **Remediation** | llama-3.1-405b | Staff requests fix guidance | Numbered steps + code snippet |
| **Document Vision** | llama-3.2-11b-vision | Org submits KYB docs | GOOD/MODERATE/BAD score |
| **Duplicate Detection** | TF-IDF (local) | Every new bug submission | Similarity scores + links |
| **Face Matching** | YuNet + SFace ONNX | KYC verification, Face ID MFA | Cosine similarity 0-100 |
| **OCR Extraction** | EasyOCR (local) | KYC ID document submitted | Extracted name, ID number, DOB |
| **Severity Prediction** | scikit-learn NLP | ML pipeline trigger | Predicted severity class |

### AI Reliability Design

- **Retry**: 3 attempts with exponential backoff (1s → 2s → 4s)
- **Timeout**: 30s per NIM call
- **Sanitization**: Strips prompt injection patterns before all API calls
- **Runtime Toggle**: Redis `platform:nim_enabled` key (Super Admin control)
- **Rate Limit**: `NIM_RATE_LIMIT_PER_HOUR` = 20 per user
- **Graceful Degradation**: All functions return typed fallback values on failure

---

## 9. State Machines

### Report Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> SUBMITTED: researcher submits
    SUBMITTED --> IN_REVIEW: triage picks up
    IN_REVIEW --> ACCEPTED: triage accepts
    IN_REVIEW --> REJECTED: triage rejects
    IN_REVIEW --> NEEDS_INFO: more details needed
    IN_REVIEW --> DISPUTED: researcher disputes
    ACCEPTED --> RESOLVED: org pays bounty
    DISPUTED --> IN_REVIEW: admin reopens
```

### Program Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PUBLISHED: org publishes
    PUBLISHED --> CLOSED: org closes
    CLOSED --> PUBLISHED: org reopens
    CLOSED --> ARCHIVED: permanent archive
```

### Application & Onboarding

```mermaid
stateDiagram-v2
    [*] --> PENDING: researcher applies
    PENDING --> SELECTED: org selects
    PENDING --> REJECTED: org rejects
    PENDING --> WITHDRAWN: researcher cancels
    SELECTED --> ACCEPTED: researcher accepts
    SELECTED --> WITHDRAWN: researcher declines
    ACCEPTED --> NDA_SIGNED: signs NDA
    NDA_SIGNED --> PENDING_ESCROW: awaiting funds
    PENDING_ESCROW --> ACTIVE: escrow funded
    ACTIVE --> COMPLETED: engagement done
    ACTIVE --> SUSPENDED: violation
```

---

## 10. API Surface

### Router Inventory

| Router | Prefix | Key Endpoints | Access |
|--------|--------|---------------|--------|
| `auth` | `/auth` | login, register, MFA, refresh, face-mfa | Public + Session |
| `users` | `/users` | profile, settings, password change | Authenticated |
| `organizations` | `/orgs` | CRUD, verify, team, invite | Org Member |
| `programs` | `/programs` | CRUD, scope, rewards, publish | Org + Researcher |
| `applications` | `/applications` | apply, select, accept, reject | Researcher + Org |
| `reports` | `/reports` | submit, list, detail, lock/unlock | Researcher + Org |
| `triage` | `/triage` | queue, decide, AI verify, remediation | Staff + Admin |
| `payments` | `/payments` | escrow, final-payment, invoices | Org |
| `wallet` | `/wallet` | balance, withdraw, ledger history | Researcher + Org |
| `reviews` | `/reviews` | rate, dispute, resolve | All authenticated |
| `kyc` | `/kyc` | submit, status, approve/reject | Researcher + Admin |
| `admin` | `/admin` | stats, users, orgs, finance, VPN | Admin only |
| `notifications` | `/notifications` | list, read, mark-all-read | Authenticated |
| `testing` | `/testing` | VPN setup, MFA, compliance, session | Researcher + Admin |
| `management` | `/management` | platform settings, config | Admin only |

---

## 11. Deployment Architecture

```mermaid
graph LR
    subgraph Production["Production"]
        Vercel["Vercel<br/>React SPA"]
        Railway["Railway<br/>FastAPI + Celery"]
        RailwayPG["Railway<br/>PostgreSQL"]
        RailwayRedis["Railway<br/>Redis (SSL)"]
    end

    subgraph Local["Local Development"]
        ViteDev["Vite :5173"]
        Uvicorn["Uvicorn :8000"]
        LocalPG["PostgreSQL :5432"]
        LocalRedis["Redis :6379"]
    end

    Vercel -->|"HTTPS"| Railway
    Railway --> RailwayPG
    Railway --> RailwayRedis

    ViteDev -->|"HTTP"| Uvicorn
    Uvicorn --> LocalPG
    Uvicorn --> LocalRedis
```

### Environment Configuration

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection string | ✅ |
| `REDIS_URL` | Redis broker + cache | ✅ |
| `SECRET_KEY` | JWT signing key | ✅ |
| `FRONTEND_URL` | CORS origin whitelist | ✅ |
| `NVIDIA_API_KEY` | NIM AI inference | Optional (graceful fallback) |
| `GEMINI_API_KEY` | Document analysis backup | Optional |
| `TWILIO_*` | SMS/WhatsApp MFA | Optional |
| `RESEND_API_KEY` | Email delivery | Optional (fallback to SMTP) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Phone OTP verification | Optional |
| `STRIPE_*` | Payment processing | ⚠️ Currently mock |

---

## 12. Technology Stack Summary

| Layer | Technology | Version |
|-------|-----------|---------|
| **Frontend Framework** | React | 19 |
| **Build Tool** | Vite | Latest |
| **Styling** | Tailwind CSS + Glassmorphism | v3 |
| **Animation** | Framer Motion | Latest |
| **3D Rendering** | Three.js | Latest |
| **State (Client)** | Zustand | Latest |
| **State (Server)** | TanStack Query | Latest |
| **HTTP Client** | Axios | Latest |
| **Forms** | React Hook Form + Zod | Latest |
| **Backend Framework** | FastAPI | Latest |
| **ASGI Server** | Uvicorn | Latest |
| **ORM** | SQLAlchemy | 2.0 |
| **Migrations** | Alembic | Latest |
| **Database** | PostgreSQL | 15+ |
| **Task Queue** | Celery | Latest |
| **Message Broker** | Redis | 3+ |
| **AI Inference** | NVIDIA NIM (OpenAI-compatible) | Latest |
| **Face Recognition** | YuNet + SFace (ONNX) | — |
| **OCR** | EasyOCR | Latest |
| **ML Pipeline** | scikit-learn | Latest |
| **Email** | Resend / SMTP | — |
| **SMS/WhatsApp** | Twilio | — |
| **Phone Auth** | Firebase Admin SDK | — |

---

## 13. Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Monolith vs Microservices | **Modular Monolith** | Single team, faster iteration; service layer provides boundaries |
| Auth Strategy | **JWT + MFA (5 methods)** | Stateless scaling; Face ID differentiates from competitors |
| Financial Ledger | **Double-entry** | Audit-grade accuracy; wallet balance derived, never stored directly |
| AI Integration | **NIM with fallback chain** | Multiple LLM sizes for cost/speed tradeoff; graceful degradation |
| Real-time (planned) | **SSE first, WebSocket later** | SSE simpler for notifications; WS when comments need bi-directional |
| File Storage | **Local filesystem** | Simple for MVP; migrate to S3/GCS when scaling |
| ID Generation | **UUID v4** | No sequential guessing; native PostgreSQL type |

---

*Last updated: 2026-04-30*
