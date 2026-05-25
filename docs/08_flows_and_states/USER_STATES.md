# User States — Researcher & Organization Account Lifecycle

## Document Metadata
- **Type:** State Machine Reference
- **Tags:** `states`, `user`, `researcher`, `organization`, `account`
- **Related Links:** [RESEARCHER.md](../02_platform_modules/RESEARCHER.md), [ORGANIZATION.md](../02_platform_modules/ORGANIZATION.md)
- **Last Updated:** 2026-05-23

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
