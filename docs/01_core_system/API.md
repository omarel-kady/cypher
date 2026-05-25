# API.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** API Reference
- **Tags:** `documentation`, `api`, `backend`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-23

> Human-readable API reference auto-generated from codebase.

## Static — `/static`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/static/{path}` |  |

---

## Uploads — `/uploads`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/uploads/{path}` |  |

---

## Auth — `/auth`

| Method | Path | Tags |
|--------|------|------|
| `POST` | `/auth/register` | Auth |
| `POST` | `/auth/resend-verification` | Auth |
| `POST` | `/auth/verify-email` | Auth |
| `POST` | `/auth/login` | Auth |
| `POST` | `/auth/login/2fa` | Auth |
| `POST` | `/auth/refresh` | Auth |
| `POST` | `/auth/logout` | Auth |
| `POST` | `/auth/heartbeat` | Auth |
| `POST` | `/auth/session-end` | Auth |
| `POST` | `/auth/forgot-password` | Auth |
| `POST` | `/auth/reset-password` | Auth |
| `POST` | `/auth/change-password` | Auth |
| `POST` | `/auth/enable-mfa` | Auth |
| `POST` | `/auth/confirm-mfa` | Auth |
| `POST` | `/auth/enable-mfa/email` | Auth |
| `POST` | `/auth/enable-mfa/sms` | Auth |
| `POST` | `/auth/disable-mfa` | Auth |
| `POST` | `/auth/send-mfa-code` | Auth |
| `POST` | `/auth/phone-verify/send` | Auth |
| `POST` | `/auth/phone-verify/check` | Auth |
| `POST` | `/auth/enable-mfa/face` | Auth |
| `GET` | `/auth/face-mfa/selfie` | Auth |

---

## Users — `/users`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/users/me` | Users |
| `PATCH` | `/users/me` | Users |
| `GET` | `/users/online` | Users |
| `PATCH` | `/users/me/settings` | Users |
| `GET` | `/users/me/skills-interests` | Users |
| `PATCH` | `/users/me/skills-interests` | Users |
| `POST` | `/users/me/documents` | Users |
| `GET` | `/users/me/documents` | Users |
| `POST` | `/users/me/profile-picture` | Users |
| `POST` | `/users/me/certifications/upload` | Users |
| `POST` | `/users/me/documents/{document_id}/retrigger` | Users |
| `GET` | `/users/researchers/top` | Users |
| `GET` | `/users/{user_id}/profile` | Users |
| `GET` | `/users/leaderboard` | Users |
| `GET` | `/users/me/score` | Users |
| `GET` | `/users/me/researcher-stats` | Users |
| `GET` | `/users/researchers/{researcher_id}/certifications` | Users |
| `GET` | `/users/researchers/{researcher_id}/public` | Users |
| `GET` | `/users/researchers/search` | Users |

---

## Organizations — `/organizations`

| Method | Path | Tags |
|--------|------|------|
| `POST` | `/organizations` | Organizations |
| `GET` | `/organizations/my` | Organizations |
| `GET` | `/organizations/stats` | Organizations |
| `GET` | `/organizations/{org_id}/dashboard-stats` | Organizations |
| `GET` | `/organizations/{org_id}` | Organizations |
| `PATCH` | `/organizations/{org_id}` | Organizations |
| `PATCH` | `/organizations/{org_id}/onboarding` | Organizations |
| `POST` | `/organizations/{org_id}/verify-documents` | Organizations |
| `POST` | `/organizations/{org_id}/submit-for-verification` | Organizations |
| `POST` | `/organizations/{org_id}/invite/email` | Organizations |
| `POST` | `/organizations/{org_id}/invite/code` | Organizations |
| `GET` | `/organizations/{org_id}/invitations` | Organizations |
| `DELETE` | `/organizations/{org_id}/invitations/{invitation_id}` | Organizations |
| `POST` | `/organizations/join` | Organizations |
| `GET` | `/organizations/{org_id}/members` | Organizations |
| `DELETE` | `/organizations/{org_id}/members/{member_user_id}` | Organizations |
| `GET` | `/organizations/admin/pending-verification` | Organizations |
| `POST` | `/organizations/admin/{org_id}/verify` | Organizations |
| `GET` | `/organizations/{org_id}/benchmark` | Organizations |

---

## Programs — `/programs`

