# Cypher Bug Bounty Platform — Full Improvement & Evolution Plan

## Document Metadata
- **Type:** Planning Artifact
- **Tags:** `documentation`, `cypher-platform-improvement-plan`, `cypher`, `planning`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> **Historical planning artifact:** this document captures a design snapshot from 2026-04-29 and can include assumptions that are no longer current. Use `README.md`, `API.md`, `ARCHITECTURE.md`, and `CONTEXT.md` for current implementation truth.

> **Brainstorming Mode — Design Only (No Code Yet)**
> Produced by: `@brainstorming` skill
> Date: 2026-04-29

---

## Part 0 — Understanding Lock (Confirmed Context)

### What Exists
Cypher is a **full-stack bug bounty platform** (FastAPI + React 19 + Celery + PostgreSQL) with:
- 10 completed phases covering: Auth, Program Mgmt, Researcher Applications, Vulnerability Reporting, Triage + AI Analysis, Financial System (Wallets, Ledger, Escrow, Payouts), Reviews & Disputes, KYC Identity Verification, and Onboarding
- 4 user roles: `RESEARCHER`, `ORG_MEMBER`, `STAFF`, `ADMIN`
- A premium glassmorphic dark UI with 3D landing globe (Three.js), Framer Motion animations, and a complete design system

### What Is Still Mock / Incomplete
1. **Payment gateway** — All payments (escrow hold, down-payment, final-payment) use Luhn-validated card numbers but no real processor (Stripe/PayPal) is integrated
2. **In-App Notification Center** — `notifications.py` exists (DB-backed polling), but the frontend `MyNotifications.jsx` and `NotificationBell.jsx` need real-time push (WebSocket or SSE) to update without page refresh
3. **Rate Limiting Enforcement UI** — `sql_rate_limit.sql` and `sql_abuse_score.sql` exist; the admin rate-limiting table exists, but there is no admin UI surface that shows violators and allows moderation actions
4. **Researcher Leaderboard** — Route `/researcher/leaderboard` exists in App.jsx routing to `pages/shared/Leaderboard.jsx`, but this is likely mostly mocked or incomplete
5. **Report PDF Export** — Listed in roadmap "Planned" but no implementation exists
6. **Org Wallet / Invoice Payments** — `OrgPayments.jsx` + `OrgWallet.jsx` exist but integration with the real payment processor is absent
7. **AI Severity ML Trigger** — `ai_tasks.py` + `ai_service.py` exist but the NVIDIA NIM vision path had a JSON parsing crash (fixed in previous conversation); full end-to-end pipeline reliability needs verification
8. **Real-time Dashboard Stats** — Several dashboard stat boxes on admin/org pages showed mock/hardcoded counts in previous conversations

---

## Part 1 — Fix Incomplete / Mock Features

### 🔴 Priority 1A — Critical Production Blockers

#### 1. Real Payment Gateway Integration (Stripe)
**Problem:** All payment flows use simulated card processing. No money actually moves.

**Design:**
- Add `stripe` Python SDK to `requirements.txt`
- Create `services/stripe_service.py` with functions:
  - `create_payment_intent(amount_cents, currency, metadata)` → returns `client_secret`
  - `capture_payment_intent(payment_intent_id)` → capture hold
  - `create_refund(payment_intent_id, amount_cents)` → partial/full refund
  - `create_payout(stripe_account_id, amount_cents)` → researcher withdrawal
- Update `routers/payments.py` endpoints to call Stripe instead of mock validation
- Frontend: Add `@stripe/react-stripe-js` + `@stripe/stripe-js` for card collection UI (Stripe Elements)
- Env vars needed: `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`
- Add webhook endpoint `POST /payments/stripe-webhook` to handle async events (`payment_intent.succeeded`, `payout.paid`, etc.)

**Files to change:** `payments.py` (router), new `stripe_service.py`, `OrgPayments.jsx`, new `PaymentForm.jsx` component

---

#### 2. Real-Time Notification Push (SSE or WebSocket)
**Problem:** Notification bell polls manually; users miss live events.

