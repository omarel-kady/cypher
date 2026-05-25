# Report States — Vulnerability Report Lifecycle

## Document Metadata
- **Type:** State Machine Reference
- **Tags:** `states`, `report`, `lifecycle`, `flow`
- **Related Links:** [SYSTEM_FLOWS.md](../01_core_system/SYSTEM_FLOWS.md), [TRIAGE.md](../02_platform_modules/TRIAGE.md)
- **Last Updated:** 2026-05-23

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
