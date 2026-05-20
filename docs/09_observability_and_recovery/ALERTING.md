# Alerting — Threshold Levels & Critical Notification Routing

## Document Metadata
- **Type:** Operations Reference
- **Tags:** `alerting`, `thresholds`, `notifications`, `severity`
- **Related Links:** [MONITORING.md](MONITORING.md), [INCIDENT_RESPONSE.md](../04_security_and_vpn/INCIDENT_RESPONSE.md)
- **Last Updated:** 2026-05-20

---

## 1. Alert Severity Levels

| Level | Color | Description | Response Time |
|---|---|---|---|
| **CRITICAL** | 🔴 Red | System down or data at risk | Immediate (< 15 min) |
| **HIGH** | 🟠 Orange | Degraded service, user impact | < 1 hour |
| **MEDIUM** | 🟡 Yellow | Performance issue, no data loss | < 4 hours |
| **LOW** | 🔵 Blue | Informational, trend warning | Next business day |

---

## 2. Alert Rules

| Alert | Condition | Severity | Notify |
|---|---|---|---|
| API down | Health check fails 3x consecutive | CRITICAL | All admins (email + SMS) |
| Database unreachable | Connection pool exhausted | CRITICAL | All admins (email + SMS) |
| Redis down | Connection refused | CRITICAL | All admins (email + SMS) |
| Celery no workers | Worker count = 0 | CRITICAL | All admins (email) |
| API P95 > 2s | 95th percentile > 2000ms for 5 min | HIGH | Admin dashboard |
| Error rate > 5% | 5xx responses > 5% for 10 min | HIGH | Admin email |
| NIM rate limit | Rate limit exhausted | MEDIUM | Admin dashboard |
| Queue depth > 50 | Celery queue backlog | MEDIUM | Admin dashboard |
| Disk usage > 80% | Server disk near capacity | MEDIUM | Admin email |
| Failed logins spike | > 20 failed logins in 5 min (any IP) | HIGH | Admin email |
| KYC backlog | > 10 pending KYC reviews | LOW | Admin dashboard |

---

## 3. Notification Routing

```mermaid
graph TD
    Alert[Alert Triggered] --> Severity{Severity Level}
    Severity -->|CRITICAL| AllChannels[Email + SMS + Dashboard + In-App]
    Severity -->|HIGH| EmailDash[Email + Dashboard + In-App]
    Severity -->|MEDIUM| Dashboard[Dashboard + In-App]
    Severity -->|LOW| DashOnly[Dashboard Only]
```

---

## 4. Escalation Policy

| Time Without Acknowledgment | Action |
|---|---|
| 5 minutes (CRITICAL) | Re-notify all admins |
| 15 minutes (CRITICAL) | Escalate to super admin via SMS |
| 30 minutes (HIGH) | Re-notify + escalate |
| 1 hour (MEDIUM) | Log as unacknowledged |

---

## 5. Alert Suppression

| Rule | Description |
|---|---|
| **Deduplication** | Same alert not repeated within 5-minute window |
| **Maintenance mode** | All alerts suppressed during scheduled maintenance |
| **Flap detection** | Rapid on/off toggling → single "unstable" alert |
| **Dependency** | If DB is down, suppress all dependent alerts (API, Celery) |
