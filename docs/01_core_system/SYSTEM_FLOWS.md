# System Flows & Lifecycles Reference

## Document Metadata
- **Type:** Technical Flow Reference
- **Tags:** `flows`, `lifecycles`, `sequencing`, `diagrams`
- **Related Links:** [UML.md](UML.md), [DATABASE.md](DATABASE.md), [ARCHITECTURE.md](ARCHITECTURE.md)
- **Last Updated:** 2026-05-23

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
