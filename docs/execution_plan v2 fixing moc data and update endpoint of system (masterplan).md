# Cypher Platform — Execution Plan

## Document Metadata
- **Type:** Planning Artifact
- **Tags:** `documentation`, `execution-plan-v2-fixing-moc-data-and-update-endpoint-of-system-masterplan`, `cypher`, `planning`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> **Historical execution artifact:** this plan was generated as a gap-closure checklist and may include tasks that are already completed or superseded. Refer to current docs (`README.md`, `API.md`, `CONTEXT.md`) for live behavior.

> **Created:** 2026-04-30 | **Skill:** executing-plans
> **Scope:** All phases (A → D), excluding Stripe payment gateway (#1)

---

## Phase A — Fix Mocks & Complete Core

### A1: Researcher Leaderboard — Real Data
**Goal:** Replace mock/empty leaderboard with real DB-driven ranked list.

**Backend Tasks:**
- [ ] Add `GET /users/leaderboard` endpoint in `users.py` returning top 50 researchers ordered by `reputation_score DESC`
- [ ] Query joins: `researcher` → `user` → `wallet` to get `total_earnings`, count accepted reports from `vulnerability_report`, count distinct programs from `program_researcher`
- [ ] Add badge tier computation: Bronze (0-25), Silver (25-50), Gold (50-75), Platinum (75+) based on `reputation_score`
- [ ] Mask earnings as ranges: "$0-500", "$500-2k", "$2k-10k", "$10k+" instead of exact amounts
- [ ] Add optional `?period=monthly|quarterly|all_time` query param

**Frontend Tasks:**
- [ ] Update `pages/shared/Leaderboard.jsx` to call `GET /users/leaderboard`
- [ ] Build ranked list with: rank #, avatar, username, reputation score, badge tier icon, earnings range, reports accepted count
- [ ] Add Framer Motion stagger animation for list items
- [ ] Add badge tier filter tabs (All / Bronze / Silver / Gold / Platinum)
- [ ] Responsive mobile layout

**Verification:**
- [ ] Endpoint returns real data from seeded researchers
- [ ] Badge tiers compute correctly
- [ ] Page renders without errors

---

### A2: Dashboard Stats — Eliminate All Mocks
**Goal:** Replace all hardcoded/mock stat values across 5 dashboards with real DB queries.

**Backend Tasks:**
- [ ] Add `GET /admin/stats` endpoint in `admin.py`:
  - `total_users`, `total_researchers`, `total_orgs`, `total_staff`
  - `total_reports`, `reports_by_status` (dict), `total_bugs`, `bugs_by_severity` (dict)
  - `total_programs`, `active_programs`
  - `total_revenue` (sum of platform fees from `bounty_payout`)
  - `total_payouts` (sum of researcher amounts)
  - `pending_kyc_count`, `pending_disputes_count`
- [ ] Add `GET /orgs/{org_id}/dashboard-stats` endpoint in `organizations.py`:
  - `program_count`, `active_program_count`
  - `total_researchers` (distinct across programs)
  - `open_reports`, `resolved_reports`
  - `total_bounties_paid`, `avg_resolution_days`
- [ ] Add `GET /users/me/researcher-stats` endpoint in `users.py`:
  - `total_earnings`, `pending_earnings`
  - `reports_submitted`, `reports_accepted`, `reports_rejected`
  - `active_programs`, `reputation_score`, `badge_tier`
- [ ] Add `GET /triage/dashboard-stats` endpoint in `triage.py`:
  - `queue_depth` (PENDING triage count)
  - `avg_resolution_hours`, `resolved_today`, `resolved_this_week`
  - `by_severity` breakdown

**Frontend Tasks:**
- [ ] Update `pages/admin/Dashboard.jsx` — replace all mock stats with `GET /admin/stats`
- [ ] Update `pages/admin/CommandCenter.jsx` — wire live metrics from same endpoint
- [ ] Update `pages/org/Dashboard.jsx` — call `GET /orgs/{id}/dashboard-stats`
- [ ] Update `pages/researcher/Dashboard.jsx` — call `GET /users/me/researcher-stats`
- [ ] Update `pages/triage/Dashboard.jsx` — call `GET /triage/dashboard-stats`
- [ ] Add TanStack Query hooks with 30s stale time for auto-refresh
- [ ] Keep existing premium UI components, just swap data source

**Verification:**
- [ ] Each dashboard loads real counts from DB
- [ ] Zero hardcoded numbers remain in any dashboard component
- [ ] Stats update when new data is created (submit report → count increments)

---

### A3: SSE Real-Time Notifications
**Goal:** Push notifications to browser in real-time via Server-Sent Events.

**Backend Tasks:**
- [ ] Create `routers/sse.py` with `GET /notifications/stream` endpoint
- [ ] Use FastAPI `StreamingResponse` with `Content-Type: text/event-stream`
- [ ] Subscribe to Redis pub/sub channel `notifications:{user_id}`
- [ ] Modify notification creation in services to also publish to Redis channel after DB insert
- [ ] Add heartbeat ping every 15s to keep connection alive
- [ ] Add auth: extract user from JWT query param (SSE can't send headers)
- [ ] Register SSE router in `main.py`

**Frontend Tasks:**
- [ ] Update `components/NotificationBell.jsx`:
  - Open `EventSource` to `/notifications/stream?token=...`
  - On `message` event: increment unread count, show toast
  - On `error`: fall back to polling (existing behavior)
  - Close EventSource on unmount
- [ ] Update `pages/shared/MyNotifications.jsx` to prepend new SSE notifications to list
- [ ] Add connection status indicator (green dot = live, gray = polling fallback)

**Verification:**
- [ ] Create notification via admin → bell updates without refresh
- [ ] SSE reconnects automatically on disconnect
- [ ] Fallback to polling works when SSE unavailable

---

### A4: Report PDF Export
**Goal:** Export vulnerability reports as professional PDF documents.

**Backend Tasks:**
- [ ] Add `weasyprint` to `requirements.txt`
- [ ] Create HTML template `app/templates/report_pdf.html` with:
  - Cypher branding header/footer
  - Report metadata (title, researcher, program, dates, status)
  - Bug details table (type, severity with color coding, CVSS, description)
  - Triage decisions and AI analysis summary
  - Attachments index
- [ ] Add `GET /reports/{id}/export/pdf` endpoint in `reports.py`:
  - Auth check: reporter owns it OR org owns it OR staff/admin
  - Render HTML template with Jinja2
  - Convert to PDF via weasyprint
  - Return `application/pdf` with `Content-Disposition: attachment`

**Frontend Tasks:**
- [ ] Add "Export PDF" button on `pages/researcher/reports/ReportDetail.jsx`
- [ ] Add "Export PDF" button on `pages/org/reports/ReportReview.jsx`
- [ ] Download handler: fetch blob, create download link
- [ ] Loading state while PDF generates

**Verification:**
- [ ] PDF downloads successfully with all report data
- [ ] Severity colors render correctly in PDF
- [ ] Auth prevents unauthorized export

---

### A5: Admin Rate Limit Enforcement UI
**Goal:** Give admins visibility into rate limit violations and abuse scores with moderation actions.

**Backend Tasks:**
- [ ] Add to `admin.py` router:
  - `GET /admin/rate-limits` — paginated list grouped by user, with `hit_count`, `last_hit`, `endpoint`
  - `GET /admin/abuse-scores` — users sorted by `abuse_score DESC` with user details
  - `POST /admin/users/{id}/ban` — set `user.is_active = False`, audit log
  - `POST /admin/users/{id}/suspend` — set suspension with `suspended_until` timestamp
  - `POST /admin/users/{id}/unban` — reactivate user
- [ ] Add `suspended_until` column to `user` table (Alembic migration)
- [ ] Add auth middleware check: if `suspended_until > now()`, reject with 403

**Frontend Tasks:**
- [ ] Create `pages/admin/AbuseManagement.jsx` (or new tab in `Users.jsx`):
  - Top abusers table with abuse score, hit count, last violation
  - User detail flyout with violation history
  - One-click Ban / Suspend (with duration picker) / Unban actions
  - Confirmation modal before destructive actions
- [ ] Add route in `App.jsx` for admin abuse page
- [ ] Add sidebar link in admin layout

**Verification:**
- [ ] Abuse scores list loads from real DB data
- [ ] Ban action disables user login
- [ ] Suspend action auto-lifts after expiry

---

## Phase B — Standard Platform Features

### B1: Real-Time Report Comments (SSE)
**Goal:** Push new comments to open report detail pages in real-time.

**Backend Tasks:**
- [ ] Extend SSE infrastructure from A3: add channel `comments:{report_id}`
- [ ] When `report_comment` is created, publish to Redis channel
- [ ] Add `GET /reports/{id}/comments/stream` SSE endpoint
- [ ] Add `@mention` parsing: detect `@username` in comment text, create notification for mentioned user
- [ ] Add comment attachment support (optional file upload with comment)

**Frontend Tasks:**
- [ ] On `ResearcherReportDetail.jsx` and `TriageReportDetail.jsx`:
  - Open EventSource for report's comment stream
  - Prepend new comments to list without refresh
- [ ] Add `react-markdown` + `remark-gfm` for markdown rendering in comments
- [ ] Add `@mention` autocomplete (search users in program context)
- [ ] Add typing indicator (optional, can defer)

**Verification:**
- [ ] Post comment on one browser → appears in another without refresh
- [ ] @mention creates notification for mentioned user
- [ ] Markdown renders correctly

---

### B2: Disclosure Policy Workflow
**Goal:** Implement coordinated vulnerability disclosure with deadlines.

**Backend Tasks:**
- [ ] Alembic migration: add columns to `vulnerability_report`:
  - `disclosure_requested_at` (datetime, nullable)
  - `disclosure_approved_at` (datetime, nullable)
  - `disclosure_deadline` (datetime, nullable)
  - `is_publicly_disclosed` (bool, default False)
- [ ] Add `POST /reports/{id}/request-disclosure` — researcher triggers (sets deadline = now + program's disclosure_days)
- [ ] Add `POST /reports/{id}/approve-disclosure` — org approves early disclosure
- [ ] Add `POST /reports/{id}/deny-disclosure` — org denies with reason
- [ ] Add Celery beat task: daily scan for reports past deadline with auto-disclosure policy → flip `is_publicly_disclosed = True`
- [ ] Create notification on disclosure events

**Frontend Tasks:**
- [ ] Add disclosure timeline widget on report detail pages showing:
  - Request date, deadline countdown, approval status
- [ ] Add "Request Public Disclosure" button for researchers (only on RESOLVED reports)
- [ ] Add "Approve / Deny Disclosure" buttons for org members
- [ ] Visual countdown timer (days remaining)

**Verification:**
- [ ] Researcher can request disclosure on resolved report
- [ ] Org can approve/deny
- [ ] Auto-disclosure fires after deadline (test with short timer)

---

### B3: Program Analytics Dashboard
**Goal:** Give orgs visual analytics on their bug bounty programs.

**Backend Tasks:**
- [ ] Add `GET /programs/{id}/analytics` endpoint returning:
  - `bug_type_distribution`: count per bug type (XSS, SQLi, IDOR, etc.)
  - `severity_over_time`: monthly severity counts
  - `researcher_funnel`: applied → accepted → submitted → resolved counts
  - `mttr_by_severity`: mean time to resolution per severity level
  - `cost_per_bug`: avg bounty paid per bug severity
- [ ] Support `?from_date=&to_date=` query params for filtering

**Frontend Tasks:**
- [ ] Create/update `pages/org/programs/ProgramAnalytics.jsx` with recharts:
  - Pie chart: bug type distribution
  - Area chart: severity over time
  - Funnel chart: researcher engagement
  - Bar chart: MTTR by severity
  - Line chart: cost per bug trend
- [ ] Add date range picker filter
- [ ] Add route `/org/programs/:id/analytics` in App.jsx
- [ ] Link from program list and program detail pages

**Verification:**
- [ ] Charts render with real program data
- [ ] Date filter changes chart data
- [ ] Empty states handled gracefully

---

### B4: Triage Internal Notes & Assignment
**Goal:** Staff-only private notes and report assignment system.

**Backend Tasks:**
- [ ] Alembic migration: create `triage_note` table:
  - `note_id` (uuid PK), `report_id` (FK), `staff_user_id` (FK), `note_text`, `created_at`
- [ ] Add `POST /triage/{report_id}/notes` — add internal note (STAFF/ADMIN only)
- [ ] Add `GET /triage/{report_id}/notes` — list internal notes
- [ ] Add `PATCH /triage/{report_id}/assign` — assign report to specific staff member
  - Update `vulnerability_report.assigned_staff_id`
  - Create notification for assigned staff
- [ ] Add `POST /triage/{report_id}/escalate` — mark for senior review

**Frontend Tasks:**
- [ ] Add "Internal Notes" tab in `TriageReportDetail.jsx` (separate from public comments)
- [ ] Add note composer with staff-only badge
- [ ] Add "Assign To" dropdown (list of active staff members)
- [ ] Add "Escalate" button with reason field
- [ ] Visual indicator on triage queue for assigned/escalated reports

**Verification:**
- [ ] Internal notes NOT visible to researchers
- [ ] Assignment changes reflected in queue
- [ ] Escalated reports highlighted

---

### B5: Duplicate Detection UI Feedback
**Goal:** Surface AI duplicate detection results clearly in the UI.

**Backend Tasks:**
- [ ] Add `GET /reports/{id}/similar` endpoint returning top-3 similar bugs with:
  - `bug_id`, `bug_title`, `similarity_score`, `report_id`, `status`
- [ ] Ensure `similar_bug` table data is populated by `analyze_report_ai` task

**Frontend Tasks:**
- [ ] On `SubmitReport.jsx` after submission: poll `GET /reports/{id}/similar`
  - If results found: show "⚠️ Possible Duplicate Detected" banner with links
- [ ] On `TriageReportDetail.jsx`: show similar bugs panel with:
  - Similarity percentage bar
  - Link to each similar bug's report
  - Quick "Mark as Duplicate" action

**Verification:**
- [ ] Submit a report similar to existing → duplicate banner appears
- [ ] Triage sees similarity scores
- [ ] Marking as duplicate updates bug status

---

### B6: Researcher Public Profile Page
**Goal:** Public-facing researcher profiles (opt-in).

**Backend Tasks:**
- [ ] Add `profile_is_public` boolean column to `researcher` (Alembic migration, default False)
- [ ] Add `GET /researchers/{id}/public` endpoint (no auth required):
  - Returns: username, bio, skills, reputation_score, badge_tier, resolved_count
  - Returns 404 if `profile_is_public = False`
- [ ] Add toggle in settings: `PATCH /users/me/settings` with `profile_is_public` field

**Frontend Tasks:**
- [ ] Create `pages/public/ResearcherProfile.jsx` — accessible at `/researchers/:id`
  - Avatar, username, bio, skills tags
  - Reputation score with badge tier
  - Stats: reports resolved, programs participated
  - NO earnings displayed
- [ ] Add "Make Profile Public" toggle in `pages/shared/Settings.jsx`
- [ ] Add route in App.jsx (public, no auth)

**Verification:**
- [ ] Public profile loads without login
- [ ] Private profiles return 404
- [ ] Toggle works in settings

---

### B7: Program Hall of Fame
**Goal:** Public acknowledgement page for researchers who found bugs.

**Backend Tasks:**
- [ ] Add `hall_of_fame_opt_in` boolean to `researcher` (default True)
- [ ] Add `GET /programs/{id}/hall-of-fame` endpoint (public):
  - List researchers with ACCEPTED reports on this program
  - Filter out researchers with `hall_of_fame_opt_in = False`
  - Return: username, avatar, badge_tier, bugs_found_count

**Frontend Tasks:**
- [ ] Create Hall of Fame section on program detail page (public view)
- [ ] Ranked list with avatars and badge icons
- [ ] Add opt-out toggle in researcher settings

**Verification:**
- [ ] Hall of fame shows real researchers
- [ ] Opted-out researchers excluded
- [ ] Empty state for programs with no accepted reports

---

### B8: Scope Validator (Frontend Only)
**Goal:** Help researchers check if a target is in-scope before testing.

**Frontend Tasks:**
- [ ] On Program Detail page, add "Check Scope" input field
- [ ] Load program's scope list from existing API
- [ ] Client-side matching logic:
  - URL matching: regex against `asset_identifier` patterns
  - IP matching: CIDR range check for IP-type scopes
  - Wildcard support: `*.example.com`
- [ ] Display result: ✅ In Scope (green) / ❌ Out of Scope (red) / ❓ Unknown (gray)
- [ ] Show which scope rule matched

**Verification:**
- [ ] Type in-scope URL → green result
- [ ] Type out-of-scope URL → red result
- [ ] Unknown domain → gray result

---

## Phase C — Differentiation Features

### C1: AI Report Quality Scorer
**Goal:** AI scores report writeup quality before triage sees it.

**Backend Tasks:**
- [ ] Extend `ai_tasks.py`: after submission, call NIM to score report quality
- [ ] Scoring dimensions: Reproducibility (1-5), Evidence Quality (1-5), Description Clarity (1-5)
- [ ] Alembic migration: add to `vulnerability_report`:
  - `quality_score_reproducibility` (int, nullable)
  - `quality_score_evidence` (int, nullable)
  - `quality_score_clarity` (int, nullable)
  - `quality_score_overall` (float, nullable)
- [ ] Store scores after AI analysis completes
- [ ] Fallback: skip scoring if NIM unavailable

**Frontend Tasks:**
- [ ] Show "Report Quality Score" bar on researcher report detail (after submission)
- [ ] Show quality score in triage queue — low-quality reports visually deprioritized
- [ ] Color coding: green (4-5), yellow (3), red (1-2)

**Verification:**
- [ ] Submit report → quality scores appear after async processing
- [ ] Triage queue shows quality indicators
- [ ] Graceful handling when AI unavailable

---

### C2: Researcher Skill-Match Recommendations
**Goal:** Recommend programs matching researcher's declared skills.

**Backend Tasks:**
- [ ] Add `GET /programs/recommended` endpoint:
  - Load researcher's `vulnerability_types`, `technology_skills`, `asset_types`
  - Query PUBLISHED programs
  - Score: keyword overlap between researcher skills and program scope/description/tags
  - Return top 10 matches with match_score

**Frontend Tasks:**
- [ ] Add "Recommended for You" section on Researcher Dashboard
- [ ] Show matched programs with match percentage badge
- [ ] "Why recommended" tooltip showing matched skills
- [ ] Link to program detail

**Verification:**
- [ ] Researcher with web skills → web programs recommended
- [ ] Empty state when no matches
- [ ] Recommendations update when researcher updates skills

---

### C3: Smart Bounty Estimator (Frontend Only)
**Goal:** Show estimated bounty range as researcher fills out report form.

**Frontend Tasks:**
- [ ] In `SubmitReport.jsx`, as researcher selects `bug_type` and `severity`:
  - Fetch program's `reward_config` (already loaded)
  - Compute estimate from severity tier ranges
  - Display: "💰 Estimated bounty: $500 – $2,000 (HIGH severity)"
- [ ] Show historical average if available (from program analytics)
- [ ] Animate the estimate appearance with Framer Motion
- [ ] Update dynamically as severity selection changes

**Verification:**
- [ ] Select HIGH severity → shows HIGH bounty range from program config
- [ ] Change severity → estimate updates
- [ ] Programs without reward config → no estimate shown

---

### C4: Program SLA Tracking
**Goal:** Track and surface org response time commitments.

**Backend Tasks:**
- [ ] Alembic migration: add to `program_setting`:
  - `sla_initial_response_days` (int, nullable)
  - `sla_resolution_days` (int, nullable)
- [ ] Add Celery beat task (daily): check reports past SLA threshold
  - Create `SLA_BREACH` notification for org + admin
- [ ] Add `GET /programs/{id}/sla-compliance` endpoint:
  - `total_reports`, `within_sla_count`, `breached_count`, `compliance_percentage`

**Frontend Tasks:**
- [ ] Add SLA configuration fields in program settings (CreateProgram/EditProgram)
- [ ] Add SLA compliance gauge on `OrgDashboard.jsx`
- [ ] Researcher view: SLA indicator on submitted reports ("Response due in 3 days")
- [ ] Admin view: SLA breaches highlighted in red

**Verification:**
- [ ] SLA breach notification fires when deadline passes
- [ ] Compliance gauge shows correct percentage
- [ ] Researcher sees countdown on their reports

---

### C5: Program Creation Templates
**Goal:** One-click program creation from industry templates.

**Backend Tasks:**
- [ ] Create `app/data/program_templates.json` with 5 templates:
  - Web Application, Mobile App, API/Backend, Infrastructure, Smart Contract
  - Each pre-fills: scope examples, out-of-scope rules, disclosure policy, reward tiers
- [ ] Add `GET /programs/templates` endpoint returning template list
- [ ] Modify `POST /programs` to accept optional `template_id` that pre-fills fields

**Frontend Tasks:**
- [ ] Add template gallery as first step in `CreateProgram.jsx`
- [ ] Template cards with icon, name, description, scope preview
- [ ] "Start from Scratch" option
- [ ] Selected template pre-fills form fields (editable)

**Verification:**
- [ ] Select template → form pre-filled with correct data
- [ ] All fields remain editable after template selection
- [ ] Start from scratch → empty form

---

### C6: Inbound Email Integration
**Goal:** Researchers can reply to report notifications via email.

**Backend Tasks:**
- [ ] Add `reply-to: reports+{report_id}@cypher.com` header to all report notification emails
- [ ] Create `POST /webhooks/email-inbound` endpoint (Resend/SendGrid inbound parse)
  - Parse sender email → match to user
  - Parse subject/headers → extract report_id
  - Create `report_comment` from email body
  - Notify other participants
- [ ] Add webhook secret verification

**Frontend Tasks:**
- [ ] No frontend changes needed (comments appear via existing UI + SSE from B1)

**Verification:**
- [ ] Reply to notification email → comment appears on report
- [ ] Invalid sender email → rejected
- [ ] Webhook validates signature

---

## Phase D — Platform Maturity

### D1: Collaborative Report Workspace
**Goal:** Two researchers can co-own a vulnerability report.

**Backend Tasks:**
- [ ] Alembic migration: create `report_collaborator` table:
  - `id` (PK), `report_id` (FK), `researcher_id` (FK), `bounty_split_percent` (int), `invited_at`, `accepted_at`, `status` (PENDING/ACCEPTED/DECLINED)
- [ ] Add `POST /reports/{id}/invite-collaborator` — invite by researcher_id or email
- [ ] Add `POST /reports/{id}/collaborators/{id}/accept` — accept invitation
- [ ] Modify report permissions: collaborators can edit, add comments, add bugs
- [ ] Add bounty split configuration: `PATCH /reports/{id}/bounty-split`
- [ ] Modify payout logic: split bounty per configured percentages

**Frontend Tasks:**
- [ ] Add collaborator panel on report detail page
- [ ] Invite collaborator modal (search by username)
- [ ] Bounty split slider/input (must total 100%)
- [ ] Collaborator badge on report cards

**Verification:**
- [ ] Invite → accept → both can edit report
- [ ] Bounty splits correctly on payout
- [ ] Declined invite doesn't grant access

---

### D2: Org Security Benchmark Score
**Goal:** Monthly computed security posture grade for each organization.

**Backend Tasks:**
- [ ] Alembic migration: create `org_benchmark` table:
  - `id` (PK), `organization_id` (FK), `period` (date), `grade` (A-F), `mttr_score`, `program_count_score`, `bounty_pool_score`, `researcher_satisfaction_score`, `overall_score` (float), `computed_at`
- [ ] Add Celery beat task (monthly): compute benchmark for each org
  - Factors: MTTR, number of programs, bounty pool size, avg review rating
  - Grade: A (80+), B (60-80), C (40-60), D (20-40), F (<20)
- [ ] Add `GET /orgs/{id}/benchmark` endpoint
- [ ] Add `GET /admin/benchmarks` for admin overview

**Frontend Tasks:**
- [ ] Add benchmark grade badge on org dashboard
- [ ] Grade breakdown chart showing factor contributions
- [ ] Admin view: all org benchmarks ranked
- [ ] "Share Badge" button for marketing

**Verification:**
- [ ] Monthly computation produces correct grades
- [ ] Grade displayed on org dashboard
- [ ] Admin can view all org benchmarks

---

### D3: Researcher Certification System
**Goal:** Auto-earned certifications based on accepted report patterns.

**Backend Tasks:**
- [ ] Alembic migration: create `researcher_certification` table:
  - `id` (PK), `researcher_id` (FK), `certification_type` (enum), `earned_at`, `report_count` (int supporting evidence)
- [ ] Define certifications: "Web AppSec Specialist" (5+ XSS/SQLi), "API Security Expert" (5+ API bugs), "Cloud Tester" (5+ cloud infra bugs)
- [ ] Add Celery task: after report accepted, check if researcher qualifies for new cert
- [ ] Add `GET /researchers/{id}/certifications` endpoint
- [ ] Add certification filter to researcher search for org invitations

**Frontend Tasks:**
- [ ] Display certifications on researcher profile (public + private)
- [ ] Certification badge icons on researcher cards
- [ ] "New Certification Earned!" notification + celebration animation
- [ ] Org can filter researchers by certification when inviting

**Verification:**
- [ ] 5th accepted XSS report → "Web AppSec Specialist" cert earned
- [ ] Cert appears on profile
- [ ] Org can filter by cert

---

### D4: Threat Intelligence Feed
**Goal:** Platform-wide anonymized vulnerability trend data.

**Backend Tasks:**
- [ ] Add `GET /intelligence/trends` endpoint (public):
  - Top bug types this month (anonymized counts)
  - Severity distribution trend (last 6 months)
  - Most active industries
  - Total bugs found / resolved this month
- [ ] Add weekly digest Celery beat task: email all users summary stats
- [ ] Cache results in Redis (1-hour TTL)

**Frontend Tasks:**
- [ ] Create `pages/public/ThreatIntelligence.jsx` at `/intelligence`
- [ ] Charts: bug type ranking bar chart, severity trend area chart, industry pie chart
- [ ] Key stats cards: total bugs this month, avg resolution time, active researchers
- [ ] SEO: meta tags, structured data for search visibility
- [ ] Add to public navigation

**Verification:**
- [ ] Page loads without auth
- [ ] Charts show real anonymized data
- [ ] Weekly email sends successfully

---

## Execution Order Summary

| Batch | Tasks | Dependencies |
|-------|-------|-------------|
| **Batch 1** | A1 (Leaderboard), A2 (Dashboard Stats) | None — independent |
| **Batch 2** | A3 (SSE Notifications), A5 (Rate Limit UI) | None |
| **Batch 3** | A4 (PDF Export) | None |
| **Batch 4** | B1 (RT Comments), B4 (Triage Notes) | A3 (SSE infra) |
| **Batch 5** | B2 (Disclosure), B5 (Duplicate UI) | None |
| **Batch 6** | B3 (Program Analytics), B6 (Public Profile), B7 (Hall of Fame) | None |
| **Batch 7** | B8 (Scope Validator), C3 (Bounty Estimator) | None (frontend only) |
| **Batch 8** | C1 (Quality Scorer), C2 (Skill Match) | None |
| **Batch 9** | C4 (SLA Tracking), C5 (Templates) | None |
| **Batch 10** | C6 (Inbound Email) | B1 (comment infra) |
| **Batch 11** | D1 (Collaborative Reports), D2 (Benchmark) | None |
| **Batch 12** | D3 (Certifications), D4 (Intelligence Feed) | None |

---

> **Next Step:** Say "start batch 1" and I'll begin implementing A1 + A2. After each batch I'll report what was done and wait for your feedback before continuing.
