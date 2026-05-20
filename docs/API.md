# API.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** API Reference
- **Tags:** `documentation`, `api`, `backend`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-20


> Human-readable API reference. The authoritative interactive docs are at `http://localhost:8000/docs` (Swagger UI) and `http://localhost:8000/redoc`.

All endpoints are prefixed with `http://localhost:8000` in development. Protected routes require `Authorization: Bearer <access_token>` in the request header.

---

## Authentication — `/auth`"""""

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | — | Register a new user (researcher, org_member, staff, admin) |
| `POST` | `/auth/login` | — | Login — returns `access_token` + `refresh_token`; triggers MFA if enabled |
| `POST` | `/auth/login/2fa` | — | Submit MFA credential to complete login and receive tokens. For `TOTP`/`EMAIL` methods: body `{otp_code}`. For `SMS`/`WHATSAPP` methods: body `{firebase_token}`. For `FACE_ID`: body `{face_image}` (base64 JPEG) |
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
| `POST` | `/auth/enable-mfa/sms` | Required | Switch MFA method to SMS OTP (requires verified phone number) |
| `POST` | `/auth/enable-mfa/whatsapp` | Required | Switch MFA method to WhatsApp OTP (currently returns 400 — use SMS instead) |
| `POST` | `/auth/enable-mfa/face` | Required | Enable Face ID 2FA — requires an approved KYC selfie on file |
| `POST` | `/auth/disable-mfa` | Required | Disable MFA |
| `POST` | `/auth/send-mfa-code` | — | Send OTP via email before confirming login. For SMS/WhatsApp returns `{"message": "firebase", "phone_number": "..."}` — client should complete verification via Firebase SDK |
| `GET` | `/auth/face-mfa/selfie` | — | Return the KYC selfie as base64 for in-browser face comparison. Protected by MFA session token (`?session_token=`) |
| `POST` | `/auth/phone-verify/send` | Required | Initiate phone number verification. Returns `{"method": "firebase", "phone_number": "..."}` — client completes via Firebase SDK |
| `POST` | `/auth/phone-verify/check` | Required | Verify phone number using Firebase ID token `{firebase_token}`. Sets `user.phone_verified = true` |

---

## Users — `/users`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/users/me` | Required | Get current user profile (includes `user_id`, `phone_verified`, `abuse_score`, and `researcher.researcher_id` for researchers) |
| `PATCH` | `/users/me` | Required | Update profile fields |
| `GET` | `/users/me/skills-interests` | Required | Get researcher skills and interests |
| `PATCH` | `/users/me/skills-interests` | Required | Update skills, technology areas, and vulnerability preferences |
| `GET` | `/users/me/score` | Required (RESEARCHER) | Get current researcher's full scoring breakdown (reputation, accuracy, streak) |
| `POST` | `/users/me/documents` | Required | Upload verification document (type via query param `document_type`) |
| `GET` | `/users/me/documents` | Required | List own uploaded documents |
| `POST` | `/users/me/profile-picture` | Required | Upload profile picture |
| `POST` | `/users/me/certifications/upload` | Required (RESEARCHER) | Upload a certification file — returns `{ file_url }` |
| `GET` | `/users/leaderboard` | — | Public leaderboard of top researchers by reputation score |
| `GET` | `/users/researchers/top` | Required (ORG_MEMBER, ADMIN) | Anonymized leaderboard of researchers sorted by reputation (paginated) |
| `GET` | `/users/{user_id}/profile` | Required (ORG_MEMBER, ADMIN) | Get public profile of a specific user |

---

