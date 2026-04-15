# API.md — Cypher Bug Bounty Platform

> Human-readable API reference. The authoritative interactive docs are at `http://localhost:8000/docs` (Swagger UI) and `http://localhost:8000/redoc`.

All endpoints are prefixed with `http://localhost:8000` in development. Protected routes require `Authorization: Bearer <access_token>` in the request header.

---

## Authentication — `/auth`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | — | Register a new user (researcher, org_member, staff, admin) |
| `POST` | `/auth/login` | — | Login — returns `access_token` + `refresh_token`; triggers MFA if enabled |
| `POST` | `/auth/login/2fa` | — | Submit MFA OTP to complete login and receive tokens. For `TOTP`/`EMAIL` methods: body `{otp_code}`. For `SMS`/`WHATSAPP` methods: body `{firebase_token}` (Firebase ID token from client-side Firebase SDK) |
| `POST` | `/auth/refresh` | — | Exchange a refresh token for a new access token |
| `POST` | `/auth/verify-email` | — | Confirm email with token sent on registration |
| `POST` | `/auth/resend-verification` | — | Re-send email verification link |
| `POST` | `/auth/forgot-password` | — | Send password reset link to email |
| `POST` | `/auth/reset-password` | — | Set a new password using a reset token |
| `POST` | `/auth/change-password` | Required | Change password while authenticated |
| `POST` | `/auth/logout` | Required | Invalidate refresh token |
| `POST` | `/auth/enable-mfa` | Required | Generate TOTP secret — returns QR code URI |
| `POST` | `/auth/confirm-mfa` | Required | Confirm TOTP setup with first OTP code |
| `POST` | `/auth/enable-mfa/email` | Required | Switch MFA method to email OTP |
| `POST` | `/auth/enable-mfa/sms` | Required | Switch MFA method to SMS OTP |
| `POST` | `/auth/enable-mfa/whatsapp` | Required | Switch MFA method to WhatsApp OTP |
| `POST` | `/auth/disable-mfa` | Required | Disable MFA |
| `POST` | `/auth/send-mfa-code` | — | Send OTP via email before confirming login. For SMS/WhatsApp returns `{"message": "firebase", "phone_number": "..."}` — client should complete verification via Firebase SDK |
| `POST` | `/auth/phone-verify/send` | Required | Initiate phone number verification. Returns `{"method": "firebase", "phone_number": "..."}` — client completes verification via Firebase SDK |
| `POST` | `/auth/phone-verify/check` | Required | Verify phone number using Firebase ID token `{firebase_token}`. Sets `user.phone_verified = true` |

---

## Users — `/users`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/users/me` | Required | Get current user profile (includes `phone_verified` field) |
| `PATCH` | `/users/me` | Required | Update profile fields |
| `GET` | `/users/me/skills-interests` | Required | Get researcher skills and interests |
| `PATCH` | `/users/me/skills-interests` | Required | Update skills, technology areas, and vulnerability preferences |
| `POST` | `/users/me/documents` | Required | Upload verification document (type via query param `document_type`) |
| `GET` | `/users/me/documents` | Required | List own uploaded documents |
| `POST` | `/users/me/profile-picture` | Required | Upload profile picture |
| `POST` | `/users/me/certifications/upload` | Required | Upload a certification file |
| `GET` | `/users/{user_id}/profile` | — | Get public profile of any user |
| `GET` | `/users/researchers/top` | — | Leaderboard of top researchers by reputation |

---

## Organizations — `/organizations`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/organizations` | Required (ORG_MEMBER) | Create a new organization |
| `GET` | `/organizations/my` | Required (ORG_MEMBER) | Get caller's organization |
| `GET` | `/organizations/{org_id}` | Required | Get organization details |
| `PATCH` | `/organizations/{org_id}` | Required (ORG_MEMBER) | Update organization details |
| `PATCH` | `/organizations/{org_id}/onboarding` | Required (ORG_MEMBER) | Complete organization onboarding (legal info, billing, tax ID) |
| `POST` | `/organizations/{org_id}/verify-documents` | Required (ORG_MEMBER) | Upload org KYC/verification documents |
| `POST` | `/organizations/{org_id}/invite/email` | Required (ORG_MEMBER) | Invite team member by email |
| `POST` | `/organizations/{org_id}/invite/code` | Required (ORG_MEMBER) | Generate a shareable hex invite code |
| `GET` | `/organizations/{org_id}/invitations` | Required (ORG_MEMBER) | List pending invitations |
| `DELETE` | `/organizations/{org_id}/invitations/{invitation_id}` | Required (ORG_MEMBER) | Revoke an invitation |
| `POST` | `/organizations/join` | Required | Join an org via invitation code `{ invitation_code }` |
| `GET` | `/organizations/{org_id}/members` | Required | List organization members |
| `DELETE` | `/organizations/{org_id}/members/{user_id}` | Required (ORG_MEMBER) | Remove a team member |
| `GET` | `/organizations/stats` | Required (ORG_MEMBER) | Get org statistics |
| `GET` | `/organizations/admin/pending-verification` | Required (ADMIN) | List orgs awaiting document verification |
| `POST` | `/organizations/admin/{org_id}/verify` | Required (ADMIN) | Approve or reject org verification |

