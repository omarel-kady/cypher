# ROADMAP.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `roadmap`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


## Phase 1: Foundation ✅ Complete

- [x] User registration and authentication (all user types: Researcher, Org Member, Staff, Admin)
- [x] Multi-factor authentication — TOTP, Email OTP, SMS OTP, WhatsApp OTP via Twilio
- [x] JWT-based session management with refresh tokens
- [x] Email verification and password reset flows
- [x] MFA lockout after 5 failed attempts (15-minute cooldown)
- [x] Role-based route protection in frontend (`ProtectedRoute.jsx`)
- [x] Audit logging on all auth events
- [x] Firebase phone authentication for SMS/WhatsApp MFA (`firebase_service.py`)
- [x] Phone number verification enforcement before SMS/WhatsApp MFA (`phone_verified` column)
- [x] reCAPTCHA pre-rendering before OTP send
- [x] Resend API for transactional email (`RESEND_API_KEY`)
- [x] Privacy Policy (`/privacy`) and Terms of Service (`/terms`) pages
- [x] Vercel deployment configuration for frontend (`vercel.json`)

---

## Phase 2: Program Management ✅ Complete

- [x] Program creation with status lifecycle (DRAFT → PUBLISHED → CLOSED → ARCHIVED)
- [x] Scope definition (in-scope / out-of-scope assets with instructions)
- [x] Tiered reward configuration per severity level (LOW / MEDIUM / HIGH / CRITICAL)
- [x] Program settings (disclosure policy, duplicate handling, testing limits, public disclosure)
- [x] Public and private program visibility
- [x] Direct researcher invitations to programs
- [x] Organization creation, member management, and invitations
- [x] KYC document upload for organization verification
- [x] Admin document review and approval workflow

---

## Phase 3: Researcher Application Workflow ✅ Complete

- [x] Researcher applications with cover letter
- [x] 3-way handshake: Org selects → Researcher accepts → NDA signed
- [x] NDA document generation and signing flow
- [x] VPN credential generation on NDA completion
- [x] Application status tracking (PENDING / SELECTED / ACCEPTED / ACTIVE / REJECTED / CANCELLED)
- [x] Email and SMS notifications at each handshake step
- [x] Cancel-selecting-researcher workflow

---

## Phase 4: Vulnerability Reporting ✅ Complete

- [x] Multi-bug vulnerability reports (one report, multiple bugs)
- [x] Bug classification: type, severity (NONE/LOW/MEDIUM/HIGH/CRITICAL), CVSS score
- [x] File attachments on reports (screenshots, proof-of-concept files)
- [x] Encrypted account details storage per bug
- [x] Report comments (public and internal)
- [x] Report status lifecycle (DRAFT → SUBMITTED → IN_REVIEW → ACCEPTED/REJECTED/RESOLVED/DISPUTED)
- [x] Org review and decision on accepted reports

---

## Phase 5: Triage & AI Analysis ✅ Complete

- [x] Automated AI analysis via Celery on report submission (TF-IDF duplicate detection, CVSS keyword scoring)
- [x] Triage queue for staff review
- [x] Staff triage decisions (ACCEPTED / REJECTED / DUPLICATE / NEEDS_INFO)
- [x] Similar bug detection and linking
- [x] AI-suggested severity visible to triage staff (overridable)
- [x] Triage team assignment

---

## Phase 6: Financial System ✅ Complete

- [x] Per-user and per-org wallets
- [x] Double-entry ledger for all financial transactions
- [x] Bounty payout calculation (90% researcher / 10% platform fee)
- [x] Invoice generation and management (DRAFT → SENT → PAID)
- [x] Payment recording (credit card, bank transfer, IBAN)
- [x] Researcher withdrawal requests (PENDING → PROCESSING → COMPLETED)
- [x] Multiple withdrawal methods (bank transfer, mobile wallet)
- [x] Encrypted withdrawal account details
- [x] Escrow payment system: org funds a bounty pool before researcher starts testing
  - `POST /payments/hold-escrow` — Mastercard hold with Luhn validation
  - `POST /payments/down-payment` — 20% down payment on accepted reports
  - `POST /payments/final-payment` — releases bounties to researcher wallet on confirmed bugs
  - `GET /payments/pending-escrows` — lists researchers awaiting escrow funding

---

## Phase 7: Reviews, Disputes & Admin ✅ Complete