## Organizations — `/organizations`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/organizations` | Required (ORG_MEMBER) | Create a new organization |
| `GET` | `/organizations/my` | Required (ORG_MEMBER) | Get caller's organization, including `organization_id` |
| `GET` | `/organizations/stats` | Required (ORG_MEMBER) | Get org statistics (programs, reports, payouts, researchers) |
| `GET` | `/organizations/{org_id}` | Required | Get organization details |
| `PATCH` | `/organizations/{org_id}` | Required (ORG_MEMBER) | Update organization details |
| `PATCH` | `/organizations/{org_id}/onboarding` | Required (ORG_MEMBER) | Complete organization onboarding (legal info, billing, tax ID) |
| `POST` | `/organizations/{org_id}/verify-documents` | Required (ORG_MEMBER) | Upload org KYC/verification documents |
| `POST` | `/organizations/{org_id}/invite/email` | Required (ORG_MEMBER) | Invite team member by email (magic link) |
| `POST` | `/organizations/{org_id}/invite/code` | Required (ORG_MEMBER) | Generate a shareable hex invite code |
| `GET` | `/organizations/{org_id}/invitations` | Required (ORG_MEMBER) | List pending invitations |
| `DELETE` | `/organizations/{org_id}/invitations/{invitation_id}` | Required (ORG_MEMBER) | Revoke an invitation |
| `POST` | `/organizations/join` | Required | Join an org via invitation code `{ invitation_code }` |
| `GET` | `/organizations/{org_id}/members` | Required | List organization members |
| `DELETE` | `/organizations/{org_id}/members/{user_id}` | Required (ORG_MEMBER) | Remove a team member |
| `GET` | `/organizations/admin/pending-verification` | Required (ADMIN) | List orgs awaiting document verification |
| `POST` | `/organizations/admin/{org_id}/verify` | Required (ADMIN) | Approve or reject org verification |

---

## Programs — `/programs`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/programs` | — | List programs (PUBLISHED + PUBLIC for public/researchers; org's own programs for ORG_MEMBER; all for ADMIN) |
| `POST` | `/programs` | Required (ORG_MEMBER) | Create a new program (starts as DRAFT) |
| `GET` | `/programs/{program_id}` | — | Get program details including settings and reward config |
| `PATCH` | `/programs/{program_id}` | Required (ORG_MEMBER) | Update program details |
| `PATCH` | `/programs/{program_id}/status` | Required (ORG_MEMBER) | Transition program status (DRAFT→PUBLISHED→CLOSED→ARCHIVED); revokes VPN on CLOSED/ARCHIVED |
| `DELETE` | `/programs/{program_id}` | Required (ORG_MEMBER) | Archive or hard-delete a program |
| `POST` | `/programs/{program_id}/scope` | Required (ORG_MEMBER) | Add a scope entry |
| `GET` | `/programs/{program_id}/scope` | Required | Get program scope (active researchers, org members, and admins only) |
| `POST` | `/programs/{program_id}/invitations` | Required (ORG_MEMBER) | Send a direct program invitation to a researcher by email (PRIVATE programs only) |
| `GET` | `/programs/{program_id}/invitations` | Required (ORG_MEMBER) | List program invitations |

---

## Applications — `/applications`, `/programs/{id}/apply`, `/researcher/applications`, `/org/applications`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/programs/{program_id}/apply` | Required (RESEARCHER) | Apply to a program with an optional cover letter |
| `GET` | `/researcher/applications` | Required (RESEARCHER) | List own applications |
| `GET` | `/org/applications` | Required (ORG_MEMBER) | List all applications across every program owned by the calling org |
| `GET` | `/programs/{program_id}/applications` | Required (ORG_MEMBER) | List anonymized applications for a specific program |
| `POST` | `/programs/{program_id}/direct-invite` | Required (ORG_MEMBER) | Directly invite a researcher by ID to a PRIVATE program (creates application at SELECTED status) |
| `POST` | `/applications/{application_id}/select` | Required (ORG_MEMBER) | Select a researcher (3-way handshake step 1) |
| `POST` | `/applications/{application_id}/cancel-selection` | Required (ORG_MEMBER) | Rescind selection before researcher accepts; resets application to PENDING |
| `POST` | `/applications/{application_id}/accept` | Required (RESEARCHER) | Accept selection (step 2); returns NDA and program terms for review |
| `POST` | `/applications/{application_id}/reject` | Required (ORG_MEMBER, RESEARCHER) | Reject (org) or withdraw (researcher) an application |
| `POST` | `/applications/{application_id}/sign-nda` | Required (RESEARCHER) | Sign NDA — `{ agreed: true }` reveals identity and creates escrow invoice |
| `POST` | `/applications/{application_id}/cancel-escrow` | Required (ORG_MEMBER) | Cancel the escrow hold before paying; withdraws application |
| `GET` | `/applications/{application_id}/nda-details` | Required (RESEARCHER) | Get NDA document details for an ACCEPTED application |