---

## Programs — `/programs`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/programs` | — | List public programs (PUBLISHED + PUBLIC visibility) |
| `POST` | `/programs` | Required (ORG_MEMBER) | Create a new program (starts as DRAFT) |
| `GET` | `/programs/{program_id}` | — | Get program details |
| `PATCH` | `/programs/{program_id}` | Required (ORG_MEMBER) | Update program details |
| `PATCH` | `/programs/{program_id}/status` | Required (ORG_MEMBER) | Transition program status |
| `DELETE` | `/programs/{program_id}` | Required (ORG_MEMBER) | Close/archive a program |
| `POST` | `/programs/{program_id}/scope` | Required (ORG_MEMBER) | Add a scope entry |
| `GET` | `/programs/{program_id}/scope` | — | Get program scope |
| `POST` | `/programs/{program_id}/invitations` | Required (ORG_MEMBER) | Send a direct program invitation to a researcher |
| `GET` | `/programs/{program_id}/invitations` | Required (ORG_MEMBER) | List program invitations |
| `POST` | `/programs/{program_id}/direct-invite` | Required (ORG_MEMBER) | Directly invite a researcher by ID |

---

## Applications — `/applications`, `/programs/{id}/apply`, `/researcher/applications`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/programs/{program_id}/apply` | Required (RESEARCHER) | Apply to a program with an optional cover letter |
| `GET` | `/researcher/applications` | Required (RESEARCHER) | List own applications |
| `GET` | `/programs/{program_id}/applications` | Required (ORG_MEMBER) | List applications for a program |
| `POST` | `/applications/{application_id}/select` | Required (ORG_MEMBER) | Select a researcher (3-way handshake step 1) |
| `POST` | `/applications/{application_id}/accept` | Required (RESEARCHER) | Accept selection (step 2) |
| `POST` | `/applications/{application_id}/reject` | Required (ORG_MEMBER) | Reject an application |
| `POST` | `/applications/{application_id}/cancel-selection` | Required (ORG_MEMBER) | Rescind selection before researcher accepts |
| `POST` | `/applications/{application_id}/sign-nda` | Required (RESEARCHER) | Sign NDA — `{ agreed: true }` moves status toward ACTIVE |
| `GET` | `/applications/{application_id}/nda-details` | Required | Get NDA document details |

---

## Reports — `/reports`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/reports` | Required (RESEARCHER) | Create a vulnerability report (may include multiple bugs) |
| `GET` | `/reports` | Required | List reports (filtered by role: researcher sees own; org sees program reports) |
| `GET` | `/reports/{report_id}` | Required | Get full report with bugs and attachments |
| `PATCH` | `/reports/{report_id}` | Required (RESEARCHER) | Edit report while in DRAFT status |
| `PATCH` | `/reports/{report_id}/org-review` | Required (ORG_MEMBER) | Org review decision on an accepted report |
| `GET` | `/reports/{report_id}/comments` | Required | List comments (staff-only internal comments filtered by role) |
| `POST` | `/reports/{report_id}/attachments` | Required | Upload a file attachment |

---

## Triage — `/triage`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/triage/queue` | Required (STAFF) | List bugs pending triage decision |
| `POST` | `/triage/{report_id}/review` | Required (STAFF) | Submit triage decision (ACCEPTED/REJECTED/DUPLICATE/NEEDS_INFO) with comment |
| `POST` | `/triage/{report_id}/set-severity` | Required (STAFF) | Override AI-suggested severity |
| `GET` | `/triage/{report_id}/similar` | Required (STAFF) | Get similar bugs detected by AI |
| `GET` | `/triage/reports/{report_id}/vpn-activity` | Required (STAFF) | Get VPN session activity for the researcher who submitted this report |

---

## Payments — `/payments`

