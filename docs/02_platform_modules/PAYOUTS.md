# Payouts — Escrow, Bounty Payments & Finance Logging

## Document Metadata
- **Type:** Module Reference
- **Tags:** `payouts`, `escrow`, `finance`, `ledger`, `payments`
- **Related Links:** [PAYMENT_STATES.md](../08_flows_and_states/PAYMENT_STATES.md), [ORGANIZATION.md](ORGANIZATION.md)
- **Last Updated:** 2026-05-23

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
