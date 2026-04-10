# DATABASE.md — Cypher Bug Bounty Platform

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
| `user` | Core user entity | `id` (BINARY 16), `email`, `password_hash`, `full_name`, `username`, `user_type` (RESEARCHER/ORG_MEMBER/STAFF/ADMIN), `is_verified`, `is_active`, `mfa_enabled`, `mfa_method`, `totp_secret`, `otp_code`, `otp_expiry`, `otp_attempts`, `lockout_until`, `abuse_score` |
| `researcher` | Researcher profile | `user_id` (FK→user), `alias`, `bio`, `reputation_score`, `total_earnings`, `skills`, `is_identity_revealed` |
| `staff` | Staff members | `user_id` (FK→user), `staff_type` (TRIAGE/SUPPORT/MODERATOR), `department` |
| `admin` | Admin accounts | `user_id` (FK→user), `admin_level` (SUPER_ADMIN/ADMIN/MODERATOR) |

**Relationships**: `user` is the root entity. `researcher`, `staff`, `admin` each have a 1:1 FK to `user.id` based on `user_type`.

---

### Organizations

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `organization` | Company running bounty programs | `id`, `name`, `description`, `website`, `is_verified`, `verification_status`, `owner_id` (FK→user) |
| `organization_member` | Users belonging to an org | `org_id` (FK→organization), `user_id` (FK→user), `role` (OWNER/ADMIN/MEMBER), `joined_at` |
| `org_invitation` | Pending org membership invites | `id`, `org_id`, `email`, `token`, `status` (PENDING/ACCEPTED/REJECTED/EXPIRED), `expires_at` |

---

### Programs

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `program` | Bug bounty program | `id`, `org_id` (FK→organization), `title`, `description`, `status` (DRAFT/PUBLISHED/CLOSED/ARCHIVED), `visibility` (PUBLIC/PRIVATE), `created_at` |
| `program_setting` | Program-level policy flags | `program_id` (FK→program, 1:1), `disclosure_policy`, `max_reward`, `duplicate_handling`, `testing_limitations`, `allow_public_disclosure` |
| `program_reward_config` | Tiered bounty ranges | `program_id` (FK→program), `severity` (LOW/MEDIUM/HIGH/CRITICAL), `min_reward`, `max_reward` |
| `scope` | In/out-of-scope assets | `program_id` (FK→program), `asset_type`, `asset_value`, `is_in_scope`, `instructions` |
| `program_invitation` | Direct researcher invitations | `id`, `program_id`, `researcher_id` (FK→researcher), `token`, `status` (PENDING/ACCEPTED/REJECTED/EXPIRED), `expires_at` |

---

### Applications & Participation

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `application` | Researcher program application | `id`, `program_id` (FK→program), `researcher_id` (FK→researcher), `cover_letter`, `status` (PENDING/SELECTED/ACCEPTED/ACTIVE/REJECTED/CANCELLED/WITHDRAWN), `applied_at` |
| `program_researcher` | Active program participants | `program_id`, `researcher_id`, `nda_status` (NOT_SENT/SENT/SIGNED/DECLINED), `nda_file_path`, `vpn_ip`, `vpn_totp_secret`, `joined_at`, `is_identity_revealed` |

**Note**: `program_researcher` is created only after NDA is signed. It holds VPN credentials (currently mock-generated).

---

### Reports & Bugs

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `vulnerability_report` | Report container | `id`, `program_id`, `researcher_id`, `title`, `status` (DRAFT/SUBMITTED/IN_REVIEW/ACCEPTED/REJECTED/RESOLVED/DISPUTED), `submitted_at` |
| `bug` | Individual vulnerability | `id`, `report_id` (FK→vulnerability_report), `title`, `bug_type`, `severity` (NONE/LOW/MEDIUM/HIGH/CRITICAL), `cvss_score`, `description`, `steps_to_reproduce`, `component`, `account_details` (encrypted) |
| `attachment` | Report file uploads | `id`, `report_id`, `bug_id` (nullable), `file_path`, `file_name`, `file_type`, `file_size`, `uploaded_at` |
| `report_comment` | Comments on reports | `id`, `report_id`, `author_id` (FK→user), `content`, `is_internal`, `created_at` |

---

### Triage & Analysis

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `triage` | AI analysis + staff decision | `id`, `report_id` (FK→vulnerability_report, 1:1), `ai_severity`, `ai_cvss_score`, `ai_similarity_score`, `suggested_severity`, `final_severity`, `decision` (PENDING/ACCEPTED/REJECTED/DUPLICATE/NEEDS_INFO), `triage_note`, `triaged_by` (FK→staff), `triaged_at` |
| `triage_team` | Team groupings | `id`, `name`, `lead_id` (FK→staff) |
| `similar_bug` | Duplicate/similar bug links | `report_id`, `similar_report_id`, `similarity_score` |
| `internal_team` | Internal staff departments | `id`, `name`, `department` |

---

