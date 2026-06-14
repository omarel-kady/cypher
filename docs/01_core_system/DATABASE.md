# DATABASE.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Architecture & System
- **Tags:** `documentation`, `database`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-06-14


## 1. Overview

- **Engine**: PostgreSQL
- **ORM**: SQLAlchemy 2.0 (declarative base)
- **Migrations**: Alembic — all schema changes go through migration scripts, never manual ALTER TABLE
- **Driver**: psycopg2-binary
- **Connection**: configured via `DATABASE_URL` environment variable
- **Transactions**: managed by SQLAlchemy sessions; services own commit/rollback

---

## 2. Design Decisions

- **UUIDs**: All primary keys use the `UUIDType` TypeDecorator from `uuid_helpers.py`. On PostgreSQL this maps to the native `uuid` type; `bin_to_uuid()` is a pass-through. Always use `UUIDType` for PK/FK columns and `bin_to_uuid()` when returning IDs in Pydantic schemas.
- **Double-entry ledger**: All financial movements are recorded as `ledger_entry` rows (CREDIT + DEBIT pairs). Wallet balances are derived from ledger sums, not stored directly.
- **Soft deletes**: Not universally applied; hard deletes are used for most resources. Audit log captures the old state before deletion.
- **Audit trail**: `audit_log` table records every sensitive mutation with `user_id`, `action`, `ip_address`, `old_payload`, `new_payload`, `timestamp`.
- **State machines**: Several tables have a `status` column that follows a strict allowed transition graph (documented below). Transitions enforced in service layer.
- **Encrypted fields**: Sensitive columns (e.g., report account credentials, NDA files) stored encrypted via AES-256 (`cryptography` library). Decryption happens in the service layer, never in models.

---

## 3. Table Reference

### Identity & User Management

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `user` | Core user entity | `user_id` (uuid PK), `email`, `password_hash`, `full_name`, `username`, `phone_number`, `user_type` (RESEARCHER/ORG_MEMBER/STAFF/ADMIN), `is_verified`, `is_active`, `mfa_enabled`, `mfa_method` (TOTP/EMAIL/SMS/FACE_ID), `totp_secret`, `email_otp_code`, `email_otp_expires_at`, `phone_otp_code`, `phone_otp_expires_at`, `phone_verified`, `mfa_otp_attempts`, `mfa_otp_locked_until`, `notification_preference` (EMAIL/SMS/BOTH/NONE), `abuse_score`, `last_login`, `created_at`, `updated_at`, `deleted_at` |
| `researcher` | Researcher profile | `researcher_id` (PK), `user_id` (FK→user), `bio`, `country`, `profile_pic_url`, `expertise_area`, `hacking_activity_frequency`, `experience_level`, `opportunity_types` (JSON), `skills_json` (JSON), `skills_bio` (text), `technology_skills` (JSON), `asset_types` (JSON), `vulnerability_types` (JSON), `certifications` (JSON), `reputation_score`, `total_earnings`, `date_of_birth`, `nationality`, `kyc_address`, `id_number` (encrypted), `onboarding_completed`, `open_to_collaboration` |
| `staff` | Staff members | `staff_id` (PK), `user_id` (FK→user), `staff_type` (TRIAGE/SUPPORT/MODERATOR), `hire_date`, `is_active`, `current_load`, `total_reviewed` |
| `admin` | Admin accounts | `admin_id` (PK), `user_id` (FK→user), `admin_level` (SUPER_ADMIN/ADMIN/MODERATOR) |

**Relationships**: `user` is the root entity. `researcher`, `staff`, `admin` each have a 1:1 FK to `user.user_id` based on `user_type`.

**Note on `mfa_method`**: The `FACE_ID` value was added after initial schema creation via migration `c1d2e3f4a5b6`. The upgrade is guarded against duplicate values to allow safe re-runs.

**Note on KYC status**: There is no `kyc_status` column on the `user` table. A researcher's KYC status is derived at runtime from the most recent `kyc_verification_report.overall_status` row for that user.

---

### Organizations

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `organization` | Company running bounty programs | `organization_id` (PK), `owner_id` (FK→user), `name`, `description`, `website`, `industry`, `country`, `verified_status` (PENDING/SUBMITTED/VERIFIED/REJECTED), `reputation_score`, `onboarding_completed`, `legal_company_name`, `billing_contact_email`, `tax_id`, `logo_url`, `registration_number` (encrypted), `registered_address`, `legal_representative_name` |
| `organization_member` | Users belonging to an org | `member_id` (int PK), `organization_id` (FK→organization), `user_id` (FK→user), `is_owner` (bool), `is_active`, `joined_at` |
| `org_invitation` | Pending org membership invites | `invitation_id` (PK), `organization_id` (FK→organization), `recipient_email`, `hex_code` (unique), `token` (unique), `role_assigned`, `status` (PENDING/ACCEPTED/EXPIRED/REVOKED), `expires_at`, `created_by` (FK→user) |

