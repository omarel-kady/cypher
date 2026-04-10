# API.md — Cypher Bug Bounty Platform

> Human-readable API reference. The authoritative interactive docs are at `http://localhost:8000/docs` (Swagger UI) and `http://localhost:8000/redoc`.

All endpoints are prefixed with `http://localhost:8000` in development. Protected routes require `Authorization: Bearer <access_token>` in the request header.

---

## Authentication — `/auth`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | — | Register a new user (researcher, org_member, staff, admin) |
| `POST` | `/auth/token` | — | Login — returns `access_token` + `refresh_token` |
| `POST` | `/auth/token/refresh` | — | Exchange a refresh token for a new access token |
| `POST` | `/auth/verify-email` | — | Confirm email with the token sent on registration |
| `POST` | `/auth/mfa/confirm` | — | Submit MFA OTP code to complete login |
| `POST` | `/auth/forgot-password` | — | Send password reset link to email |
| `POST` | `/auth/reset-password` | — | Set a new password using a reset token |
| `POST` | `/auth/logout` | Required | Invalidate refresh token |

---

## Users — `/users`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/users/me` | Required | Get current user profile |
| `PATCH` | `/users/me` | Required | Update profile fields |
| `POST` | `/users/me/documents` | Required | Upload verification document (org KYC) |
| `GET` | `/users/top-researchers` | — | Public leaderboard of top researchers by reputation |

---

## Organizations — `/organizations`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/organizations` | Required (ORG_MEMBER) | Create a new organization |
| `GET` | `/organizations/me` | Required (ORG_MEMBER) | Get own organization |
| `PATCH` | `/organizations/{org_id}` | Required (ORG_MEMBER) | Update organization details |
| `GET` | `/organizations/{org_id}/members` | Required | List organization members |
| `POST` | `/organizations/{org_id}/invite` | Required (ORG_MEMBER) | Send membership invitation |
| `POST` | `/organizations/invitations/{token}/accept` | Required | Accept org invitation |

---

## Programs — `/programs`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/programs` | — | List public programs (published + public visibility) |
| `POST` | `/programs` | Required (ORG_MEMBER) | Create a new program (starts as DRAFT) |
| `GET` | `/programs/{program_id}` | — | Get program details |
| `PATCH` | `/programs/{program_id}` | Required (ORG_MEMBER) | Update program details |
| `PATCH` | `/programs/{program_id}/status` | Required (ORG_MEMBER) | Transition program status |
| `POST` | `/programs/{program_id}/scope` | Required (ORG_MEMBER) | Add scope entry |
| `DELETE` | `/programs/{program_id}/scope/{scope_id}` | Required (ORG_MEMBER) | Remove scope entry |
| `POST` | `/programs/{program_id}/invite` | Required (ORG_MEMBER) | Invite researcher directly |

---

## Applications — `/applications`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/applications` | Required (RESEARCHER) | Apply to a program |
| `GET` | `/applications/mine` | Required (RESEARCHER) | List own applications |
| `GET` | `/applications/program/{program_id}` | Required (ORG_MEMBER) | List applications for a program |
| `POST` | `/applications/{application_id}/select` | Required (ORG_MEMBER) | Select a researcher (3-way handshake step 1) |
| `POST` | `/applications/{application_id}/accept` | Required (RESEARCHER) | Accept selection (step 2) |
| `POST` | `/applications/{application_id}/sign-nda` | Required (RESEARCHER) | Sign NDA (step 3 — moves to PENDING_ESCROW) |
| `POST` | `/applications/{application_id}/reject` | Required (ORG_MEMBER) | Reject an application |
| `POST` | `/applications/{application_id}/cancel-selecting` | Required (ORG_MEMBER) | Rescind selection before researcher accepts |
| `POST` | `/applications/{application_id}/withdraw` | Required (RESEARCHER) | Withdraw after selection |

---

## Reports — `/reports`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/reports` | Required (RESEARCHER) | Submit a vulnerability report (may include multiple bugs) |
| `GET` | `/reports` | Required | List reports (filtered by role — researcher sees own, org sees program reports) |
| `GET` | `/reports/{report_id}` | Required | Get full report with bugs and attachments |
| `PATCH` | `/reports/{report_id}` | Required (RESEARCHER) | Edit report while in DRAFT status |
| `POST` | `/reports/{report_id}/submit` | Required (RESEARCHER) | Change status from DRAFT to SUBMITTED |
| `POST` | `/reports/{report_id}/comments` | Required | Add a comment (set `is_internal=true` for staff-only) |
| `GET` | `/reports/{report_id}/comments` | Required | List comments |
| `POST` | `/reports/{report_id}/attachments` | Required | Upload file attachment |

