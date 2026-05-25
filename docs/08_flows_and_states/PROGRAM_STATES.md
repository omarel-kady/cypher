# Program States — Bug Bounty Program Lifecycle

## Document Metadata
- **Type:** State Machine Reference
- **Tags:** `states`, `program`, `lifecycle`, `bounty`
- **Related Links:** [PROGRAMS.md](../02_platform_modules/PROGRAMS.md), [ORGANIZATION.md](../02_platform_modules/ORGANIZATION.md)
- **Last Updated:** 2026-05-23

---

## Program State Diagram

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Org creates program

    DRAFT --> REVIEW : Org submits program for admin review
    REVIEW --> PUBLISHED : Admin approves program
    REVIEW --> DRAFT : Admin returns for corrections

    PUBLISHED --> PAUSED : Org temporarily pauses program
    PAUSED --> PUBLISHED : Org resumes program

    PUBLISHED --> CLOSED : Org closes program (manually)
    PUBLISHED --> EXPIRED : Program end date reached

    CLOSED --> PUBLISHED : Org reopens program
    CLOSED --> ARCHIVED : Org archives (permanent)

    EXPIRED --> ARCHIVED : Automatic archival after 30 days
    ARCHIVED --> [*]
```

---

## State Definitions

| State | Description | Researcher Visibility |
|---|---|---|
| `DRAFT` | Program being configured by org — not yet submitted | Hidden |
| `REVIEW` | Submitted to admin for approval check | Hidden |
| `PUBLISHED` | Live — researchers can apply and submit reports | Public (or invite-only) |
| `PAUSED` | Temporarily halted — no new submissions | Hidden from search |
| `CLOSED` | Closed by org — no new applications | Hidden from search |
| `EXPIRED` | End date passed automatically | Hidden |
| `ARCHIVED` | Permanent historical record — read-only | Read-only (if public) |

---

## Program Visibility Types

| Type | Description |
|---|---|
| **Public** | Listed on the Explore page — any verified researcher can apply |
| **Private (Invite-Only)** | Not listed publicly — org manually invites specific researchers |
| **VPN-Required** | Requires active WireGuard session for report submission |

---

## Scope Definitions

Each program defines scopes that restrict what researchers may target:

```
scope: {
  in_scope: ["*.acme.com", "api.acme.com", "10.0.0.0/24"],
  out_of_scope: ["admin.acme.com", "legacy.acme.com"],
  asset_types: ["web_application", "api", "mobile_app"],
  testing_allowed: ["sql_injection", "xss", "broken_auth"],
  testing_forbidden: ["dos", "physical", "social_engineering"]
}
```