---

## Reports — `/reports`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/reports` | Required (RESEARCHER) | Create a vulnerability report (may include multiple bugs; set `is_draft: true` to save as draft) |
| `GET` | `/reports` | Required | List reports (filtered by role: researcher sees own; org sees program reports; staff/admin see all) |
| `GET` | `/reports/{report_id}` | Required | Get full report with bugs, attachments, triage info, and researcher profile |
| `PATCH` | `/reports/{report_id}` | Required (RESEARCHER) | Edit report while in DRAFT or NEEDS_INFO status |
| `DELETE` | `/reports/{report_id}` | Required (RESEARCHER) | Delete a DRAFT report |
| `PATCH` | `/reports/{report_id}/org-review` | Required (ORG_MEMBER) | Org review decision on an accepted report (ACCEPT releases held payout; REJECT reopens the report for researcher edits and full re-triage) |
| `POST` | `/reports/{report_id}/request-edit` | Required (RESEARCHER) | Request admin permission to edit a locked report |
| `GET` | `/reports/{report_id}/comments` | Required | List comments (staff-only internal comments filtered by role) |
| `POST` | `/reports/{report_id}/attachments` | Required (RESEARCHER) | Upload a file attachment |
| `GET` | `/reports/{report_id}/attachments/{attachment_id}` | Required | Get attachment metadata and download URL |
| `GET` | `/reports/{report_id}/messages` | Required (RESEARCHER) | Get triage message thread for the researcher's own report |
| `POST` | `/reports/{report_id}/messages` | Required (RESEARCHER) | Send a reply in the triage message thread |

---

## Triage — `/triage`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/triage/queue` | Required (STAFF, ADMIN) | List reports pending triage with bug review progress and AI flags |
| `POST` | `/triage/{report_id}/bugs/{bug_id}/review` | Required (STAFF, ADMIN) | Review a single bug (ACCEPTED/REJECTED/DUPLICATE/NEEDS_INFO); accepted bugs now require `final_severity` and an exact `final_bounty_amount` within the program tier range |
| `POST` | `/triage/{report_id}/review` | Required (STAFF, ADMIN) | Finalize the entire report after all bugs are reviewed |
| `POST` | `/triage/{report_id}/set-severity` | Required (STAFF, ADMIN) | Override AI-suggested severity and CVSS score for a bug |
| `GET` | `/triage/{report_id}/similar` | Required (STAFF, ADMIN) | Get similar bugs detected by AI for each bug in the report |
| `GET` | `/triage/{report_id}/executive-summary` | Required (STAFF, ADMIN) | Generate a CISO-level executive summary for the report using NIM AI (cached) |
| `GET` | `/triage/{report_id}/messages` | Required (STAFF, ADMIN) | Get full triage ↔ researcher message thread |
| `POST` | `/triage/{report_id}/messages` | Required (STAFF, ADMIN) | Send a message to the researcher on a report |
| `POST` | `/triage/{report_id}/deploy-ai-verify` | Required (STAFF, ADMIN) | Submit an AI verification request for a specific bug (pending admin approval) |
| `GET` | `/triage/bugs/{bug_id}/remediation` | Required (STAFF, ADMIN) | Generate step-by-step remediation suggestions for a bug using NIM AI (cached) |
| `POST` | `/triage/bugs/{bug_id}/vpn-test` | Required (STAFF, ADMIN) | Trigger AI VPN analysis for a bug's endpoint |
| `GET` | `/triage/bugs/{bug_id}/ai-verification` | Required (STAFF, ADMIN) | Get AI verification result for a bug |
| `GET` | `/triage/team/members` | Required (STAFF, ADMIN) | List all triage staff with current load and stats |
| `PATCH` | `/triage/reports/{report_id}/assign` | Required (ADMIN) | (Re)assign a report to a specific triage staff member |
| `GET` | `/triage/my-stats` | Required (STAFF, ADMIN) | Return performance stats for the calling triage staff member |
| `GET` | `/triage/reports/{report_id}/vpn-activity` | Required (STAFF, ADMIN) | Get VPN sessions for the report's researcher in a ±2-hour window around submission |