| Method | Path | Tags |
|--------|------|------|
| `POST` | `/programs` | Programs |
| `GET` | `/programs` | Programs |
| `GET` | `/programs/templates` | Programs |
| `GET` | `/programs/recommended` | Programs |
| `GET` | `/programs/{program_id}` | Programs |
| `PATCH` | `/programs/{program_id}` | Programs |
| `DELETE` | `/programs/{program_id}` | Programs |
| `PATCH` | `/programs/{program_id}/status` | Programs |
| `POST` | `/programs/{program_id}/scope` | Programs |
| `GET` | `/programs/{program_id}/scope` | Programs |
| `POST` | `/programs/{program_id}/invitations` | Programs |
| `GET` | `/programs/{program_id}/invitations` | Programs |
| `GET` | `/programs/{program_id}/analytics` | Programs |
| `GET` | `/programs/{program_id}/hall-of-fame` | Programs |
| `GET` | `/programs/{program_id}/sla-compliance` | Programs |
| `POST` | `/programs/{program_id}/apply` | Applications |
| `GET` | `/programs/{program_id}/applications` | Applications |
| `POST` | `/programs/{program_id}/direct-invite` | Applications |
| `POST` | `/programs/{program_id}/testing/setup` | Testing |
| `GET` | `/programs/{program_id}/testing/credentials` | Testing |
| `GET` | `/programs/{program_id}/testing/config/download` | Testing |
| `POST` | `/programs/{program_id}/testing/confirm-mfa` | Testing |
| `POST` | `/programs/{program_id}/testing/compliance` | Testing |
| `POST` | `/programs/{program_id}/testing/session/connect` | Testing |
| `POST` | `/programs/{program_id}/testing/session/disconnect` | Testing |
| `GET` | `/programs/{program_id}/activity-summary` | Testing |

---

## Applications — `/applications`

| Method | Path | Tags |
|--------|------|------|
| `POST` | `/applications/{application_id}/select` | Applications |
| `POST` | `/applications/{application_id}/cancel-selection` | Applications |
| `POST` | `/applications/{application_id}/reject` | Applications |
| `POST` | `/applications/{application_id}/accept` | Applications |
| `POST` | `/applications/{application_id}/sign-nda` | Applications |
| `POST` | `/applications/{application_id}/cancel-escrow` | Applications |
| `GET` | `/applications/{application_id}/nda-details` | Applications |

---

## Org — `/org`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/org/applications` | Applications |

---

## Researcher — `/researcher`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/researcher/applications` | Applications |

---

## Reports — `/reports`

| Method | Path | Tags |
|--------|------|------|
| `POST` | `/reports` | Reports |
| `GET` | `/reports` | Reports |
| `GET` | `/reports/lookup/by-title` | Reports |
| `GET` | `/reports/{report_id}` | Reports |
| `PATCH` | `/reports/{report_id}` | Reports |
| `DELETE` | `/reports/{report_id}` | Reports |
| `POST` | `/reports/{report_id}/attachments` | Reports |
| `GET` | `/reports/{report_id}/attachments/{attachment_id}` | Reports |
| `PATCH` | `/reports/{report_id}/org-review` | Reports |
| `POST` | `/reports/{report_id}/request-edit` | Reports |
| `GET` | `/reports/{report_id}/messages` | Reports |
| `POST` | `/reports/{report_id}/messages` | Reports |
| `POST` | `/reports/{report_id}/request-disclosure` | Reports |
| `POST` | `/reports/{report_id}/approve-disclosure` | Reports |
| `POST` | `/reports/{report_id}/deny-disclosure` | Reports |
| `GET` | `/reports/{report_id}/similar` | Reports |
| `GET` | `/reports/{report_id}/export/pdf` | Reports |
| `POST` | `/reports/check-duplicate` | Reports |
| `POST` | `/reports/{report_id}/calculate-quality` | Reports |
| `GET` | `/reports/{report_id}/comments/stream` | SSE |
| `POST` | `/reports/{report_id}/invite-collaborator` | Collaborators |
| `POST` | `/reports/{report_id}/collaborators/{collaborator_id}/accept` | Collaborators |
| `POST` | `/reports/{report_id}/collaborators/{collaborator_id}/decline` | Collaborators |
| `GET` | `/reports/{report_id}/collaborators` | Collaborators |
| `PATCH` | `/reports/{report_id}/bounty-split` | Collaborators |

---

