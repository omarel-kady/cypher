# GLOSSARY.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `glossary`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> Domain-specific terms used throughout the codebase and documentation. Useful for new contributors unfamiliar with bug bounty platform conventions.

---

## Platform Roles

**Researcher**
A security professional who browses programs, submits vulnerability reports, and earns bounty payouts. Must complete identity KYC before becoming fully active on a program. Maps to `user.user_type = RESEARCHER` + a `researcher` profile row.

**Org Member**
An employee of an organization running a bug bounty program. Creates and manages programs, reviews researcher applications, and authorizes bounty payments. Maps to `user.user_type = ORG_MEMBER` + membership in an `organization`.

**Staff / Triage**
Platform employees who review incoming vulnerability reports and make triage decisions. Has access to the triage queue and AI analysis results. Maps to `user.user_type = STAFF` + a `staff` row with `staff_type = TRIAGE`.

**Admin**
Platform administrators who verify organizations, review researcher KYC, resolve disputes, and access audit logs. Maps to `user.user_type = ADMIN` + an `admin` row.

---

## Application & Onboarding

**3-Way Handshake**
The three-step process a researcher goes through to become active on a program:
1. Org selects the researcher (`application.status = SELECTED`)
2. Researcher accepts the selection (`status = ACCEPTED`)
3. Researcher signs the NDA → status moves toward `ACTIVE` after escrow is funded

Until all three steps complete, the researcher cannot submit reports.

**NDA (Non-Disclosure Agreement)**
A legal document the researcher must sign before accessing program details and VPN credentials. Stored at `program_researcher.nda_file_path`. Signing is tracked via `nda_status` (NOT_SENT → SENT → SIGNED).

**PENDING_ESCROW**
A `program_researcher.status` value indicating the researcher has signed the NDA but the organization has not yet funded the escrow. The researcher cannot submit reports until escrow is funded and status moves to `ACTIVE`.

**Escrow**
A held payment the organization deposits before a researcher begins testing. Funded via `POST /payments/hold-escrow`. Ensures the org can pay the bounty before the researcher does the work. Triggers the researcher's status to become `ACTIVE` and generates VPN credentials.

**Onboarding**
- **Researcher onboarding:** Multi-step wizard where a new researcher fills in skills, expertise areas, vulnerability types, technology preferences, and collaboration preferences. Sets `researcher.onboarding_completed = True`.
- **Org onboarding:** Organization fills in legal company name, billing contact, tax ID, and logo. Sets `organization.onboarding_completed = True`.

---

## Programs

**Program Status Lifecycle**
```
DRAFT → PUBLISHED → CLOSED → ARCHIVED
```
- `DRAFT`: being set up by org; not visible to researchers
- `PUBLISHED`: live and accepting applications/reports
- `CLOSED`: no new reports accepted; existing reports still processed
- `ARCHIVED`: fully inactive; historical record only

**Scope**
The list of assets (domains, IPs, mobile apps, APIs) that are in-scope or out-of-scope for testing. Defined per program via the `scope` table. Each entry has `asset_identifier` and `is_in_scope`.

**Reward Config**
Per-program bounty ranges by severity (LOW/MEDIUM/HIGH/CRITICAL). Stored in `program_reward_config` as min/max pairs per tier (e.g. `critical_bounty_min`, `critical_bounty_max`).

**Private Program**
A program with `visibility = PRIVATE`. Not listed publicly; researchers join only via direct invitation token.

---

## Reports & Bugs

**Vulnerability Report**
The top-level container for a researcher's submission. One report can contain multiple individual bugs. Status tracks the overall review lifecycle (DRAFT → SUBMITTED → IN_REVIEW → ACCEPTED/REJECTED/RESOLVED/DISPUTED).

**Bug**
An individual vulnerability within a report. Has its own severity, CVSS score, description, reproduction steps, and status (NEW → CONFIRMED → FIXED, etc.). Triage and bounty payouts operate at the bug level, not the report level.

**Severity**
Classification of a bug's impact: `NONE`, `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`. Researchers submit a `reported_severity`; triage staff set the `final_severity` which determines the bounty tier.

**CVSS Score**
Common Vulnerability Scoring System score (0.0–10.0). AI-suggested via keyword analysis in `finance_tasks.py`; staff can override. Stored as `final_cvss_score` on the `bug` row.

**Attachment**
A file (screenshot, proof-of-concept, video) uploaded alongside a report to support the bug claim. Stored under `uploads/attachments/`.

---

## Triage

**Triage**
The review process where staff (or AI) assess a submitted bug. Each bug gets one `triage` row containing the AI analysis and the staff's final decision.

**Triage Decision**
The staff's verdict on a bug: `ACCEPTED`, `REJECTED`, `DUPLICATE`, or `NEEDS_INFO`.

**AI Similarity Score**
A TF-IDF cosine similarity score (0.0–1.0) comparing a new bug's description against all existing confirmed bugs. Generated by Celery via `finance_tasks.py` using scikit-learn. Used to detect duplicate reports.