---

### Programs

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `program` | Bug bounty program | `program_id` (PK), `organization_id` (FK→organization), `title`, `description`, `program_type` (string, default `"WEB"`), `tags` (JSON), `start_date`, `end_date`, `status` (DRAFT/PUBLISHED/CLOSED/ARCHIVED), `visibility` (PUBLIC/PRIVATE), `created_at`, `updated_at` |
| `program_setting` | Program-level policy flags | `setting_id` (PK), `program_id` (FK→program, unique), `reward_range`, `disclosure_policy`, `testing_limitation`, `allow_duplicates`, `allow_public_disclosure` |
| `program_reward_config` | Tiered bounty ranges | `config_id` (PK), `program_id` (FK→program, unique), `low_bounty_min`, `low_bounty_max`, `medium_bounty_min`, `medium_bounty_max`, `high_bounty_min`, `high_bounty_max`, `critical_bounty_min`, `critical_bounty_max` |
| `scope` | In/out-of-scope assets | `scope_id` (PK), `program_id` (FK→program), `asset_identifier`, `instruction_notes`, `is_in_scope` |
| `program_invitation` | Direct researcher invitations | `invitation_id` (PK), `program_id`, `invited_researcher_id` (FK→researcher, nullable), `invited_email`, `invitation_token` (unique), `status` (PENDING/ACCEPTED/EXPIRED/REVOKED), `expires_at` |

---

### Applications & Participation

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `application` | Researcher program application | `application_id` (PK), `program_id` (FK→program), `researcher_id` (FK→researcher), `cover_letter`, `status` (PENDING/SELECTED/ACCEPTED/REJECTED/WITHDRAWN), `created_at`, `reviewed_at`, `reviewed_by_user_id` (FK→user), `notes` |
| `program_researcher` | Active program participants | `program_researcher_id` (PK), `program_id`, `researcher_id`, `joined_at`, `status` (PENDING/PENDING_ESCROW/ACTIVE/COMPLETED/SUSPENDED), `nda_status` (NOT_SENT/SENT/SIGNED/DECLINED), `nda_file_path`, `nda_signed_at`, `vpn_username`, `assigned_ip_address`, `vpn_password`, `testing_totp_secret`, `mfa_confirmed`, `identity_revealed`, `signer_ip`, `document_hash` |

**Note**: `program_researcher` is created when a researcher accepts selection. It stores cypher-managed VPN access fields; org-managed credentials are stored in `vpn_credential`. Status becomes `ACTIVE` after NDA is signed and escrow is funded.

---

### Reports & Bugs

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `vulnerability_report` | Report container | `report_id` (PK), `researcher_id` (FK→researcher), `program_id` (FK→program), `title`, `overview`, `total_bugs_submitted`, `account_details` (AES-256 encrypted, LargeBinary), `is_locked`, `assigned_staff_id` (FK→staff, nullable), `retriage_round`, `latest_org_feedback`, `status` (DRAFT/SUBMITTED/IN_REVIEW/NEEDS_INFO/ACCEPTED/REJECTED/RESOLVED/DISPUTED), `created_at`, `submitted_at`, `updated_at` |
| `bug` | Individual vulnerability | `bug_id` (PK), `report_id` (FK→vulnerability_report), `bug_title`, `bug_type`, `bug_summary`, `bug_description`, `asset_domain`, `asset_identifier`, `affected_component`, `vulnerable_parameter`, `reproduction_steps`, `poc_details`, `impact`, `recommendation`, `endpoint_url`, `cwe_type`, `reported_severity` (NONE/LOW/MEDIUM/HIGH/CRITICAL), `final_severity`, `final_cvss_score`, `final_bounty_amount`, `status` (NEW/IN_REVIEW/CONFIRMED/FIXED/WONT_FIX/DUPLICATE), `contributed_to_training`, `created_at`, `finalized_at` |
| `attachment` | Report file uploads | `attachment_id` (PK), `report_id` (FK→vulnerability_report), `file_name`, `file_path`, `file_size`, `file_type`, `uploaded_at` |
| `report_comment` | Comments on reports | `comment_id` (PK), `report_id` (FK→vulnerability_report), `triage_team_id` (FK→triage_team, nullable), `comment_text`, `audience` (PUBLIC/INTERNAL), `created_at` |

---