---

## Payments — `/payments`

Payment and escrow endpoints for org members. After a researcher signs an NDA their status is `PENDING_ESCROW`; the org must fund escrow (`hold-escrow`) to move the researcher to ACTIVE. For accepted reports, the same final bounty invoice is funded first to unlock full report details, then only released to the researcher wallet after org confirmation or an admin ruling in the researcher's favor.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/payments/pending-escrows` | Required (ORG_MEMBER) | List researchers awaiting escrow funding |
| `POST` | `/payments/hold-escrow` | Required (ORG_MEMBER) | Fund escrow (Mastercard/Visa, Luhn-validated); flips researcher to ACTIVE and generates VPN credentials |
| `POST` | `/payments/down-payment` | Required (ORG_MEMBER) | Fund the current final bounty invoice for an accepted report; creates a HELD payment and unlocks the full report without paying the researcher yet |
| `POST` | `/payments/final-payment` | Required (ORG_MEMBER) | Release a funded invoice to the researcher wallet (legacy/manual path; normal flow is org confirmation on the report) |
| `GET` | `/payments/invoices/{invoice_id}` | Required (ORG_MEMBER, ADMIN) | Get invoice details |

---

## Wallet — `/wallet`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/wallet` | Required (RESEARCHER, ORG_MEMBER) | Get wallet balance and wallet metadata, including `wallet_id` (researchers: personal; org members: org escrow wallet) |
| `GET` | `/wallet/history` | Required (RESEARCHER, ORG_MEMBER) | Get wallet ledger transaction history |
| `POST` | `/wallet/withdraw` | Required (RESEARCHER) | Request a withdrawal (bank transfer or mobile wallet) |

---

## Chatbot Context — `/chatbot/context`

Static helper endpoints for the floating Cypher AI launcher. The frontend sends the latest click context here, the backend stores the latest global payload under a fixed key, forwards it to the external webhook, and exposes one fixed GET route to read the most recent click data.

Production public URL:

`https://www.cypherplatfrom.me/chatbot/context/latest`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/chatbot/context/click` | Required | Store the latest chatbot-launch click payload, then forward the same JSON body to the external chatbot webhook |
| `GET` | `/chatbot/context/latest` | — | Return the latest stored chatbot-launch payload from any user click via one static endpoint |

Expected click payload fields:

```json
{
  "user_id": "uuid-or-null",
  "researcher_id": "uuid-or-null",
  "organization_id": "uuid-or-null",
  "wallet_id": "uuid-or-null",
  "report_id": "uuid-or-null",
  "bug_id": "uuid-or-null",
  "user_type": "RESEARCHER-or-ORG_MEMBER",
  "source_route": "/researcher/dashboard",
  "clicked_at": "2026-05-20T12:34:56Z"
}
```

`GET /chatbot/context/latest` returns the last stored global record in this shape:

```json
{
  "has_data": true,
  "data": {
    "user_id": "uuid-or-null",
    "researcher_id": "uuid-or-null",
    "organization_id": "uuid-or-null",
    "wallet_id": "uuid-or-null",
    "report_id": "uuid-or-null",
    "bug_id": "uuid-or-null",
    "user_type": "RESEARCHER-or-ORG_MEMBER",
    "source_route": "/researcher/dashboard",
    "clicked_at": "2026-05-20T12:34:56Z"
  }
}
```

---

## KYC — `/kyc`

Researcher identity verification pipeline. Rate-limited to `KYC_MAX_SUBMISSIONS_PER_DAY` (default 3) per user per UTC day.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/kyc/verify` | Required (RESEARCHER) | Submit KYC — selfie as base64. Creates report (PROCESSING), enqueues Celery task |
| `GET` | `/kyc/me/status` | Required | Poll own KYC report status |
| `GET` | `/kyc/admin/queue` | Required (ADMIN) | List all KYC reports for admin review |
| `GET` | `/kyc/admin/{report_id}` | Required (ADMIN) | Get a single KYC report with full results and image URLs |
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

## Notifications — `/notifications`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/notifications/` | Required | Get current user's notifications with unread count |
| `PATCH` | `/notifications/{notification_id}/read` | Required | Mark a specific notification as read |
| `POST` | `/notifications/read-all` | Required | Mark all unread notifications as read |

---

## Testing / VPN — `/programs/{id}/testing`

Testing setup and VPN session management for active researchers in a program.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/programs/{program_id}/testing/setup` | Required (RESEARCHER, ORG_MEMBER, ADMIN) | Provision VPN credentials for active researchers; requires KYC for researchers |
| `GET` | `/programs/{program_id}/testing/credentials` | Required (RESEARCHER) | Get VPN credentials and WireGuard config; requires KYC |
| `POST` | `/programs/{program_id}/testing/confirm-mfa` | Required (RESEARCHER) | Confirm TOTP for VPN access `{ otp_code }` — sets `mfa_confirmed = true` |
| `POST` | `/programs/{program_id}/testing/compliance` | Required (RESEARCHER) | Submit device posture — returns Allow/Quarantine/Block decision |
| `POST` | `/programs/{program_id}/testing/session/connect` | Required (RESEARCHER) | Log VPN session connect event; runs anomaly detection |
| `POST` | `/programs/{program_id}/testing/session/disconnect` | Required (RESEARCHER) | Log VPN session disconnect; records bytes and duration |
| `GET` | `/programs/{program_id}/activity-summary` | Required (ORG_MEMBER, ADMIN) | Get anonymized daily activity heatmap for the program (last 14 days) |

---

## Admin — `/admin`

Admin-only endpoints. Require `user_type = ADMIN`.

### Users & Access

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/stats` | Required (ADMIN) | Platform-wide statistics |
| `GET` | `/admin/users` | Required (ADMIN) | List all users with filters (user_type, search, status) |
| `GET` | `/admin/users/high-risk` | Required (ADMIN) | List users with abuse score > 40, ordered by score descending |
| `GET` | `/admin/users/{user_id}/detail` | Required (ADMIN) | Get full user detail including KYC status and recent audit activity |
| `PATCH` | `/admin/users/{user_id}/status` | Required (ADMIN) | Activate or ban a user |
| `PATCH` | `/admin/users/{user_id}/abuse-score` | Required (ADMIN) | Manually adjust a user's abuse score by a delta |
| `PATCH` | `/admin/users/{user_id}/email` | Required (ADMIN) | Change a user's email address (triggers re-verification) |
| `POST` | `/admin/users/{user_id}/verify-email` | Required (ADMIN) | Manually mark a user's email as verified |
| `POST` | `/admin/users/{user_id}/send-password-reset` | Required (ADMIN) | Queue a password reset email for a user |
| `POST` | `/admin/users/{user_id}/disable-mfa` | Required (ADMIN) | Disable MFA for a user |
| `DELETE` | `/admin/users/{user_id}/kyc` | Required (ADMIN) | Remove all KYC data and reports for a user |
| `DELETE` | `/admin/users/{user_id}` | Required (ADMIN) | Soft-delete a user account |