## Triage — `/triage`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/triage/queue` | Triage |
| `GET` | `/triage/finished-reports` | Triage |
| `POST` | `/triage/{report_id}/bugs/{bug_id}/review` | Triage |
| `POST` | `/triage/{report_id}/review` | Triage |
| `POST` | `/triage/{report_id}/set-severity` | Triage |
| `GET` | `/triage/{report_id}/similar` | Triage |
| `GET` | `/triage/bugs/{bug_id}/ai-verification` | Triage |
| `POST` | `/triage/{report_id}/deploy-ai-verify` | Triage |
| `POST` | `/triage/bugs/{bug_id}/vpn-test` | Triage |
| `GET` | `/triage/team/members` | Triage |
| `PATCH` | `/triage/reports/{report_id}/assign` | Triage |
| `GET` | `/triage/dashboard-stats` | Triage |
| `GET` | `/triage/my-stats` | Triage |
| `GET` | `/triage/{report_id}/messages` | Triage |
| `POST` | `/triage/{report_id}/messages` | Triage |
| `GET` | `/triage/{report_id}/ai-status` | Triage |
| `POST` | `/triage/{report_id}/re-analyze` | Triage |
| `GET` | `/triage/{report_id}/executive-summary` | Triage |
| `GET` | `/triage/bugs/{bug_id}/remediation` | Triage |
| `POST` | `/triage/{report_id}/notes` | Triage |
| `GET` | `/triage/{report_id}/notes` | Triage |
| `POST` | `/triage/{report_id}/escalate` | Triage |
| `GET` | `/triage/reports/{report_id}/vpn-activity` | Testing |

---

## Payments — `/payments`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/payments/pending-escrows` | Payments |
| `GET` | `/payments/report-invoices` | Payments |
| `POST` | `/payments/down-payment` | Payments |
| `POST` | `/payments/hold-escrow` | Payments |
| `POST` | `/payments/final-payment` | Payments |
| `GET` | `/payments/invoices/{invoice_id}` | Payments |

---

## Wallet — `/wallet`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/wallet` | Wallet |
| `GET` | `/wallet/history` | Wallet |
| `POST` | `/wallet/withdraw` | Wallet |

---

## Reviews — `/reviews`

| Method | Path | Tags |
|--------|------|------|
| `POST` | `/reviews` | Reviews & Disputes |
| `GET` | `/reviews/{target_id}` | Reviews & Disputes |
| `POST` | `/reviews/{review_id}/dispute` | Reviews & Disputes |

---

## Disputes — `/disputes`

| Method | Path | Tags |
|--------|------|------|
| `PATCH` | `/disputes/{dispute_id}/resolve` | Reviews & Disputes |

---

## Admin — `/admin`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/admin/vpn/rbac` | Testing |
| `GET` | `/admin/vpn/sessions` | Testing |
| `GET` | `/admin/vpn/access-review` | Testing |
| `POST` | `/admin/vpn/revoke/{program_researcher_id}` | Testing |
| `GET` | `/admin/stats` | Admin |
| `GET` | `/admin/documents` | Admin |
| `PATCH` | `/admin/documents/{document_id}` | Admin |
| `GET` | `/admin/users` | Admin |
| `PATCH` | `/admin/users/{user_id}/status` | Admin |
| `GET` | `/admin/audit-logs` | Admin |
| `GET` | `/admin/disputes` | Admin |
| `GET` | `/admin/analytics` | Admin |
| `GET` | `/admin/reports` | Admin |
| `PATCH` | `/admin/reports/{report_id}/status` | Admin |
| `GET` | `/admin/organizations` | Admin |
| `GET` | `/admin/finance` | Admin |
| `PATCH` | `/admin/withdrawals/{withdrawal_id}/status` | Admin |
| `GET` | `/admin/users/high-risk` | Admin |
| `PATCH` | `/admin/users/{user_id}/abuse-score` | Admin |
| `GET` | `/admin/abuse-scores` | Admin |
| `POST` | `/admin/users/{user_id}/ban` | Admin |
| `POST` | `/admin/users/{user_id}/unban` | Admin |
| `POST` | `/admin/users/{user_id}/suspend` | Admin |
| `POST` | `/admin/notify` | Admin |
| `GET` | `/admin/edit-requests` | Admin |
| `PATCH` | `/admin/edit-requests/{request_id}` | Admin |
| `GET` | `/admin/ai-verifications` | Admin |
| `PATCH` | `/admin/ai-verifications/{verification_id}` | Admin |
| `GET` | `/admin/users/{user_id}/detail` | Admin |
| `POST` | `/admin/users/{user_id}/send-password-reset` | Admin |
| `POST` | `/admin/users/{user_id}/verify-email` | Admin |
| `PATCH` | `/admin/users/{user_id}/email` | Admin |
| `POST` | `/admin/users/{user_id}/disable-mfa` | Admin |
| `DELETE` | `/admin/users/{user_id}/kyc` | Admin |
| `DELETE` | `/admin/users/{user_id}` | Admin |
| `POST` | `/admin/users/{user_id}/hard-delete` | Admin |
| `GET` | `/admin/staff` | Admin |
| `POST` | `/admin/staff` | Admin |
| `GET` | `/admin/platform/ai-status` | Admin |
| `POST` | `/admin/platform/ai-status` | Admin |
| `GET` | `/admin/platform/ai-features` | Admin |
| `POST` | `/admin/platform/ai-features` | Admin |
| `GET` | `/admin/platform/ai-metrics` | Admin |
| `GET` | `/admin/rate-limits` | Admin |
| `GET` | `/admin/benchmarks` | Admin |
| `GET` | `/admin/vpn/provisioning` | VPN |
| `POST` | `/admin/vpn/provisioning/{request_id}/approve` | VPN |
| `POST` | `/admin/vpn/provisioning/{request_id}/reject` | VPN |
| `POST` | `/admin/vpn/terminate` | VPN |
| `GET` | `/admin/vpn/billing` | VPN |
| `GET` | `/admin/vpn/sessions/{session_id}` | VPN |
| `GET` | `/admin/vpn/health` | VPN |
| `POST` | `/admin/vpn/revoke` | VPN |

