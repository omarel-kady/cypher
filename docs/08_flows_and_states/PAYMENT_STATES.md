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