### Documents & Organizations

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/documents` | Required (ADMIN) | List org verification documents (with AI analysis scores) |
| `PATCH` | `/admin/documents/{doc_id}` | Required (ADMIN) | Approve or reject a verification document |
| `GET` | `/admin/organizations` | Required (ADMIN) | List all organizations with filters |

### Reports & Triage

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/reports` | Required (ADMIN) | List all reports with filters (status, severity, search) |
| `PATCH` | `/admin/reports/{report_id}/status` | Required (ADMIN) | Override a report's status |
| `GET` | `/admin/edit-requests` | Required (ADMIN) | List researcher edit permission requests |
| `PATCH` | `/admin/edit-requests/{request_id}` | Required (ADMIN) | Approve or reject an edit permission request; unlocks report on approval |
| `GET` | `/admin/ai-verifications` | Required (ADMIN) | List AI verification requests pending approval |
| `PATCH` | `/admin/ai-verifications/{verification_id}` | Required (ADMIN) | Approve or reject an AI verification request |

### Finance & Disputes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/finance` | Required (ADMIN) | Financial overview — invoices, withdrawals, top orgs/researchers |
| `PATCH` | `/admin/withdrawals/{withdrawal_id}/status` | Required (ADMIN) | Approve or reject a pending withdrawal |
| `GET` | `/admin/disputes` | Required (ADMIN) | List disputes |
| `GET` | `/admin/audit-logs` | Required (ADMIN) | Access audit event log |
| `GET` | `/admin/analytics` | Required (ADMIN) | Detailed platform analytics (reports over time, severity distribution, KYC, program health) |

### Notifications

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/admin/notify` | Required (ADMIN) | Send a platform-wide notification to a target group |

### Staff Management (Super Admin only)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/staff` | Required (SUPER_ADMIN) | List all admin and staff accounts |
| `POST` | `/admin/staff` | Required (SUPER_ADMIN) | Create a new staff member account |

### Platform AI Controls (Super Admin only)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/platform/ai-status` | Required (SUPER_ADMIN) | Get current NVIDIA NIM AI enabled/disabled status |
| `POST` | `/admin/platform/ai-status` | Required (SUPER_ADMIN) | Enable or disable NVIDIA NIM AI analysis platform-wide |

---

## Admin VPN — `/admin/vpn`

VPN management endpoints for admin oversight of all researcher VPN sessions.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/vpn/rbac` | Required (ADMIN) | Get per-role allowed-IPs RBAC access matrix |
| `GET` | `/admin/vpn/sessions` | Required (ADMIN) | List VPN sessions with optional `?anomalies_only=true` filter |
| `GET` | `/admin/vpn/access-review` | Required (ADMIN) | Monthly access review — lists all VPN-provisioned accounts with stale-activity flags |
| `POST` | `/admin/vpn/revoke/{program_researcher_id}` | Required (ADMIN) | Manually deprovision VPN access for a researcher |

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
| `402` | Payment required (e.g. down payment gate not met) |
| `403` | Forbidden (wrong role or resource ownership) |
| `404` | Resource not found |
| `409` | Conflict (duplicate, already exists, terminal state) |
| `422` | Pydantic validation error (request body schema mismatch) |
| `429` | Rate limit exceeded |
| `503` | Service unavailable (Celery/Redis/external service down) |

---

## Related

- [README.md](README.md) — quick start and project overview
- [ARCHITECTURE.md](ARCHITECTURE.md) — system design and data flow
- [DATABASE.md](DATABASE.md) — full table reference and state machines

---

*Last updated: 2026-04-26*