### Triage & Analysis

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `triage` | AI analysis + staff decision per bug | `triage_id` (PK), `bug_id` (FK→bug, unique), `triage_team_id` (FK→triage_team, nullable), `ai_similarity` (float), `ai_cvss`, `ai_severity` (NONE/LOW/MEDIUM/HIGH/CRITICAL), `ai_summary`, `ml_severity`, `ml_confidence` (float), `ml_reasoning` (text), `nim_severity`, `nim_cvss`, `nim_reasoning` (text), `consensus_source` (RULE/ML/NIM/DEFAULT), `triage_comment`, `triage_decision` (ACCEPTED/REJECTED/DUPLICATE/NEEDS_INFO), `similar_bug_ids` (JSON), `review_status` (PENDING/COMPLETED), `reviewed_at`, `created_at` |
| `ml_feedback` | Staff severity override log for continuous learning | `feedback_id` (PK), `bug_id` (FK→bug), `ai_severity` (str), `ai_confidence` (float), `consensus_source` (str), `staff_severity` (str), `override_reason` (text, nullable), `staff_id` (FK→user), `created_at` |
| `triage_team` | Team groupings | `triage_team_id` (PK), `team_name` |
| `similar_bug` | Duplicate/similar bug links | `id` (uuid PK), `triage_id` (FK→triage), `similar_bug_id` (FK→bug), `similarity_score` (float), `created_at` |
| `triage_message` | Real-time messaging between triage staff and researchers on a report | `message_id` (uuid PK), `report_id` (FK→vulnerability_report, indexed), `sender_id` (FK→user), `content` (text), `is_from_triage` (bool), `is_read` (bool), `created_at` |
| `edit_permission_request` | Researcher requests to edit a locked report | `request_id` (PK), `report_id` (FK→vulnerability_report), `researcher_id` (FK→researcher), `status` (PENDING/APPROVED/REJECTED), `reason`, `admin_note`, `reviewed_by` (FK→user), `created_at`, `reviewed_at` |
| `cypher_ai_verification` | Admin-gated AI re-verification run on a bug | `verification_id` (PK), `bug_id` (FK→bug), `requested_by_staff_id` (FK→user), `approved_by_admin_id` (FK→user, nullable), `status` (PENDING_ADMIN_APPROVAL/APPROVED/RUNNING/COMPLETED/FAILED/REJECTED), `result` (VERIFIED/FAILED/ERROR, nullable), `result_response_snippet`, `error_message`, `created_at`, `approved_at`, `completed_at` |
| `internal_team` | Internal staff departments | `internal_team_id` (PK), `team_name`, `department` |

---

### Finance

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `wallet` | Balance ledger per entity | `wallet_id` (PK), `user_id` (FK→user, nullable), `organization_id` (FK→organization, nullable), `current_balance` (DECIMAL 15,2), `currency_code` (FK→currency), `last_updated_at`, `is_active` |
| `ledger_entry` | Double-entry transaction log | `ledger_id` (PK), `wallet_id` (FK→wallet), `entry_type` (CREDIT/DEBIT), `amount`, `reference_type` (BOUNTY_PAYOUT/WITHDRAWAL/PLATFORM_FEE/DEPOSIT), `reference_id`, `balance_after`, `created_at` |
| `invoice` | Aggregated billing per report/program | `invoice_id` (PK), `organization_id`, `program_id`, `researcher_id` (FK→researcher, nullable), `report_id` (FK→vulnerability_report, nullable), `total_bug_count`, `accepted_bug_count`, `total_bounty_amount`, `researcher_bounty_amount`, `currency`, `status` (DRAFT/SENT/PAID/OVERDUE/CANCELLED). For accepted reports, triage prepares a DRAFT final-bounty invoice; org funding moves it to the unlock/held state; payout release later marks it PAID. |
| `payment` | Payment records | `payment_id` (PK), `invoice_id` (FK→invoice), `amount`, `currency`, `payment_method` (CREDIT_CARD/BANK_TRANSFER/IBAN), `card_type` (VISA/MASTERCARD/AMEX), `status` (PENDING/HELD/COMPLETED/FAILED/REFUNDED), `transaction_reference`, `created_at`, `due_date`. `HELD` means the org funded the invoice and unlocked the full report, but the researcher wallet is still untouched. |
| `bounty_payout` | Per-bug bounty allocation | `payout_id` (PK), `bug_id` (FK→bug), `invoice_id`, `researcher_id`, `researcher_amount`, `platform_fee`, `currency`, `created_at` |
| `withdrawal` | Researcher withdrawal requests | `withdrawal_id` (PK), `wallet_id` (FK→wallet), `amount`, `currency`, `method` (BANK_TRANSFER/MOBILE_WALLET), `account_details` (encrypted JSON text), `status` (PENDING/PROCESSING/COMPLETED/FAILED/CANCELLED), `created_at`, `processed_at` |
| `currency` | Currency reference | `currency_code` (PK, e.g. USD), `name`, `symbol` |