**AI Severity**
An AI-suggested severity level derived from CVSS keyword matching. Visible to triage staff as a starting point — always overridable.

**Duplicate**
A bug that matches an already-reported vulnerability (similarity above threshold). Triage staff mark these as `DUPLICATE`. Linked via the `similar_bug` table.

---

## Finance

**Double-Entry Ledger**
All financial movements are recorded as pairs of `ledger_entry` rows (one DEBIT, one CREDIT). Wallet balances are never stored directly — they are always computed as `SUM(CREDIT) - SUM(DEBIT)` for a wallet. Prevents balance corruption from partial writes.

**Platform Fee**
10% of every bounty payout (`PLATFORM_FEE_PERCENT = 10.0`). Deducted automatically. Researcher receives 90%; the platform keeps 10%.

**Down Payment**
A 20% advance payment an organization records against an accepted report (`POST /payments/down-payment`). Creates a `HELD` invoice. The remaining 80% is released via the final payment.

**Final Payment**
Releases the full bounty to the researcher's wallet for all confirmed bugs in an invoice (`POST /payments/final-payment`). Triggers Celery tasks for ledger entries and reputation recalculation.

**Invoice**
An aggregated billing document for a report/program interaction. Tracks total bug count, accepted bug count, total bounty, researcher share, and status (DRAFT → SENT → PAID).

**Withdrawal**
A researcher's request to move funds from their platform wallet to an external account (bank transfer or mobile wallet). Processed asynchronously by Celery. Status: PENDING → PROCESSING → COMPLETED/FAILED/CANCELLED.

---

## KYC (Know Your Customer)

**Researcher KYC**
Identity verification for researchers. Involves uploading ID front, ID back, and a live selfie. Processed by the `kyc_tasks.py` Celery pipeline (OCR + face match + cross-validation). Reviewed by admin before approval. Tracked in `kyc_verification_report`.

**Org KYC / KYB (Know Your Business)**
Document verification for organizations. Org uploads business registration documents. Gemini AI provides a preliminary `GOOD/MODERATE/BAD` score. Admin makes the final VERIFIED/REJECTED decision. Tracked in `verification_document`.

**OCR**
Optical Character Recognition. Used in the researcher KYC pipeline to extract fields (name, date of birth, ID number, nationality, expiry) from uploaded ID document images. Powered by EasyOCR when `KYC_ENABLE_REAL_OCR = true`.

**Face Match Confidence**
A percentage (0–100) indicating how closely the selfie matches the ID document photo. Must exceed `KYC_FACE_MATCH_THRESHOLD` (default 85.0) to pass automated review. Powered by face_recognition/DeepFace when real OCR is enabled.

---

## VPN & Testing Environment

**VPN Credentials**
Program access details used by researchers to test in-scope assets. In cypher-managed mode they are generated and stored on `program_researcher`; in org-managed mode they are uploaded and encrypted in `vpn_credential`.

**Testing Setup**
The sequence a researcher follows to activate their VPN session: provision credentials → confirm MFA → submit device compliance posture → connect session. Tracked via `vpn_session_log` and `vpn_device_compliance`.

**Device Compliance / Posture**
A check that the researcher's device meets security requirements before granting VPN access: antivirus up-to-date, OS patched, disk encryption enabled, firewall active. Result is Allow / Quarantine / Block.

**Anomaly Flag**
A rule triggered during VPN session analysis (e.g. connection outside business hours 08:00–20:00 UTC, or data transfer exceeding 1 GB). Stored as JSON in `vpn_session_log.anomaly_flags`.

---

## Auth & Security

**MFA (Multi-Factor Authentication)**
A second verification step after password login. Four methods: TOTP (authenticator app), Email OTP, SMS (Firebase phone auth), WhatsApp (Firebase phone auth). Email OTPs expire after 5 minutes. Phone-based methods use Firebase ID tokens with their own TTL. Five failed attempts trigger a 15-minute lockout.

**TOTP (Time-Based One-Time Password)**
A 6-digit code generated by an authenticator app (Google Authenticator, Authy) using a shared secret. The platform issues the secret via `POST /auth/enable-mfa` and verifies codes with `pyotp`.

**Refresh Token**
A 7-day token stored as an `httponly` cookie. Used to obtain a new access token without re-logging in (`POST /auth/refresh`). Invalidated on logout.

**Access Token**
A 30-minute JWT Bearer token sent in the `Authorization` header. Contains `{sub: user_id, exp: timestamp, type: "access"}`.

**Audit Log**
An append-only record of every sensitive action in the system (auth events, admin decisions, financial transactions). Written via `write_audit()` in `utils/audit.py`. Never modified after creation.

**Abuse Score**
A numeric counter on the `user` table tracking policy violations. Used for moderation decisions.

---

## Related

- [DATABASE.md](DATABASE.md) — full table schemas including all status enums
- [ARCHITECTURE.md](ARCHITECTURE.md) — how these concepts map to code layers
- [CONTEXT.md](CONTEXT.md) — business rules and decisions behind these concepts

---

*Last updated: 2026-05-09 — auto-generated by md-sync.*
