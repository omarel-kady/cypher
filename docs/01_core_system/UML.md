# UML Diagrams

## Document Metadata
- **Type:** Architecture & System
- **Tags:** `documentation`, `uml`, `cypher`
- **Relationships:** Depends on platform context and complements architecture references.
- **Related Links:** [README](../README.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-06-14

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
        string ml_severity
        float ml_confidence
        text ml_reasoning
        string nim_severity
        string nim_cvss
        text nim_reasoning
        string consensus_source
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
