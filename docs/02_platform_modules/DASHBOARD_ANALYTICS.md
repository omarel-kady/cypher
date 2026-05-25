# Unified Dashboard, Analytics & Data Science Manual

## Document Metadata
- **Type:** Analytics, Product Intelligence & UX Specification
- **Tags:** `dashboard`, `analytics`, `data-science`, `researcher`, `organization`, `triage`, `admin`, `command-center`
- **Relationships:** Defines the shared dashboard layer used across all role-based portals, plus the all-in-one Admin Command Center.
- **Related Links:** [RESEARCHER.md](RESEARCHER.md), [ORGANIZATION.md](ORGANIZATION.md), [TRIAGE.md](TRIAGE.md), [ADMIN.md](ADMIN.md), [AI_PIPELINES.md](../03_ai_and_automation/AI_PIPELINES.md), [KPIS.md](../07_business_and_operations/KPIS.md)
- **Last Updated:** 2026-05-23

---

## 1. Purpose

This document defines one unified analytics and dashboard strategy for the Cypher platform.

The goal is to make the data understandable and actionable for:

*   **Researchers** who need to track performance, earnings, reputation, and program progress.
*   **Organizations** who need to track security posture, program health, payouts, and response speed.
*   **Triage Staff** who need to manage queue pressure, SLA risk, duplicates, and AI-assisted review quality.
*   **Administrators** who need a full operational command center covering safety, finance, AI, staff load, compliance, and platform health.

This file is the single source of truth for how **data analysis**, **data science**, and **dashboard UX** should work together.

---

## 2. Core Design Principle

Every dashboard in Cypher should answer four questions:

1.  **What is happening now?**
2.  **Why is it happening?**
3.  **What is likely to happen next?**
4.  **What action should the user take?**

That means each role dashboard should combine:

*   **Operational Metrics:** counts, statuses, queues, balances, approval states.
*   **Analytical Metrics:** trends, averages, ratios, conversion rates, distributions.
*   **Data Science Insights:** predictions, anomaly detection, similarity detection, confidence scores, ranking logic.
*   **Action Triggers:** links, approvals, escalation buttons, filters, alerts, and recommended next steps.

---

## 3. Shared Dashboard Architecture

```mermaid
graph TD
    A[PostgreSQL Core Data] --> B[Analytics Views / Aggregations]
    A --> C[Operational APIs]
    A --> D[ML Feature Builders]

    D --> E[Prediction Services]
    E --> F[Severity / Duplicate / Confidence Scores]

    B --> G[Role Dashboards]
    C --> G
    F --> G

    G --> H[Researcher Dashboard]
    G --> I[Organization Dashboard]
    G --> J[Triage Dashboard]
    G --> K[Admin Command Center]
```

### Shared Input Data

*   User and role records
*   KYC and KYB verification records
*   Program applications and activation states
*   Reports, duplicates, severity outcomes, and payout states
*   AI pipeline outputs and confidence values
*   Wallet, escrow, fees, and withdrawal ledgers
*   Notifications, disputes, moderation actions, and audit logs
*   VPN provisioning and compliance states

### Shared Dashboard Capabilities

*   Global date range filters
*   Saved views by role
*   Drill-down from KPI card to table view
*   Trend lines over daily, weekly, monthly windows
*   Export to CSV or PDF for authorized roles
*   Realtime counters for queues, incidents, and urgent approvals

---

## 4. Data Analysis Layer

The analytics layer should calculate consistent platform metrics rather than letting each page invent its own logic.

### Common KPI Types

*   **Volume Metrics:** total reports, active programs, queued reviews, withdrawals, disputes.
*   **Velocity Metrics:** average time to first response, triage completion time, payout completion time, KYB/KYC approval time.
*   **Quality Metrics:** accepted rate, false-positive rate, duplicate rate, SLA compliance rate, AI-human agreement rate.
*   **Financial Metrics:** escrow held, payouts released, fees earned, withdrawal volume, average bounty by severity.
*   **Trust Metrics:** reputation growth, verification completion, dispute frequency, abuse score movement.

### Common Aggregation Windows

*   Last 24 hours
*   Last 7 days
*   Last 30 days
*   Current quarter
*   All time

### Core Comparative Views

*   Current period vs previous period
*   Program vs platform average
*   Team member vs team average
*   AI recommendation vs final human decision

---

## 5. Data Science Layer

Cypher should not stop at descriptive analytics. The dashboard layer should expose practical data science outputs that help users act faster and better.

### Data Science Use Cases