---

### Notifications

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `notification` | In-app user notifications | `notification_id` (PK), `user_id` (FK→user, CASCADE DELETE), `title`, `message`, `notification_type` (SYSTEM/ALERT/ACTION_REQUIRED/MESSAGE), `is_read`, `created_at` |

---

### Reviews & Disputes

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `review` | Ratings/reviews | `review_id` (PK), `report_id` (FK→vulnerability_report), `reviewer_user_id` (FK→user), `rating` (1-5), `comment`, `review_type` (RESEARCHER_REVIEWED/ORGANIZATION_REVIEWED), `created_at`, `is_disputed`, `dispute_resolved` |
| `dispute` | Escalation records | `dispute_id` (PK), `created_by_user_id` (FK→user), `report_id` (FK→vulnerability_report, nullable), `review_id` (FK→review, nullable), `reason`, `status` (PENDING/UNDER_REVIEW/RESOLVED/CLOSED), `admin_verdict` (RESOLVED_RESEARCHER/RESOLVED_ORGANIZATION/CLOSED), `resolution_note`, `resolved_by_admin_id` (FK→admin), `resolved_at` |

---

### Security & Audit

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `audit_log` | Event audit trail | `log_id` (uuid PK), `user_id` (FK→user, nullable), `action`, `target_entity`, `target_entity_id`, `ip_address`, `user_agent`, `old_payload` (JSON), `new_payload` (JSON), `timestamp` |
| `rate_limit` | Per-action rate tracking | `user_id` (FK→user, PK), `action_type` (PK), `attempt_count`, `last_attempt` |
| `abuse_score` | User abuse tracking | `user_id` (FK→user, PK), `score`, `reason`, `updated_at` |
| `vpn_session_log` | Full VPN session audit trail per tunnel connection | `session_id` (PK), `user_id` (FK→user), `program_researcher_id` (FK→program_researcher, nullable), `vpn_username`, `source_ip`, `assigned_vpn_ip`, `connected_at`, `disconnected_at`, `duration_seconds`, `bytes_transferred`, `anomaly_flags` (JSON), `mfa_verified`, `compliance_status` |
| `vpn_device_compliance` | Most-recent device posture check per researcher×program | `compliance_id` (PK), `user_id` (FK→user), `program_researcher_id` (FK→program_researcher, nullable), `compliant`, `failed_checks` (JSON), `remediation`, `raw_posture` (JSON), `evaluated_at`, `os_name`, `client_version` |
| `verification_document` | KYC docs for orgs | `document_id` (PK), `user_id` (FK→user), `file_path`, `document_type` (PASSPORT/NATIONAL_ID/BUSINESS_REG/OTHER), `verification_status` (PENDING/APPROVED/REJECTED), `verified_by_user_id` (FK→user), `verified_at` (renamed from `submitted_at`), `admin_feedback`, `user_description`, `ai_analysis_score` (GOOD/MODERATE/BAD), `ai_analysis_feedback`, `capture_method` (FILE_UPLOAD/GUIDED_CAMERA), `kyc_report_id` (FK→kyc_verification_report) |

### Researcher KYC Identity Verification

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `kyc_verification_report` | Researcher identity KYC | `report_id` (PK), `user_id` (FK→user, indexed), `id_front_path`, `id_back_path`, `selfie_path`, `id_front_b64` (text — base64 for remote Celery worker), `id_back_b64` (text — base64 for remote Celery worker), `ocr_extracted_data` (JSON), `face_match_confidence` (float 0–100), `validation_results` (JSON), `overall_status` (PROCESSING/PENDING_ADMIN_REVIEW/APPROVED/REJECTED), `submitted_at`, `reviewed_at`, `reviewed_by_user_id` (FK→user), `admin_feedback`, `admin_override_reason` |

---

## 4. State Machines

### `program.status`
```
DRAFT → PUBLISHED → CLOSED → ARCHIVED
         ↑_____|  (can reopen)
```

### `application.status`
```
PENDING → SELECTED → ACCEPTED
       → REJECTED
PENDING → WITHDRAWN  (researcher withdraws before selection)
SELECTED → WITHDRAWN (researcher declines selection)
```

### `program_researcher.status`
```
PENDING → PENDING_ESCROW (NDA signed) → ACTIVE (escrow funded) → COMPLETED
                                                                → SUSPENDED
```

### `program_researcher.nda_status`
```
NOT_SENT → SENT → SIGNED
                → DECLINED
```

### `vulnerability_report.status`
```
DRAFT → SUBMITTED → IN_REVIEW → ACCEPTED → RESOLVED
                              → REJECTED
                              → DISPUTED
                              → NEEDS_INFO
```

