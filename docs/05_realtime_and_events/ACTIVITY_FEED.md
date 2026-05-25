# Activity Feed — System Event Log & Audit Feed

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `activity`, `feed`, `audit`, `events`, `log`
- **Related Links:** [AUDIT_LOGGING.md](../04_security_and_vpn/AUDIT_LOGGING.md), [WEBSOCKETS.md](WEBSOCKETS.md)
- **Last Updated:** 2026-05-23

---

## 1. Feed Architecture

```mermaid
graph TD
    Action[User/System Action] --> Logger[Audit Logger Middleware]
    Logger --> DB[(audit_logs table)]
    Logger --> Redis[Redis Pub/Sub: org:ID:activity]
    Redis --> WS[WebSocket Broadcast]
    WS --> Dashboard[Dashboard Activity Panel]
```

---

## 2. Activity Event Schema

```json
{
  "id": "uuid",
  "actor_id": "uuid",
  "actor_role": "researcher",
  "action": "report.submitted",
  "target_type": "vulnerability_report",
  "target_id": "uuid",
  "metadata": {
    "program_name": "Acme Web Security",
    "severity": "HIGH"
  },
  "ip_address": "192.168.1.100",
  "created_at": "2026-05-20T18:38:00Z"
}
```

---

## 3. Activity Types by Module

### Reports
| Action | Description |
|---|---|
| `report.created` | Researcher saved a draft report |
| `report.submitted` | Researcher submitted for review |
| `report.triaged` | Staff completed triage decision |
| `report.accepted` | Report confirmed as valid |
| `report.rejected` | Report marked invalid |
| `report.paid` | Bounty released to researcher |

### Programs
| Action | Description |
|---|---|
| `program.created` | Org created a new program |
| `program.published` | Program made public |
| `program.closed` | Program closed by org |

### Users
| Action | Description |
|---|---|
| `user.registered` | New user registration |
| `user.kyc_submitted` | KYC documents uploaded |
| `user.kyc_approved` | Admin approved KYC |
| `user.suspended` | Admin suspended account |
| `user.login` | Successful login |
| `user.mfa_verified` | MFA challenge completed |

### Finance
| Action | Description |
|---|---|
| `escrow.funded` | Org deposited escrow funds |
| `payout.authorized` | Org authorized bounty release |
| `withdrawal.requested` | Researcher requested withdrawal |
| `withdrawal.approved` | Admin approved withdrawal |

### VPN
| Action | Description |
|---|---|
| `vpn.session_started` | VPN tunnel activated |
| `vpn.session_terminated` | VPN tunnel closed |
| `vpn.anomaly_detected` | Suspicious traffic flagged |

---

## 4. Feed Visibility by Role

| Role | Visible Activity |
|---|---|
| **Researcher** | Own actions only (reports, applications, wallet) |
| **Org Member** | All activity within their org scope |
| **Triage Staff** | Queue activity + assigned reports |
| **Admin** | All platform activity (global feed) |

---

## 5. Retention Policy

| Log Type | Retention |
|---|---|
| Security events (login, MFA, suspension) | 2 years |
| Report activity | 1 year |
| Financial activity | 5 years (compliance) |
| General activity | 6 months |
