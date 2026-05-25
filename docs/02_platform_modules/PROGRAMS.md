# Programs — Bug Bounty Program Management

## Document Metadata
- **Type:** Module Reference
- **Tags:** `programs`, `bounty`, `scope`, `rewards`, `lifecycle`
- **Related Links:** [PROGRAM_STATES.md](../08_flows_and_states/PROGRAM_STATES.md), [ORGANIZATION.md](ORGANIZATION.md)
- **Last Updated:** 2026-05-23

---

## 1. Program Lifecycle

```mermaid
graph TD
    Create[Org Creates Program] --> Config[Configure Scope + Rewards]
    Config --> Submit[Submit for Admin Review]
    Submit --> Approve{Admin Approves?}
    Approve -->|Yes| Publish[Program Published]
    Approve -->|No| Revise[Return for Corrections]
    Revise --> Config
    Publish --> Active[Accepting Applications]
    Active --> Close[Org Closes Program]
    Close --> Archive[Archived]
```

---

## 2. Program Types

| Type | Visibility | Access | VPN Required |
|---|---|---|---|
| **Public** | Listed on Explore page | Any verified researcher can apply | Optional |
| **Private (Invite-Only)** | Hidden from search | Org manually invites researchers | Optional |
| **VPN-Required** | Listed or private | Researcher must pass 5-phase VPN gate | Yes |

---

## 3. Program Configuration

### Scope Definition
```json
{
  "in_scope": [
    { "asset": "*.acme.com", "type": "web_application" },
    { "asset": "api.acme.com", "type": "api" },
    { "asset": "10.0.0.0/24", "type": "network" }
  ],
  "out_of_scope": [
    { "asset": "admin.acme.com", "reason": "Production admin panel" },
    { "asset": "legacy.acme.com", "reason": "Deprecated system" }
  ],
  "allowed_testing": ["sql_injection", "xss", "broken_auth", "idor", "ssrf"],
  "forbidden_testing": ["dos", "ddos", "physical", "social_engineering"]
}
```

### Reward Structure
| Severity | Min Bounty | Max Bounty | Default |
|---|---|---|---|
| CRITICAL | $500 | $50,000 | $5,000 |
| HIGH | $250 | $25,000 | $2,000 |
| MEDIUM | $100 | $10,000 | $500 |
| LOW | $50 | $5,000 | $100 |
| INFORMATIONAL | $0 | $500 | $0 |

Organizations configure their own reward ranges within platform minimums.

---

## 4. Program Settings

| Setting | Type | Description |
|---|---|---|
| `max_researchers` | Integer | Maximum concurrent researchers (0 = unlimited) |
| `auto_accept_applications` | Boolean | Skip manual review of applications |
| `require_nda` | Boolean | Require NDA signing before access |
| `require_vpn` | Boolean | Require VPN session for testing |
| `response_sla_hours` | Integer | Max hours to respond to submissions |
| `program_start_date` | Date | When program opens |
| `program_end_date` | Date | When program auto-expires |
| `escrow_required` | Boolean | Require escrow funding before publishing |

---

## 5. Application Handshake (3-Way)

```mermaid
sequenceDiagram
    autonumber
    actor R as Researcher
    participant P as Platform
    actor O as Organization

    R ->> P: Apply to Program
    P ->> O: Application Notification
    O ->> P: Select / Reject Researcher
    P ->> R: Selection Notification
    R ->> P: Accept + Sign NDA
    P ->> O: NDA Signed Notification
    O ->> P: Fund Escrow
    P ->> R: Access Granted (VPN Config if needed)
```