### `triage.review_status` / `triage.triage_decision`
```
review_status: PENDING → COMPLETED
triage_decision (nullable): → ACCEPTED | REJECTED | DUPLICATE | NEEDS_INFO
```

### `cypher_ai_verification.status`
```
PENDING_ADMIN_APPROVAL → APPROVED → RUNNING → COMPLETED
                                             → FAILED
                       → REJECTED
```

### `invoice.status`
```
DRAFT → SENT → PAID
              → OVERDUE
              → CANCELLED
```

Accepted-report meaning:
- `DRAFT`: triage prepared or refreshed the latest final-bounty invoice
- `SENT` + payment `HELD`: org funded the invoice and can see full report details
- `PAID` + payment `COMPLETED`: researcher payout released

### `withdrawal.status`
```
PENDING → PROCESSING → COMPLETED
                     → FAILED
        → CANCELLED
```

### `dispute.status`
```
PENDING → UNDER_REVIEW → RESOLVED
                       → CLOSED
```

### `kyc_verification_report.overall_status`
```
PROCESSING → PENDING_ADMIN_REVIEW → APPROVED
                                  → REJECTED
```

---

## 5. Special Patterns

### Double-Entry Ledger
Every financial movement creates two `ledger_entry` rows: one DEBIT (source) and one CREDIT (destination). Wallet balance = SUM of all CREDIT entries - SUM of all DEBIT entries for that wallet. No `balance` column is updated directly — always derived.

### RBAC via user_type + role columns
Access control uses two layers:
1. `user.user_type` — broad role (RESEARCHER, ORG_MEMBER, STAFF, ADMIN)
2. Role-specific columns: `staff.staff_type`, `admin.admin_level`, `organization_member.is_owner`

Route-level guards check `user_type`; fine-grained logic checks the sub-role.

### Audit Trail
Every sensitive write operation calls `audit.py` helpers which insert an `audit_log` row capturing the before/after state as JSON. This enables full forensic reconstruction of any record's history.

### KYC Base64 Storage
`kyc_verification_report` stores `id_front_b64` and `id_back_b64` in addition to file paths. This allows the Celery worker (potentially running on a separate Railway service without shared filesystem access) to retrieve image data directly from the database for OCR and face-match processing.

---

## 6. Migration History

| Revision | Down-revision | Date | Description |
|----------|--------------|------|-------------|
| `a351b1c66924` | *(root)* | 2026-03-17 | Full initial PostgreSQL schema |
| `b2f4a8c91e37` | `a351b1c66924` | 2026-03-24 | KYC pipeline: `kyc_verification_report` table, `capture_method` + `kyc_report_id` on `verification_document`, KYC fields on `researcher` and `organization` |
| `b8b205da78a7` | `b2f4a8c91e37` | 2026-04-04 | Escrow changes |
| `d0e4bdc8a55d` | `b8b205da78a7` | 2026-04-04 | Add AI analysis fields to `verification_document` (`ai_analysis_score`, `ai_analysis_feedback`, `user_description`) |
| `e1f2a3b4c5d6` | `d0e4bdc8a55d` | 2026-04-10 | VPN Session Log (`vpn_session_log`) and Device Compliance (`vpn_device_compliance`) tables |
| `e4f1a2b3c4d5` | `d0e4bdc8a55d` | 2026-04-10 | Add researcher skills/interests fields (`technology_skills`, `certifications`, `skills_bio`, etc.) |
| `68012f07e2dc` | `e4f1a2b3c4d5` | 2026-04-11 | Add onboarding fields (`onboarding_completed`, `open_to_collaboration`) to `researcher` |
| `db8a5fc7aefa` | `68012f07e2dc`, `e1f2a3b4c5d6` | 2026-04-11 | Merge heads |
| `b1124db5db25` | `db8a5fc7aefa` | 2026-04-11 | Org onboarding and team management setup |
| `f3a1b2c4d5e6` | `db8a5fc7aefa` | 2026-04-14 | Add `id_front_b64` and `id_back_b64` columns to `kyc_verification_report` |
| `6cef4127d104` | `b1124db5db25`, `f3a1b2c4d5e6` | 2026-04-15 | Merge heads before locked-vault |
| `triage_team` | Team groupings | `triage_team_id` (PK), `team_name` |
| `similar_bug` | Duplicate/similar bug links | `id` (uuid PK), `triage_id` (FK→triage), `similar_bug_id` (FK→bug), `similarity_score` (float), `created_at` |
| `triage_message` | Real-time messaging between triage staff and researchers on a report | `message_id` (uuid PK), `report_id` (FK→vulnerability_report, indexed), `sender_id` (FK→user), `content` (text), `is_from_triage` (bool), `is_read` (bool), `created_at` |
| `edit_permission_request` | Researcher requests to edit a locked report | `request_id` (PK), `report_id` (FK→vulnerability_report), `researcher_id` (FK→researcher), `status` (PENDING/APPROVED/REJECTED), `reason`, `admin_note`, `reviewed_by` (FK→user), `created_at`, `reviewed_at` |
| `cypher_ai_verification` | Admin-gated AI re-verification run on a bug | `verification_id` (PK), `bug_id` (FK→bug), `requested_by_staff_id` (FK→user), `approved_by_admin_id` (FK→user, nullable), `status` (PENDING_ADMIN_APPROVAL/APPROVED/RUNNING/COMPLETED/FAILED/REJECTED), `result` (VERIFIED/FAILED/ERROR, nullable), `result_response_snippet`, `error_message`, `created_at`, `approved_at`, `completed_at` |
| `internal_team` | Internal staff departments | `internal_team_id` (PK), `team_name`, `department` |