---

## Vpn — `/vpn`

| Method | Path | Tags |
|--------|------|------|
| `POST` | `/vpn/credentials` | VPN |
| `GET` | `/vpn/credentials` | VPN |
| `PATCH` | `/vpn/credentials/{credential_id}/revoke` | VPN |
| `POST` | `/vpn/provision` | VPN |
| `GET` | `/vpn/provision` | VPN |
| `GET` | `/vpn/sessions` | VPN |
| `GET` | `/vpn/my-access` | VPN |
| `POST` | `/vpn/setup` | VPN |
| `POST` | `/vpn/mfa/confirm` | VPN |
| `POST` | `/vpn/compliance` | VPN |
| `POST` | `/vpn/credentials/{credential_id}/view` | VPN |
| `POST` | `/vpn/credentials/{credential_id}/download` | VPN |
| `POST` | `/vpn/connect` | VPN |
| `POST` | `/vpn/disconnect` | VPN |
| `GET` | `/vpn/credentials/{credential_id}/qr` | VPN |

---

## Kyc — `/kyc`

| Method | Path | Tags |
|--------|------|------|
| `POST` | `/kyc/verify` | KYC |
| `GET` | `/kyc/me/status` | KYC |
| `GET` | `/kyc/admin/queue` | KYC |
| `GET` | `/kyc/admin/{report_id}` | KYC |
| `POST` | `/kyc/admin/{report_id}/review` | KYC |
| `PATCH` | `/kyc/admin/{report_id}/review` | KYC |
| `POST` | `/kyc/admin/bulk-review` | KYC |
| `GET` | `/kyc/admin/export` | KYC |
| `GET` | `/kyc/health/ai` | KYC |
| `POST` | `/kyc/reports/{report_id}/retrigger` | KYC |

---

## Notifications — `/notifications`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/notifications/` | Notifications |
| `PATCH` | `/notifications/{notification_id}/read` | Notifications |
| `POST` | `/notifications/read-all` | Notifications |
| `GET` | `/notifications/stream` | SSE |

---

## Stream — `/stream`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/stream` | SSE |

---

## Intelligence — `/intelligence`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/intelligence/trends` | Intelligence |

---

## Webhooks — `/webhooks`

| Method | Path | Tags |
|--------|------|------|
| `POST` | `/webhooks/email-inbound` | Webhooks |

---

## Chatbot — `/chatbot`

| Method | Path | Tags |
|--------|------|------|
| `POST` | `/chatbot/context/session` | Chatbot |
| `GET` | `/chatbot/context/session/{chat_session_id}` | Chatbot |
| `POST` | `/chatbot/context/click` | Chatbot |
| `GET` | `/chatbot/context/latest` | Chatbot |

---

## Management — `/management`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/management/teams` | Management |
| `POST` | `/management/teams` | Management |
| `PATCH` | `/management/teams/{team_id}` | Management |
| `DELETE` | `/management/teams/{team_id}` | Management |
| `GET` | `/management/staff` | Management |
| `PATCH` | `/management/staff/{staff_id}/hierarchy` | Management |
| `PATCH` | `/management/members/{staff_id}/permissions` | Management |
| `GET` | `/management/teams/{team_id}/performance` | Management |
| `GET` | `/management/audit-logs` | Management |

---

## Demo — `/demo`

| Method | Path | Tags |
|--------|------|------|
| `POST` | `/demo/analyze` | Demo |

---

## Health — `/health`

| Method | Path | Tags |
|--------|------|------|
| `GET` | `/health` |  |

---