**Design Option A (Recommended — SSE, simpler):**
- Add `GET /notifications/stream` endpoint using FastAPI `StreamingResponse` with `Content-Type: text/event-stream`
- On any `log_event()` that creates a Notification row, publish to a Redis pub/sub channel keyed by `user_id`
- SSE endpoint subscribes to that Redis channel and forwards events to the browser
- Frontend: `useEffect` in `NotificationBell.jsx` opens `EventSource('/notifications/stream')`, updates Zustand `unread_count` on `message` events

**Design Option B (WebSocket):**
- `GET /ws/notifications` WebSocket endpoint
- More complex but enables bi-directional (e.g., typing indicators in report comments)

**Recommendation:** SSE now (Phase 1), upgrade to WebSocket in a future phase when comment real-time is needed.

**Files:** new `routers/sse.py`, update `NotificationBell.jsx`, `email_tasks.py` (add Redis publish after DB write)

---

#### 3. Researcher Leaderboard — Real Data
**Problem:** Leaderboard route exists but likely shows mock or empty data.

**Design:**
- Backend: Add `GET /users/leaderboard` endpoint returning top 50 researchers ordered by `reputation_score DESC`, including `total_bounties_earned`, `reports_accepted`, `programs_participated`
- These columns already exist across `researcher`, `wallet`, and `vulnerability_report` tables
- Frontend: `Leaderboard.jsx` — animated ranked list with avatar, reputation score, badge tier, earnings (masked for privacy — show range, not exact)
- Add **Badge Tier System** (Bronze / Silver / Gold / Platinum) computed from reputation score thresholds

---

#### 4. Report PDF Export
**Problem:** Orgs and researchers have no way to export a report as a professional document.

**Design:**
- Add `weasyprint` or `reportlab` to requirements
- Add `GET /reports/{id}/export/pdf` endpoint:
  - Checks: reporter owns it OR org owns it OR staff/admin
  - Renders an HTML template with report details, bug list, attachments index, triage decisions, CVSS scores
  - Returns `application/pdf` with `Content-Disposition: attachment`
- Frontend: "Export PDF" button on `ResearcherReportDetail.jsx` and `OrgReportReview.jsx`
- Template: professional letterhead with Cypher branding, severity color-coding

---

#### 5. Admin Rate Limit Enforcement UI
**Problem:** Abuse scores and rate limit violations are logged in DB but invisible to admins.

**Design:**
- Backend: Add to `admin.py` router:
  - `GET /admin/rate-limits` — paginated list of rate limit events grouped by IP / user_id, with `hit_count`, `last_hit`, `endpoint`
  - `GET /admin/abuse-scores` — users sorted by `abuse_score DESC`
  - `POST /admin/users/{id}/ban` — set `user.status = 'BANNED'`
  - `POST /admin/users/{id}/suspend` — temporary suspension with auto-lift timestamp
- Frontend: New tab in `AdminUsers.jsx` or new page `AdminAbuse.jsx` showing:
  - IP Blocklist management
  - Top abusers heatmap (endpoint × hour)
  - One-click ban/suspend actions

---

### 🟡 Priority 1B — Functional But Not Production-Ready

#### 6. Dashboard Stats — Eliminate All Mocks
**Target pages with confirmed or suspected mock data:**
- `AdminDashboard.jsx` — total users, reports, revenue
- `AdminCommandCenter.jsx` — live system metrics
- `OrgDashboard.jsx` — program counts, researcher counts, open reports
- `ResearcherDashboard.jsx` — earnings, active programs, reports submitted
- `TriageDashboard.jsx` — queue depth, avg resolution time

**Design:** Each dashboard should call a single aggregation endpoint:
- `GET /admin/stats` → all platform-wide counts
- `GET /org/dashboard-stats` → org-specific aggregates
- `GET /researcher/dashboard-stats` → researcher-specific aggregates
- `GET /triage/dashboard-stats` → queue metrics

These should be computed queries against real DB data (no mocks).

---

## Part 2 — Missing Features (Standard Bug Bounty Platform Expectations)

### 🔴 Must-Have Missing Features