---

### Finance

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `wallet` | Balance ledger per entity | `wallet_id` (PK), `user_id` (FK→user, nullable), `organization_id` (FK→organization, nullable), `current_balance` (DECIMAL 15,2), `currency_code` (FK→currency), `last_updated_at`, `is_active` |
| `ledger_entry` | Double-entry transaction log | `ledger_id` (PK), `wallet_id` (FK→wallet), `entry_type` (CREDIT/DEBIT), `amount`, `reference_type` (BOUNTY_PAYOUT/WITHDRAWAL/PLATFORM_FEE/DEPOSIT), `reference_id`, `balance_after`, `created_at` |
| `invoice` | Aggregated billing per report/program | `invoice_id` (PK), `organization_id`, `program_id`, `researcher_id` (FK→researcher, nullable), `report_id` (FK→vulnerability_report, nullable), `total_bug_count`, `accepted_bug_count`, `total_bounty_amount`, `researcher_bounty_amount`, `currency`, `status` (DRAFT/SENT/PAID/OVERDUE/CANCELLED). For accepted reports, triage prepares a DRAFT final-bounty invoice; org funding moves it to the unlock/held state; payout release later marks it PAID. |
| `payment` | Payment records | `payment_id` (PK), `invoice_id` (FK→invoice), `amount`, `currency`, `payment_method` (CREDIT_CARD/BANK_TRANSFER/IBAN), `card_type` (VISA/MASTERCARD/AMEX), `status` (PENDING/HELD/COMPLETED/FAILED/REFUNDED), `transaction_reference`, `created_at`, `due_date`. `HELD` means the org funded the invoice and unlocked the full report, but the researcher wallet is still untouched. |
| `bounty_payout` | Per-bug bounty allocation | `payout_id` (PK), `bug_id` (FK→bug), `invoice_id`, `researcher_id`, `researcher_amount`, `platform_fee`, `currency`, `created_at` |
| `withdrawal` | Researcher withdrawal requests | `withdrawal_id` (PK), `wallet_id` (FK→wallet), `amount`, `currency`, `method` (BANK_TRANSFER/MOBILE_WALLET), `account_details` (encrypted JSON text), `status` (PENDING/PROCESSING/COMPLETED/FAILED/CANCELLED), `created_at`, `processed_at` |
| `currency` | Currency reference | `currency_code` (PK, e.g. USD), `name`, `symbol` |

---

### Notifications

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `notification` | In-app user notifications | `notification_id` (PK), `user_id` (FK→user, CASCADE DELETE), `title`, `message`, `notification_type` (SYSTEM/ALERT/ACTION_REQUIRED/MESSAGE), `is_read`, `created_at` |

---

### Reviews & Disputes

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `review` | Ratings/reviews | `review_id` (PK), `report_id` (FK→vulnerability_report), `reviewer_user_id` (FK→user), `rating` (1-5), `comment`, `review_type` (RESEARCHER_REVIEWED/ORGANIZATION_REVIEWED), `created_at`, `is_disputed`, `dispute_resolved` |
| `dispute` | Escalation records | `dispute_id` (PK), `created_by_user_id` (FK→user), `report_id` (FK→vulnerability_report, nullable), `review_id` (FK→review, nullable), `reason`, `status` (PENDING/UNDER_REVIEW/RESOLVED/CLOSED), `admin_verdict` (RESOLVED_RESEARCHER/RESOLVED_ORGANIZATION/CLOSED), `resolution_note`, `resolved_by_admin_id` (FK→admin), `resolved_at` |

---