### Finance

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `wallet` | Balance ledger per entity | `id`, `owner_id` (FK→user), `owner_type` (RESEARCHER/ORGANIZATION), `currency_id`, `balance` (derived from ledger) |
| `ledger_entry` | Double-entry transaction log | `id`, `wallet_id` (FK→wallet), `entry_type` (CREDIT/DEBIT), `amount`, `reference_type`, `reference_id`, `description`, `created_at` |
| `invoice` | Aggregated billing per program | `id`, `program_id`, `org_id`, `bug_count`, `total_bounty`, `platform_fee`, `status` (DRAFT/SENT/PAID/OVERDUE/CANCELLED), `due_date` |
| `payment` | Payment records | `id`, `invoice_id` (FK→invoice), `amount`, `method` (CREDIT_CARD/BANK_TRANSFER/IBAN), `reference_number`, `status` (PENDING/COMPLETED/FAILED), `paid_at` |
| `bounty_payout` | Per-bug bounty allocation | `id`, `bug_id` (FK→bug), `invoice_id`, `researcher_id`, `gross_amount`, `platform_fee`, `net_amount`, `status` (PENDING/PAID) |
| `withdrawal` | Researcher withdrawal requests | `id`, `researcher_id`, `wallet_id`, `amount`, `method` (BANK_TRANSFER/MOBILE_WALLET), `account_details` (encrypted), `status` (PENDING/PROCESSING/COMPLETED/FAILED/CANCELLED), `requested_at` |
| `currency` | Currency reference | `id`, `code` (e.g. USD), `symbol` |

---

### Reviews & Disputes

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `review` | Ratings/reviews | `id`, `reviewer_id` (FK→user), `reviewee_id` (FK→user), `report_id`, `review_type` (RESEARCHER_REVIEWED/ORGANIZATION_REVIEWED), `rating` (1-5), `comment`, `created_at` |
| `dispute` | Escalation records | `id`, `raised_by` (FK→user), `against` (FK→user), `subject_type` (REVIEW/PAYMENT), `subject_id`, `reason`, `status` (PENDING/UNDER_REVIEW/RESOLVED/CLOSED), `admin_verdict` (RESOLVED_RESEARCHER/RESOLVED_ORGANIZATION/CLOSED), `resolved_by` (FK→admin), `resolved_at` |

---

### Security & Audit

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `audit_log` | Event audit trail | `id`, `user_id` (FK→user, nullable), `action`, `resource_type`, `resource_id`, `ip_address`, `user_agent`, `old_payload` (JSON), `new_payload` (JSON), `created_at` |
| `rate_limit` | Per-action rate tracking | `id`, `user_id`, `action`, `count`, `window_start`, `window_end` |
| `abuse_score` | User abuse tracking | `id`, `user_id` (FK→user), `reason`, `score_delta`, `recorded_at` |
| `verification_document` | KYC docs for orgs | `document_id`, `user_id` (FK→user), `file_path`, `document_type` (PASSPORT/NATIONAL_ID/BUSINESS_REG/OTHER), `verification_status` (PENDING/APPROVED/REJECTED), `verified_by_user_id` (FK→user), `verified_at`, `admin_feedback`, `user_description`, `ai_analysis_score` (GOOD/MODERATE/BAD), `ai_analysis_feedback`, `capture_method` (FILE_UPLOAD/GUIDED_CAMERA), `kyc_report_id` (FK→kyc_verification_report) |

### Researcher KYC Identity Verification

| Table | Purpose | Key Columns |
|-------|---------|------------|
| `kyc_verification_report` | Researcher identity KYC | `report_id`, `user_id` (FK→user), `id_front_path`, `id_back_path`, `selfie_path`, `ocr_extracted_data` (JSON), `face_match_confidence` (float 0–100), `validation_results` (JSON), `overall_status` (PROCESSING/PENDING_ADMIN_REVIEW/APPROVED/REJECTED), `submitted_at`, `reviewed_at`, `reviewed_by_user_id` (FK→user), `admin_feedback`, `admin_override_reason` |

---

## 4. State Machines

### `program.status`
```
DRAFT → PUBLISHED → CLOSED → ARCHIVED
         ↑_____|  (can reopen)
```

### `application.status`
```
PENDING → SELECTED → ACCEPTED → ACTIVE
       → REJECTED
PENDING → CANCELLED  (researcher withdraws)
SELECTED → WITHDRAWN (researcher declines)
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
```

### `triage.decision`
```
PENDING → ACCEPTED
        → REJECTED
        → DUPLICATE
        → NEEDS_INFO
```

### `invoice.status`
```
DRAFT → SENT → PAID
             → OVERDUE
             → CANCELLED
```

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
2. Role-specific columns: `staff.staff_type`, `admin.admin_level`, `organization_member.role`

Route-level guards check `user_type`; fine-grained logic checks the sub-role.

### Audit Trail
Every sensitive write operation calls `audit.py` helpers which insert an `audit_log` row capturing the before/after state as JSON. This enables full forensic reconstruction of any record's history.