*   **Severity Prediction:** predict likely final severity from report content and metadata.
*   **Duplicate Detection:** highlight similar historical reports using embedding and TF-IDF similarity.
*   **Confidence Scoring:** estimate whether the AI decision is reliable enough for auto-routing or requires human review.
*   **Abuse / Fraud Monitoring:** flag suspicious submission patterns, rating abuse, fake identities, or payout anomalies.
*   **Queue Forecasting:** estimate triage congestion and SLA breach risk.
*   **Researcher Ranking:** rank researchers using acceptance quality, impact, consistency, and trust.
*   **Organization Maturity Scoring:** estimate org responsiveness, remediation discipline, and payout fairness.

### Rules for Showing Data Science Outputs

*   Never show a prediction without also showing a confidence score.
*   Never replace the human final decision for high-risk workflows.
*   Every model output should include a reason summary or feature explanation when possible.
*   Admin and triage users should be able to compare AI output with final human outcome.
*   Low-confidence outputs should trigger review workflows, not silent automation.

---

## 6. Researcher Dashboard

*   **Primary Route:** `/researcher/dashboard`
*   **Goal:** help researchers understand progress, quality, earnings, and next opportunities.

### Main Dashboard Cards

*   Total submitted reports
*   Accepted reports
*   Duplicate reports
*   Current reputation score
*   Wallet balance
*   Pending payouts
*   Active program slots
*   VPN-enabled private programs

### Charts and Views

*   Report outcomes by month
*   Earnings by month and severity
*   Acceptance rate trend
*   Reputation trend over time
*   Program application pipeline:
    *   Applied
    *   Selected
    *   NDA pending
    *   Escrow pending
    *   Active

### Data Science Panels

*   Personal performance benchmark against platform average
*   Predicted report quality signals before final submission
*   Skill area insights:
    *   web
    *   api
    *   mobile
    *   network
*   Recommended programs based on past accepted report categories

### Required Actions

*   Complete KYC
*   Fix reports in `NEEDS_INFO`
*   Claim pending payout steps
*   Finish VPN compliance steps

---

## 7. Organization Dashboard

*   **Primary Route:** `/org/dashboard`
*   **Goal:** help organizations understand security program performance, triage efficiency, cost, and remediation effectiveness.

### Main Dashboard Cards

*   Total active programs
*   Open reports
*   Accepted vulnerabilities
*   Average time to triage
*   Average time to payout
*   Escrow balance
*   Total paid bounties
*   Organization rating / maturity score

### Charts and Views

*   Reports by severity over time
*   Report source by program
*   Mean time to acknowledge and resolve
*   Payout spend by month
*   Scope hotspot analysis by asset or domain

### Data Science Panels

*   Vulnerability trend forecast by asset type
*   Recurring weakness categories by CWE cluster
*   AI-generated remediation theme summary
*   Program health score based on:
    *   response speed
    *   payout fairness
    *   dispute frequency
    *   researcher retention

### Required Actions

*   Approve pending reports
*   Release payout on accepted findings
*   Review repeated vulnerable assets
*   Rebalance reward ranges if severity mix changes

---

## 8. Triage Dashboard

*   **Primary Route:** `/triage/dashboard`
*   **Goal:** help triage teams control queue pressure, validate decisions, and use AI safely.

### Main Dashboard Cards

*   Reports waiting in queue
*   Reports near SLA breach
*   Average triage time
*   Duplicate suspicion count
*   AI-human agreement rate
*   Rejected report count
*   Needs-info backlog
*   Staff workload distribution

### Charts and Views

*   Queue inflow vs resolved volume
*   Severity distribution by week
*   Duplicate rate by vulnerability class
*   SLA breach trend
*   Staff assignment load map

### Data Science Panels

*   Duplicate clustering and nearest-match candidates
*   Severity confidence heatmap
*   Escalation recommendations for low-confidence reports
*   Forecasted queue overload risk for next 24 to 72 hours

### Required Actions

*   Reassign overloaded reviewers
*   Prioritize critical and high-confidence findings
*   Manually review low-confidence AI verdicts
*   Investigate unusual duplicate clusters

---

## 9. Admin Command Center

*   **Primary Route:** `/admin/command-center`
*   **Goal:** provide one all-in-one control room for platform intelligence, operations, safety, finance, AI, and governance.

This is the highest-privilege dashboard in the platform and should merge data from every role.

### Main Command Center Cards

*   Total platform users by role
*   Pending KYC and KYB reviews
*   Open moderation cases
*   Active disputes
*   Triage queue pressure
*   AI system status
*   Total escrow held
*   Pending withdrawals
*   VPN active sessions
*   Critical alerts

### Core Command Center Sections

#### A. Platform Operations