### Security & Audit

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `audit_log` | Event audit trail | `log_id` (uuid PK), `user_id` (FK→user, nullable), `action`, `target_entity`, `target_entity_id`, `ip_address`, `user_agent`, `old_payload` (JSON), `new_payload` (JSON), `timestamp` |
| `rate_limit` | Per-action rate tracking | `user_id` (FK→user, PK), `action_type` (PK), `attempt_count`, `last_attempt` |
| `abuse_score` | User abuse tracking | `user_id` (FK→user, PK), `score`, `reason`, `updated_at` |
| `vpn_session_log` | Full VPN session audit trail per tunnel connection | `session_id` (PK), `user_id` (FK→user), `program_researcher_id` (FK→program_researcher, nullable), `vpn_username`, `source_ip`, `assigned_vpn_ip`, `connected_at`, `disconnected_at`, `duration_seconds`, `bytes_transferred`, `anomaly_flags` (JSON), `mfa_verified`, `compliance_status` |
| `vpn_device_compliance` | Most-recent device posture check per researcher×program | `compliance_id` (PK), `user_id` (FK→user), `program_researcher_id` (FK→program_researcher, nullable), `compliant`, `failed_checks` (JSON), `remediation`, `raw_posture` (JSON), `evaluated_at`, `os_name`, `client_version` |
| `verification_document` | KYC docs for orgs | `document_id` (PK), `user_id` (FK→user), `file_path`, `document_type` (PASSPORT/NATIONAL_ID/BUSINESS_REG/OTHER), `verification_status` (PENDING/APPROVED/REJECTED), `verified_by_user_id` (FK→user), `verified_at` (renamed from `submitted_at`), `admin_feedback`, `user_description`, `ai_analysis_score` (GOOD/MODERATE/BAD), `ai_analysis_feedback`, `capture_method` (FILE_UPLOAD/GUIDED_CAMERA), `kyc_report_id` (FK→kyc_verification_report) |

### Researcher KYC Identity Verification

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `kyc_verification_report` | Researcher identity KYC | `report_id` (PK), `user_id` (FK→user, indexed), `id_front_path`, `id_back_path`, `selfie_path`, `id_front_b64` (text — base64 for remote Celery worker), `id_back_b64` (text — base64 for remote Celery worker), `ocr_extracted_data` (JSON), `face_match_confidence` (float 0–100), `validation_results` (JSON), `overall_status` (PROCESSING/PENDING_ADMIN_REVIEW/APPROVED/REJECTED), `submitted_at`, `reviewed_at`, `reviewed_by_user_id` (FK→user), `admin_feedback`, `admin_override_reason` |

---

## 4. State Machines

### `program.status`
```
DRAFT → PUBLISHED → CLOSED → ARCHIVED
         ↑_____|  (can reopen)
```

### `application.status`
```
PENDING → SELECTED → ACCEPTED
       → REJECTED
PENDING → WITHDRAWN  (researcher withdraws before selection)
SELECTED → WITHDRAWN (researcher declines selection)
```

### `program_researcher.status`
```
PENDING → PENDING_ESCROW (NDA signed) → ACTIVE (escrow funded) → COMPLETED
                                                                → SUSPENDED
```

### `program_researcher.nda_status`
```
NOT_SENT → SENT → SIGNED
                → DECLINED
```

### `vulnerability_report.status`
```
DRAFT → SUBMITTED → IN_REVIEW → ACCEPTED → RESOLVED
                              → REJECTED
                              → DISPUTED
                              → NEEDS_INFO
```

### `triage.review_status` / `triage.triage_decision`
```
review_status: PENDING → COMPLETED
triage_decision (nullable): → ACCEPTED | REJECTED | DUPLICATE | NEEDS_INFO
```

### `cypher_ai_verification.status`
```
PENDING_ADMIN_APPROVAL → APPROVED → RUNNING → COMPLETED
                                             → FAILED
                       → REJECTED
```

### `invoice.status`
```
DRAFT → SENT → PAID
              → OVERDUE
              → CANCELLED
```

Accepted-report meaning:
- `DRAFT`: triage prepared or refreshed the latest final-bounty invoice
- `SENT` + payment `HELD`: org funded the invoice and can see full report details
- `PAID` + payment `COMPLETED`: researcher payout released

### `withdrawal.status`
```
PENDING → PROCESSING → COMPLETED
                     → FAILED
        → CANCELLED
```

### `dispute.status`
```
PENDING → UNDER_REVIEW → RESOLVED
                       → CLOSED
```

### `kyc_verification_report.overall_status`
```
PROCESSING → PENDING_ADMIN_REVIEW → APPROVED
                                  → REJECTED
```

---

## 5. Special Patterns

### Double-Entry Ledger
Every financial movement creates two `ledger_entry` rows: one DEBIT (source) and one CREDIT (destination). Wallet balance = SUM of all CREDIT entries - SUM of all DEBIT entries for that wallet. No `balance` column is updated directly — always derived.