Payment and escrow endpoints for org members. After a researcher signs an NDA their status is `ACCEPTED`; the org must fund escrow (`hold-escrow`) to move the researcher to ACTIVE.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/payments/pending-escrows` | Required (ORG_MEMBER) | List researchers awaiting escrow funding |
| `POST` | `/payments/hold-escrow` | Required (ORG_MEMBER) | Fund escrow (Mastercard, Luhn-validated); flips researcher to ACTIVE and generates VPN credentials |
| `POST` | `/payments/down-payment` | Required (ORG_MEMBER) | Record 20% down payment on an accepted report; creates a HELD invoice |
| `POST` | `/payments/final-payment` | Required (ORG_MEMBER) | Release full bounty to researcher wallet for all confirmed bugs in an invoice |
| `GET` | `/payments/invoices/{invoice_id}` | Required (ORG_MEMBER or ADMIN) | Get invoice details |

---

## Wallet — `/wallet`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/wallet` | Required (RESEARCHER) | Get wallet balance |
| `GET` | `/wallet/history` | Required (RESEARCHER) | Get wallet ledger transaction history |
| `POST` | `/wallet/withdraw` | Required (RESEARCHER) | Request a withdrawal (bank transfer or mobile wallet) |

---

## KYC — `/kyc`

Researcher identity verification pipeline. Rate-limited to `KYC_MAX_SUBMISSIONS_PER_DAY` (default 3) per user per UTC day.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/kyc/verify` | Required (RESEARCHER) | Submit KYC — ID front, ID back, selfie as base64. Creates report (PROCESSING), enqueues Celery task |
| `GET` | `/kyc/me/status` | Required (RESEARCHER) | Poll own KYC report status |
| `GET` | `/kyc/admin/queue` | Required (ADMIN) | List all KYC reports for admin review |
| `GET` | `/kyc/admin/{report_id}` | Required (ADMIN) | Get a single KYC report with full results |
| `PATCH` | `/kyc/admin/{report_id}/review` | Required (ADMIN) | Approve or reject KYC with admin feedback |

---

## Reviews — `/reviews`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/reviews` | Required | Submit a review (1–5 stars) after a report interaction |
| `GET` | `/reviews/{target_id}` | — | Get reviews for a user or organization |
| `POST` | `/reviews/{review_id}/dispute` | Required | File a dispute against a review |

---

## Disputes — `/disputes`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `PATCH` | `/disputes/{dispute_id}/resolve` | Required (ADMIN) | Resolve a dispute with a verdict |

---

## Testing / VPN — `/programs/{id}/testing`

Testing setup and VPN session management for active researchers in a program.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/programs/{program_id}/testing/setup` | Required (RESEARCHER) | Provision VPN credentials for the researcher |
| `GET` | `/programs/{program_id}/testing/credentials` | Required (RESEARCHER) | Get VPN credentials |
| `POST` | `/programs/{program_id}/testing/confirm-mfa` | Required (RESEARCHER) | Confirm MFA for VPN access `{ otp_code }` |
| `POST` | `/programs/{program_id}/testing/compliance` | Required (RESEARCHER) | Submit device compliance posture |
| `POST` | `/programs/{program_id}/testing/session/connect` | Required (RESEARCHER) | Log VPN session connect event |
| `POST` | `/programs/{program_id}/testing/session/disconnect` | Required (RESEARCHER) | Log VPN session disconnect event |
| `GET` | `/programs/{program_id}/activity-summary` | Required (ORG_MEMBER) | Get program VPN/testing activity summary |

---

## Admin — `/admin`

Admin-only endpoints. Require `user_type = ADMIN`.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/stats` | Required (ADMIN) | Platform-wide statistics |
| `GET` | `/admin/users` | Required (ADMIN) | List all users with filters |
| `GET` | `/admin/documents` | Required (ADMIN) | List org verification documents (with AI analysis scores) |
| `PATCH` | `/admin/documents/{doc_id}` | Required (ADMIN) | Approve or reject a verification document |
| `GET` | `/admin/audit-logs` | Required (ADMIN) | Access audit event log |
| `GET` | `/admin/disputes` | Required (ADMIN) | List disputes |
| `GET` | `/admin/vpn/rbac` | Required (ADMIN) | Get RBAC access matrix for VPN sessions |
| `GET` | `/admin/vpn/sessions` | Required (ADMIN) | List VPN sessions with filters |
| `GET` | `/admin/vpn/access-review` | Required (ADMIN) | Access review report for VPN activity |

---

## Health

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/health` | — | Service health check — returns `{ "status": "ok", "version": "2.0.0" }` |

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
| `429` | Rate limit exceeded |

---

## Related

- [README.md](README.md) — quick start and project overview
- [ARCHITECTURE.md](ARCHITECTURE.md) — system design and data flow
- [DATABASE.md](DATABASE.md) — full table reference and state machines

---

*Last updated: 2026-04-15 — auto-generated by md-sync.*