---

## Triage — `/triage`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/triage/queue` | Required (STAFF) | List reports pending triage decision |
| `GET` | `/triage/{report_id}` | Required (STAFF) | Get triage details for a report (includes AI analysis) |
| `POST` | `/triage/{report_id}/decide` | Required (STAFF) | Submit triage decision (ACCEPTED/REJECTED/DUPLICATE/NEEDS_INFO) |

---

## Payments — `/payments`

Payment and escrow endpoints are for org members. After a researcher signs an NDA, their status moves to `PENDING_ESCROW`; the org must fund escrow before the researcher can start testing.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/payments/pending-escrows` | Required (ORG_MEMBER) | List researchers waiting for escrow funding |
| `POST` | `/payments/hold-escrow` | Required (ORG_MEMBER) | Fund escrow for a researcher (Mastercard, Luhn-validated). Flips researcher to ACTIVE, generates VPN credentials |
| `POST` | `/payments/down-payment` | Required (ORG_MEMBER) | Record a 20% down payment against an accepted report; creates a HELD invoice |
| `POST` | `/payments/final-payment` | Required (ORG_MEMBER) | Release full bounty to researcher wallet for all confirmed bugs in an invoice |
| `GET` | `/payments/invoices/{invoice_id}` | Required (ORG_MEMBER or ADMIN) | Get invoice details |

---

## Wallet — `/wallet`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/wallet` | Required (RESEARCHER) | Get wallet balance and recent ledger entries |
| `POST` | `/wallet/withdraw` | Required (RESEARCHER) | Request a withdrawal (bank transfer or mobile wallet) |
| `GET` | `/wallet/withdrawals` | Required (RESEARCHER) | List own withdrawal requests |

---

## KYC — `/kyc`

Researcher identity verification pipeline. Rate-limited to `KYC_MAX_SUBMISSIONS_PER_DAY` (default 3) per user per UTC day.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/kyc/submit` | Required (RESEARCHER) | Submit KYC — upload ID front, ID back, and selfie as base64. Creates report (PROCESSING), enqueues Celery task |
| `GET` | `/kyc/status` | Required (RESEARCHER) | Poll KYC report status |
| `GET` | `/kyc/reports` | Required (ADMIN) | List all KYC reports for admin review |
| `POST` | `/kyc/{report_id}/approve` | Required (ADMIN) | Approve KYC — sets `user.kyc_status = APPROVED` |
| `POST` | `/kyc/{report_id}/reject` | Required (ADMIN) | Reject KYC with admin feedback |

---

## Reviews — `/reviews`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/reviews` | Required | Submit a review (1–5 stars) for another user after a report interaction |
| `GET` | `/reviews/{user_id}` | — | Get reviews received by a user |
| `POST` | `/reviews/{review_id}/dispute` | Required | File a dispute against a review |

---

## Admin — `/admin`

Admin-only endpoints. Require `user_type = ADMIN`.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/users` | Required (ADMIN) | List all users with filters |
| `PATCH` | `/admin/users/{user_id}` | Required (ADMIN) | Update user (activate, deactivate, change role) |
| `GET` | `/admin/documents` | Required (ADMIN) | List org verification documents (with AI analysis scores) |
| `POST` | `/admin/documents/{doc_id}/approve` | Required (ADMIN) | Approve org document — updates org verification status |
| `POST` | `/admin/documents/{doc_id}/reject` | Required (ADMIN) | Reject org document with feedback |
| `GET` | `/admin/disputes` | Required (ADMIN) | List disputes |
| `POST` | `/admin/disputes/{dispute_id}/resolve` | Required (ADMIN) | Resolve a dispute with a verdict |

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
| `403` | Forbidden (wrong role or resource ownership) |
| `404` | Resource not found |
| `409` | Conflict (duplicate, already exists) |
| `422` | Pydantic validation error (request body schema mismatch) |

---

## Related

- [README.md](README.md) — quick start and project overview
- [ARCHITECTURE.md](ARCHITECTURE.md) — system design and data flow
- [DATABASE.md](DATABASE.md) — full table reference and state machines

---

*Last updated: 2026-04-10 — auto-generated by md-sync.*