### RBAC via user_type + role columns
Access control uses two layers:
1. `user.user_type` — broad role (RESEARCHER, ORG_MEMBER, STAFF, ADMIN)
2. Role-specific columns: `staff.staff_type`, `admin.admin_level`, `organization_member.is_owner`

Route-level guards check `user_type`; fine-grained logic checks the sub-role.

### Audit Trail
Every sensitive write operation calls `audit.py` helpers which insert an `audit_log` row capturing the before/after state as JSON. This enables full forensic reconstruction of any record's history.

### KYC Base64 Storage
`kyc_verification_report` stores `id_front_b64` and `id_back_b64` in addition to file paths. This allows the Celery worker (potentially running on a separate Railway service without shared filesystem access) to retrieve image data directly from the database for OCR and face-match processing.

---

## 6. Migration History

| Revision | Down-revision | Date | Description |
|----------|--------------|------|-------------|
| `a351b1c66924` | *(root)* | 2026-03-17 | Full initial PostgreSQL schema |
| `b2f4a8c91e37` | `a351b1c66924` | 2026-03-24 | KYC pipeline: `kyc_verification_report` table, `capture_method` + `kyc_report_id` on `verification_document`, KYC fields on `researcher` and `organization` |
| `b8b205da78a7` | `b2f4a8c91e37` | 2026-04-04 | Escrow changes |
| `d0e4bdc8a55d` | `b8b205da78a7` | 2026-04-04 | Add AI analysis fields to `verification_document` (`ai_analysis_score`, `ai_analysis_feedback`, `user_description`) |
| `e1f2a3b4c5d6` | `d0e4bdc8a55d` | 2026-04-10 | VPN Session Log (`vpn_session_log`) and Device Compliance (`vpn_device_compliance`) tables |
| `e4f1a2b3c4d5` | `d0e4bdc8a55d` | 2026-04-10 | Add researcher skills/interests fields (`technology_skills`, `certifications`, `skills_bio`, etc.) |
| `68012f07e2dc` | `e4f1a2b3c4d5` | 2026-04-11 | Add onboarding fields (`onboarding_completed`, `open_to_collaboration`) to `researcher` |
| `db8a5fc7aefa` | `68012f07e2dc`, `e1f2a3b4c5d6` | 2026-04-11 | Merge heads |
| `b1124db5db25` | `db8a5fc7aefa` | 2026-04-11 | Org onboarding and team management setup |
| `f3a1b2c4d5e6` | `db8a5fc7aefa` | 2026-04-14 | Add `id_front_b64` and `id_back_b64` columns to `kyc_verification_report` |
| `6cef4127d104` | `b1124db5db25`, `f3a1b2c4d5e6` | 2026-04-15 | Merge heads before locked-vault |
| `0ce99e9688e0` | `6cef4127d104` | 2026-04-15 | Locked vault, AI verification (`cypher_ai_verification`), MLOps tables |
| `c1d2e3f4a5b6` | `0ce99e9688e0` | 2026-04-15 | Add `FACE_ID` value to `mfamethod` enum |
| `208c953974ec` | `c1d2e3f4a5b6` | 2026-04-17 | Triage team assignment |
| `8eb6326a5362` | `208c953974ec` | 2026-04-18 | Add VPN fields (`vpn_username`, `assigned_ip_address`) to `program_researcher` |
| `a7f3c2e1d4b9` | `8eb6326a5362` | 2026-04-19 | Add `triage_message` table |
| `c9a0b1d2e3f4` | `a7f3c2e1d4b9` | 2026-04-25 | Add `asset_identifier` column to `bug` |
| `d1e2f3a4b5c6` | `c9a0b1d2e3f4` | 2026-04-25 | Add `program_type` and `tags` columns to `program` |
| `9d7a4c3b2e1f` | `d1e2f3a4b5c6` | 2026-05-01 | Hybrid VPN schema: `vpn_credential`, `vpn_provisioning_request`, VPN enum types, VPN columns on `program` |
| `3a9f1b2c4d5e` | `9d7a4c3b2e1f` | 2026-05-05 | Add VPN session metrics columns: `bytes_uploaded`, `bytes_downloaded`, `last_activity_at`, `anomaly_score` |
| `177809827825` | `3a9f1b2c4d5e` | 2026-05-06 | VPN session enhanced columns (no-op placeholder migration) |
| `stable-ml-001` | `177809827825` | 2026-05-20 | Add `ml_severity`, `ml_confidence`, `ml_reasoning`, `nim_severity`, `nim_cvss`, `nim_reasoning`, `consensus_source` to `triage` |
| `stable-ml-002` | `stable-ml-001` | 2026-05-22 | Add `ml_feedback` table for continuous learning loop |

---

*Last updated: 2026-05-22*
