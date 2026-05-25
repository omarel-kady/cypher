# KPIs — Platform Performance Metrics & Targets

## Document Metadata
- **Type:** Business Reference
- **Tags:** `kpis`, `metrics`, `performance`, `targets`, `analytics`
- **Related Links:** [REPUTATION.md](../02_platform_modules/REPUTATION.md), [ADMIN.md](../02_platform_modules/ADMIN.md)
- **Last Updated:** 2026-05-23

---

## 1. Platform Health KPIs

| Metric | Definition | Target | Measurement |
|---|---|---|---|
| **MTTR** | Mean Time to Triage Resolution | < 48 hours | From SUBMITTED → triage decision |
| **MTTP** | Mean Time to Payout | < 7 days | From ACCEPTED → PAID |
| **API Uptime** | Backend availability | 99.5% | Health check monitoring |
| **API Response Time (P95)** | 95th percentile response time | < 500ms | Endpoint latency tracking |

---

## 2. Researcher KPIs

| Metric | Definition | Target | Tracked In |
|---|---|---|---|
| **Acceptance Rate** | % of submitted reports accepted | > 40% | researcher profile |
| **Avg Severity** | Average severity of accepted reports | — | reputation system |
| **Response Time** | Time to respond to NEEDS_INFO requests | < 48 hours | report timeline |
| **Duplicate Rate** | % of submissions flagged as duplicate | < 15% | AI pipeline logs |
| **KYC Completion** | % of registered researchers who complete KYC | > 70% | onboarding funnel |

---

## 3. Organization KPIs

| Metric | Definition | Target | Tracked In |
|---|---|---|---|
| **Program Fill Rate** | % of program slots filled by researchers | > 60% | program analytics |
| **Payout Authorization Time** | Time from ACCEPTED → org authorizes | < 72 hours | finance timeline |
| **Dispute Rate** | % of payouts disputed | < 5% | dispute logs |
| **Researcher Satisfaction** | Average review score from researchers | > 4.0 / 5.0 | reviews system |
| **Escrow Utilization** | % of escrow funds released as bounties | > 50% | ledger analytics |

---

## 4. AI Pipeline KPIs

| Metric | Definition | Target | Tracked In |
|---|---|---|---|
| **AI Accuracy** | % of AI severity matching staff final decision | > 75% | override logs |
| **Duplicate Precision** | % of flagged duplicates confirmed by staff | > 80% | duplicate logs |
| **Pipeline Latency** | Total AI processing time per report | < 25 seconds | task metrics |
| **NIM Availability** | % of time NIM API is responsive | > 95% | health checks |
| **False Positive Rate** | % of non-duplicates flagged as duplicate | < 10% | override logs |

---

## 5. Financial KPIs

| Metric | Definition | Target |
|---|---|---|
| **Total Bounties Paid** | Sum of all bounty payouts (monthly) | Growth trend |
| **Platform Revenue** | Sum of platform fees collected | Growth trend |
| **Average Bounty** | Mean payout per accepted report | > $500 |
| **Withdrawal Fulfillment** | % of withdrawals processed within 48h | > 95% |
| **Escrow Balance** | Total funds held in escrow across programs | Monitoring only |

---

## 6. Admin Dashboard Metrics

The admin command center displays real-time KPIs:

```
┌────────────────────────────────────────────┐
│  📊 Platform Metrics (Last 30 Days)        │
│                                            │
│  Reports Submitted:    142                 │
│  Reports Accepted:      68  (47.9%)        │
│  Avg Triage Time:      18.5 hours          │
│  Total Payouts:        $47,200             │
│  Platform Revenue:     $4,720              │
│  Active Researchers:   89                  │
│  Active Programs:      12                  │
│  AI Accuracy:          78.3%               │
│  API Uptime:           99.7%               │
└────────────────────────────────────────────┘
```