- [x] Researcher and organization reviews with 1–5 star ratings
- [x] Dispute filing (review disputes and payment disputes)
- [x] Dispute lifecycle (PENDING → UNDER_REVIEW → RESOLVED/CLOSED)
- [x] Admin dispute resolution with verdict (RESOLVED_RESEARCHER / RESOLVED_ORGANIZATION / CLOSED)
- [x] Reputation score recalculation (async Celery task)
- [x] Admin dashboard: user list, document review, dispute management

---

## Phase 8: Researcher KYC Identity Verification ✅ Complete

- [x] Multi-step KYC wizard in frontend (ID front, ID back, live selfie capture)
- [x] Base64 image upload and server-side storage under `uploads/kyc/{user_id}/`
- [x] OCR extraction of ID document fields (name, DOB, ID number, nationality, expiry)
- [x] Face liveness detection and face-match confidence scoring
- [x] Cross-validation of OCR data against stored researcher profile fields
- [x] `kyc_verification_report` table with PROCESSING → PENDING_ADMIN_REVIEW → APPROVED/REJECTED lifecycle
- [x] Admin KYC review panel: validation table, face confidence, admin override with reason
- [x] Celery task pipeline for asynchronous OCR + face matching processing
- [x] KYC status served from latest `kyc_verification_report` record
- [x] Gemini AI (`gemini-2.0-flash`) visual analysis for organization verification documents
  - Async `doc_tasks.process_org_document` Celery task
  - Returns GOOD / MODERATE / BAD score + feedback stored on `verification_document` table
  - Graceful fallback to MODERATE when `GEMINI_API_KEY` is absent

---

## Phase 9: Onboarding & Team Management ✅ Complete

- [x] Researcher onboarding wizard (multi-step: skills, expertise, vulnerability types, technology areas, collaboration preferences)
- [x] Organization onboarding flow (legal company name, billing contact, tax ID, logo upload)
- [x] Organization team management (invite by email or hex code, revoke invitations, remove members)
- [x] `org_invitation` table with hex_code + token dual-invite system
- [x] Registration page with URL-based org invitation pre-filling
- [x] Role-based routing and protected route logic for all four user types

---

## Phase 10: VPN Session Monitoring ✅ Complete

- [x] VPN session connect/disconnect logging endpoints
- [x] Device compliance posture submission
- [x] MFA confirmation for VPN access
- [x] RBAC access matrix view for admin
- [x] Admin VPN session list with filters
- [x] Admin access review report
- [x] Org activity summary per program
- [x] Triage VPN activity sidebar per report
- [x] Anomaly detection thresholds in config (business hours, high-transfer bytes)

> **Note**: VPN supports both org-managed credential uploads and cypher-managed provisioning with optional wg-easy integration.

---

## In Progress

- General enhancement and polish pass across the platform
- Railway cloud deployment (backend live; Redis SSL enabled)

---

## Planned (Not Started)

- **External Payment Gateway**: Integrate a real payment processor (Stripe / PayPal / local gateway) for org invoice payments.
- **In-App Notification Center**: Real-time or near-real-time notification feed inside the dashboard (WebSocket or polling).
- **Rate Limiting Enforcement UI**: Admin view showing rate limit violations and abuse scores with moderation actions.
- **Researcher Leaderboard**: Public leaderboard by reputation score and total earnings.
- **Report PDF Export**: Allow orgs and researchers to export reports as PDFs.

---

*Last updated: 2026-05-09*

---

## Out of Scope

- **Mobile application (iOS/Android)** — web-first; no mobile app planned in the near term. _Why: web platform covers all use cases; mobile adds significant dev overhead without proportional value at this stage._
- **Public CVE database sync** — no integration with NVD, Mitre CVE, or similar. _Why: Cypher's reports are confidential by default; automatic CVE sync conflicts with the disclosure workflow._
- **Multi-tenancy / white-labeling** — the platform runs as a single instance for all users. _Why: single-tenant is significantly simpler; multi-tenancy would require full data isolation redesign._
- **Deep learning ML models for triage** — staying with TF-IDF + keyword matching. _Why: avoids API cost, data privacy concerns with sending vulnerability details externally, and sufficient accuracy at current scale._

---

## Open Questions

- Which payment gateway? (Stripe, PayPal, or a region-appropriate gateway for Egyptian market)
- Should withdrawal processing be automated or require manual admin approval?
- How should VPN environments be isolated per program (shared vs. per-program networks)?