*   Daily active researchers
*   Daily active organizations
*   New registrations
*   Verification funnel completion
*   Role-based activity heatmap

#### B. Security & Safety

*   Abuse score spikes
*   Banned or locked accounts
*   VPN access anomalies
*   Suspicious login patterns
*   Audit log anomaly alerts

#### C. AI & Automation

*   NVIDIA NIM availability
*   Gemini fallback usage rate
*   AI confidence distribution
*   Human override rate
*   Verification job queue depth
*   Kill-switch state: `platform:nim_enabled`

#### D. Finance & Escrow

*   Escrow currently held
*   Released payouts
*   Withdrawal pending total
*   Fee revenue trend
*   Failed payment or reconciliation anomalies

#### E. Triage & Program Health

*   Queue backlog by severity
*   Team load balance map
*   Program acceptance and rejection rates
*   Duplicate pressure index
*   Program-level risk hotspots

#### F. Executive Intelligence

*   Platform-wide KPI summary
*   Top researchers by validated impact
*   Top organizations by maturity score
*   Revenue and payout trend summary
*   Critical decisions requiring admin action today

### Admin Action Controls

*   Approve or reject KYC and KYB cases
*   Lock or unlock accounts
*   Approve AI verification jobs
*   Toggle AI kill-switch
*   Reassign staff queues
*   Approve or reject withdrawals
*   Open dispute review
*   Drill into audit logs and raw evidence

---

## 10. Recommended Dashboard Widgets

Every role dashboard should be built from reusable widgets.

### Standard Widget Types

*   KPI summary cards
*   Time-series line charts
*   Severity or status stacked bars
*   Donut charts for outcome distributions
*   Leaderboards and ranked tables
*   Heatmaps for workload or risk
*   Alert banners for urgent actions
*   AI insight cards with confidence and explanation
*   Drill-down tables with sorting and filters

### Widget Rules

*   Top row should answer current state.
*   Middle sections should explain trends and causes.
*   Bottom sections should list detailed records and actions.
*   Every visualization must map clearly to a business decision.
*   Avoid decorative charts with no operational action.

---

## 11. Access Control Rules

Not every role should see every metric.

| Dashboard Area | Researcher | Organization | Triage | Admin |
|---|---|---|---|---|
| Personal performance | Yes | No | No | Yes |
| Program health | Limited | Yes | Yes | Yes |
| Triage queue internals | No | Limited | Yes | Yes |
| AI confidence internals | No | Limited | Yes | Yes |
| Financial ledger totals | Personal only | Org only | No | Yes |
| Moderation and abuse analytics | No | No | Limited | Yes |
| Global platform analytics | No | No | Limited | Yes |

---

## 12. Data Quality Requirements

Bad analytics will damage trust faster than missing analytics.

### Required Rules

*   KPI definitions must be consistent across frontend and backend.
*   Every chart should state the date range and aggregation unit.
*   Late-arriving async task data must be labeled as delayed if needed.
*   Real-time counters should degrade gracefully when Redis or workers are unavailable.
*   AI metrics must distinguish between:
    *   predicted
    *   approved
    *   overridden
    *   failed

---

## 13. Suggested Backend Analytics Endpoints

These are recommended API patterns for a clean dashboard system.

*   `GET /analytics/researcher/overview`
*   `GET /analytics/org/overview`
*   `GET /analytics/triage/overview`
*   `GET /analytics/admin/command-center`
*   `GET /analytics/reports/trends`
*   `GET /analytics/finance/summary`
*   `GET /analytics/ai/performance`
*   `GET /analytics/security/anomalies`
*   `GET /analytics/programs/health`

Each endpoint should support:

*   `date_from`
*   `date_to`
*   `program_id`
*   `severity`
*   `status`
*   `role_scope`
*   pagination for record tables

---

## 14. Suggested Frontend Route Map

*   `/researcher/dashboard`
*   `/org/dashboard`
*   `/triage/dashboard`
*   `/admin/dashboard`
*   `/admin/command-center`
*   `/admin/analytics/ai`
*   `/admin/analytics/finance`
*   `/admin/analytics/security`
*   `/admin/analytics/programs`

---

## 15. Final Product Direction

Cypher should treat dashboards as a decision system, not just a reporting layer.

The ideal final experience is:

*   **Researchers** see how to improve quality and earnings.
*   **Organizations** see how secure and responsive their programs are.
*   **Triage Staff** see how to keep queue quality high and SLA risk low.
*   **Admins** see the entire platform in one command center with clear operational controls.

If implemented correctly, this single dashboard strategy becomes the platform's intelligence layer across product, operations, finance, trust, and AI.