#### 8. Report Comments — Real-Time Collaboration
**Current state:** `report_comment` table and API exist. UI shows comments but likely requires manual refresh.

**Missing:**
- No "typing indicator"
- No instant push when collaborator posts a new comment
- No `@mention` support in comments (notify specific users)
- No comment attachments (separate from report attachments)

**Design:**
- Use SSE (once built in feature #2) to stream new comments to open report detail pages
- `@mention` syntax: parse `@username` on backend, create a Notification for the mentioned user
- Markdown rendering in comments (use `react-markdown` + `remark-gfm`)

---

#### 9. Disclosure Policy Workflow
**Current state:** Programs have a `disclosure_policy` field. There is no actual coordinated disclosure flow.

**Missing:**
- No countdown timer for disclosure deadline (e.g., 90-day rule like Google Project Zero)
- No "Request Public Disclosure" button for researchers
- No org approval/denial of disclosure
- No automatic public disclosure after deadline

**Design:**
- Add `disclosure_requested_at`, `disclosure_approved_at`, `disclosure_deadline`, `is_publicly_disclosed` columns to `vulnerability_report`
- `POST /reports/{id}/request-disclosure` → researcher triggers disclosure request
- `POST /reports/{id}/approve-disclosure` → org approves
- Celery beat task: daily check for reports where deadline has passed and policy is "automatic" → flip `is_publicly_disclosed = True`
- Frontend: disclosure timeline widget on report detail pages

---

#### 10. Program Analytics Dashboard (for Orgs)
**Current state:** `ProgramActivity.jsx` exists but scope is unclear.

**Missing:**
- Bug type distribution chart (XSS vs SQLi vs IDOR etc.)
- Severity distribution over time
- Researcher engagement funnel (applied → accepted → submitted → resolved)
- Mean Time to Resolution (MTTR) per severity
- Cost per bug over time

**Design:**
- New backend endpoint `GET /programs/{id}/analytics` returning aggregated data
- Frontend: `ProgramAnalytics.jsx` with recharts/victory charts
- Filterable by date range

---

#### 11. Staff Triage — Internal Notes & Assignment
**Current state:** Triage has decisions but limited collaboration tooling.

**Missing:**
- Internal (private) notes between triage staff (not visible to reporter)
- Assignment: staff can assign a report to a specific team member
- Escalation: mark a report as needing senior review

**Design:**
- Add `triage_note` table (separate from `report_comment`, with `is_internal=True`)
- `POST /triage/{report_id}/notes` → add internal note (STAFF/ADMIN only)
- `PATCH /triage/{report_id}/assign` → assign to staff member
- Frontend: separate "Internal Notes" tab in `TriageReportDetail.jsx`

---

#### 12. Two-Way Email Integration
**Current state:** Emails are sent (Resend API) but researchers cannot reply via email.

**Missing:**
- Inbound email parsing (reply-to-report)
- Email threading

**Design (simplest viable):**
- Use Resend or SendGrid inbound parse webhook
- `POST /webhooks/email-inbound` → parse sender, match to report by subject line thread ID, create a `report_comment`
- Add `reply-to: reports+{report_id}@cypher.com` header to all report notification emails

---

#### 13. Duplicate Detection — UI Feedback
**Current state:** AI duplicate detection runs async via Celery but results may not be surfaced clearly in the UI.

**Missing:**
- When a researcher submits a report, show "Possible duplicate detected" banner with link to the similar report
- Triage staff: show similarity score and top-3 similar reports in the detail view

**Design:**
- `similar_bug` table already exists
- Frontend: in `SubmitReport.jsx`, poll `GET /reports/{id}/similar` after submission and show result
- In `TriageReportDetail.jsx`: display similar bugs panel with similarity percentage

---

### 🟡 High-Value Missing Features

#### 14. Researcher Profile Public Page
**Missing:** Researchers have no public-facing profile (unlike HackerOne).

**Design:**
- `GET /researchers/{id}/public` → returns opt-in public profile: username, bio, skills, reputation score, badge tier, resolved count (NO earnings)
- `pages/public/ResearcherProfile.jsx` — accessible without login
- Researcher can toggle `profile_is_public` in Settings

---

#### 15. Program Hall of Fame
**Missing:** Public acknowledgement of researchers who found bugs.

**Design:**
- `GET /programs/{id}/hall-of-fame` → list of researchers with accepted reports (opt-in per researcher)
- Displayed on a public program page (`/programs/{id}` public view — currently behind auth)
- Researcher can opt-out of being listed

---

#### 16. Scope Validator / Asset Scanner (Lightweight)
**Missing:** No tool to help researchers understand if a target is in-scope.

**Design:**
- Frontend: on the Program Detail page, "Check Scope" input field
- Researcher types a URL/IP → client-side checks against the scope list using regex/CIDR matching
- No backend needed — pure frontend logic
- Highlight: In Scope (green) / Out of Scope (red) / Unknown (gray)

---

## Part 3 — Next-Level Features (Platform Differentiation)

### 🚀 Features That Take Cypher Beyond HackerOne Basics

#### 17. AI-Powered Report Quality Scorer
**Concept:** When a researcher submits a report, AI scores the quality of the writeup before triage sees it.

**Design:**
- Extend `ai_tasks.py`: after submission, call Gemini/NVIDIA NIM with the report text
- Score: Reproducibility (1-5), Evidence Quality (1-5), Description Clarity (1-5)
- Store scores on `vulnerability_report`
- Frontend: show "Report Quality Score" bar to the researcher immediately after submission
- Triage: show quality score prominently — low-quality reports get deprioritized
- **Researcher impact:** Encourages higher quality submissions, reduces triage burden

---

#### 18. Researcher Skill-Match Recommendations
**Concept:** When a researcher logs in, recommend programs that match their declared skill set.

**Design:**
- Researcher onboarding captures: `vulnerability_types`, `technology_areas`, `expertise_level`
- `GET /programs/recommended` → SQL query matching program scope tech stack against researcher skills + past report types
- Frontend: "Recommended for You" section on Researcher Dashboard
- Simple scoring algorithm: keyword overlap between researcher skills and program description/scope asset types

---

#### 19. Smart Bounty Estimator
**Concept:** Before submitting, show the researcher an estimated bounty range based on the bug type + severity + program config.

**Design:**
- Frontend only: in `SubmitReport.jsx`, as researcher selects `bug_type` and `severity`, dynamically compute estimate from the program's `reward_config` (already fetched)
- Show: "Estimated bounty: $500 – $2,000 (HIGH severity)"
- Also show historical average payout for that severity tier on this program

---

#### 20. Program SLA Tracking (for Orgs)
**Concept:** Track and surface org response time commitments.

**Design:**
- Programs can set SLA: "Initial response within 5 business days", "Resolution within 90 days"
- Backend: daily Celery beat task checks reports past SLA threshold → creates `SLA_BREACH` notification for org + admin
- Frontend: SLA compliance gauge on `OrgDashboard.jsx`
- Researcher view: SLA indicator on their submitted reports ("Response due in 3 days")

---

#### 21. Collaborative Report Workspace
**Concept:** Two researchers working together on a coordinated disclosure can co-own a report.

**Design:**
- `POST /reports/{id}/invite-collaborator` → adds a second researcher to the report
- Both can edit, add comments, add bugs
- Bounty split: defined percentage split stored on the report
- Frontend: collaborator panel in report detail with split configuration

---

#### 22. Org Security Benchmark Score
**Concept:** Give each organization a "Security Posture Score" based on their bug bounty activity.

**Design:**
- Computed monthly by Celery beat: factors include MTTR, number of programs, bounty pool size, researcher satisfaction ratings
- Score: A/B/C/D/F grade
- Displayed on org profile page + admin organizations view
- Orgs can share their score as a badge (marketing value)

---

#### 23. API Bug Bounty Templates
**Concept:** One-click program creation from industry-standard templates.

**Design:**
- Pre-built program templates: "Web Application", "Mobile App", "API/Backend", "Infrastructure", "Smart Contract"
- Each template pre-fills: scope examples, out-of-scope rules, disclosure policy, reward tier suggestions
- Frontend: template gallery in `CreateProgram.jsx` as a first step

---

#### 24. Researcher Certification System
**Concept:** Researchers can earn Cypher-issued certifications for specific skills.

**Design:**
- Certifications: "Web AppSec Specialist", "API Security Expert", "Cloud Infrastructure Tester"
- Earned automatically when: researcher has N accepted reports of a specific bug type
- Displayed on public profile and researcher card
- Orgs can filter researchers by certification when inviting

---

#### 25. Threat Intelligence Feed
**Concept:** Platform-wide anonymized trend data on the most common vulnerability types, giving both researchers and orgs market intelligence.

**Design:**
- `GET /intelligence/trends` → aggregated (anonymized) stats: top bug types this month, avg severity distribution, most active industries
- Public-facing page `/intelligence` — drives SEO and demonstrates platform credibility
- Weekly digest email to all users: "This week on Cypher: 47 bugs found, 12 critical"

---

## Part 4 — Implementation Phases

### Phase A: Fix Mocks & Complete Core (4–6 weeks)
| # | Feature | Priority |
|---|---------|----------|
| 1 | Stripe payment gateway | 🔴 Critical |
| 2 | SSE real-time notifications | 🔴 Critical |
| 3 | Researcher leaderboard real data | 🔴 |
| 7 | Dashboard stats eliminate mocks | 🔴 |
| 4 | Report PDF export | 🟡 |
| 5 | Admin rate limit enforcement UI | 🟡 |

### Phase B: Standard Platform Features (3–4 weeks)
| # | Feature |
|---|---------|
| 8 | Real-time report comments (SSE) |
| 9 | Disclosure policy workflow |
| 10 | Program analytics dashboard |
| 11 | Triage internal notes + assignment |
| 13 | Duplicate detection UI feedback |
| 14 | Researcher public profile page |
| 15 | Program hall of fame |
| 16 | Scope validator (frontend) |

### Phase C: Differentiation Features (4–6 weeks)
| # | Feature |
|---|---------|
| 17 | AI report quality scorer |
| 18 | Researcher skill-match recommendations |
| 19 | Smart bounty estimator (frontend only) |
| 20 | Program SLA tracking |
| 23 | Program creation templates |
| 12 | Inbound email integration |

### Phase D: Platform Maturity (6–8 weeks)
| # | Feature |
|---|---------|
| 21 | Collaborative report workspace |
| 22 | Org security benchmark score |
| 24 | Researcher certification system |
| 25 | Threat intelligence feed |

---

## Part 5 — Decision Log

| Decision | Alternatives | Chosen | Rationale |
|----------|-------------|--------|-----------|
| Real-time: SSE vs WebSocket | WebSocket (bi-directional, complex) vs SSE (simple, one-way) | **SSE first** | Lower infra cost, sufficient for notifications; WebSocket when comments need real-time typing |
| Payment: Stripe vs PayPal vs local gateway | All three options from ROADMAP Open Questions | **Stripe** | Best DX, global reach, supports payouts to researchers, strong webhook system |
| PDF export: weasyprint vs reportlab vs puppeteer | All viable | **weasyprint** | HTML-to-PDF fits existing Jinja template pattern, no headless Chrome needed |
| Leaderboard privacy | Show exact earnings vs show range | **Show range** | Protects researcher income data from competitors |

---

## Open Questions (Need Your Input)

1. **Payment geography:** Is Stripe available and sufficient for your Egyptian market users? Or do you need a local gateway (Fawry, PayMob) alongside Stripe for org payment collection?
2. **Phase priority:** Which phase do you want to tackle first — Phase A (fixing mocks) or is there a specific differentiation feature (Phase C/D) you want to demo?
3. **Public leaderboard scope:** Should the leaderboard be publicly visible (no login) to drive researcher recruitment, or private (logged-in users only)?
4. **Notification real-time:** Is the notif bell polling sufficient for now, or is SSE a must-have before anything else?

---

> **Next Step:** Confirm or correct this plan, then we can generate a detailed implementation checklist for any specific phase.
