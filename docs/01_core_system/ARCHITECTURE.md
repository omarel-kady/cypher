# System Architecture Document

## Document Metadata
- **Type:** Architecture & System
- **Tags:** `documentation`, `architecture`, `cypher`, `system-design`
- **Relationships:** Defines structural and execution layers of the full-stack Cypher platform.
- **Related Links:** [README](../README.md), [UML](UML.md), [AI_ML](AI_ML.md), [VPN](VPN.md), [REPUTATION](REPUTATION.md)
- **Last Updated:** 2026-06-14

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
│   ├── AI_ML.md                   # NIM LLMs, local Calibrated SGDClassifier, TF-IDF duplicate, 3-layer consensus engine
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
        ├── advanced_severity_classifier.py  # Local inference cached logic (SGDClassifier + CalibratedClassifierCV)
        ├── train_advanced_model.py          # Training pipeline, SMOTE, stratified split
        ├── test_model.py                    # Deployment safety gate — HIGH/CRITICAL recall check
        ├── data/                  # CSV datasets and embeddings cache
        ├── graduation_materials/  # Metrics reports and evaluation datasets
        └── models/                # Versioned model registry
            ├── active_model.json  # Active version pointer (e.g. {"active_model": "v1"})
            ├── v1/                # sentence_transformer_clf.joblib (CalibratedClassifierCV)
            └── v2/                # Candidate model (held back — lower HIGH Recall than v1)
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
| **Local ML Base** | **scikit-learn** | Latest | SGDClassifier + CalibratedClassifierCV severity classification pipeline |
| **Text Embedder** | **SentenceTransformers** | Latest | Dense text vectors via all-MiniLM-L6-v2 (512-token max) |
| **Class Balancing** | **imbalanced-learn (SMOTE)** | Latest | Training-split-only oversampling to prevent data leakage |
| **Local OCR** | **EasyOCR** | Latest | Text extraction from identification cards |
| **Local Biometrics** | **OpenCV ONNX (YuNet/SFace)** | — | Face recognition & MFA comparison |
| **Phone MFA / Verification** | **Firebase Admin SDK** | Latest | Verification of Firebase phone tokens for SMS login and phone verification |
| **Transactional Email**| **Resend API / SMTP** | — | Password resets and platform alerts |
| **AI Inference** | **NVIDIA NIM API** | Latest | Llama cloud models (OpenAI SDK compatible) |
| **AI Vision Backup** | **Google Gemini API** | Latest | Backup vision analyzer for KYB verification |
