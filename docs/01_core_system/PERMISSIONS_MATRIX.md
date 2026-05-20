# Role-Based Access Control (RBAC) & Permissions Matrix

## Document Metadata
- **Type:** Security Policy & Permissions Reference
- **Tags:** `security`, `rbac`, `roles`, `permissions`, `matrix`
- **Related Links:** [SECURITY.md](../04_security_and_vpn/SECURITY.md), [API.md](API.md)
- **Last Updated:** 2026-05-20

---

## 🔑 1. User Roles Overview

The Cypher platform implements a strict Role-Based Access Control (RBAC) hierarchy. There are four primary roles, each map to specific permissions and operations:

| Role Name | Database Key | Description |
|---|---|---|
| **Researcher** | `researcher` | External security analysts who discover and report vulnerabilities. |
| **Org Member** | `org_member` | Internal security or business staff of a registered bounty-running company. |
| **Triage Staff** | `staff` | Platform employees who review reports, screen duplicates, and adjust CVSS ratings. |
| **Platform Admin** | `admin` | Global administrative control over user locks, KYB/KYC documents, and wallet withdrawals. |

---

## 📊 2. Global Permissions Matrix

The table below outlines endpoint groups and the role permissions required to interact with them:

| Module / Endpoint Group | Researcher | Org Member | Triage Staff | Platform Admin |
|---|:---:|:---:|:---:|:---:|
| **KYC Submission** | 🟢 Write / View | ❌ Denied | ❌ Denied | 🟢 View All / Approve |
| **KYB Submission** | ❌ Denied | 🟢 Write / View | ❌ Denied | 🟢 View All / Approve |
| **Vulnerability Reports** | 🟢 Create / View Own | 🟢 View Approved | 🟢 View All / Edit | 🟢 View All / Edit |
| **Triage Queue** | ❌ Denied | ❌ Denied | 🟢 Full Access | 🟢 Full Access |
| **Program Creation** | ❌ Denied | 🟢 Full Access | ❌ Denied | 🟢 View All / Manage |
| **Escrow Authorization** | ❌ Denied | 🟢 Authorize | ❌ Denied | ❌ Denied |
| **VPN Sessions** | 🟢 Request / Peer | ❌ Denied | 🟢 View Logs | 🟢 Monitor / Terminate |
| **Withdrawal Approvals** | 🟢 Create Request | ❌ Denied | ❌ Denied | 🟢 Approve / Decline |
| **Redis Command Center** | ❌ Denied | ❌ Denied | ❌ Denied | 🟢 Full Control |
| **Audit Logs** | ❌ Denied | ❌ Denied | ❌ Denied | 🟢 View Only |

---

## 🏢 3. Sub-Role Hierarchies

### A. Organization Permissions Hierarchy
Within an organization scope, users have internal hierarchy tags:
1.  **Org Owner:** Full rights to add/invite members, remove members, launch programs, fund escrows, and authorize payouts.
2.  **Org Manager:** Can review reports, communicate in threads, and edit program draft details. Cannot execute escrow releases or remove members.

### B. Admin Hierarchy
1.  **Super Admin:** Can manage admin accounts, delete records, view plain audit tables, and edit systemic coefficients.
2.  **Triage Admin (Staff):** Can override NLP classifications, manage triage assignment weights, and resolve organization disputes.

---

## 🔒 4. Access Boundaries & Route Decoration

The FastAPI backend uses dependency injection to enforce role criteria. 

### A. Role Enforcement Decorators
In `cypher-backend/app/dependencies.py`, the following dependencies restrict route access:
*   `require_role("role_name")`: Validates that the active JWT possesses the exact role token.
*   `require_verified_user()`: Validates that the user's status is `ACTIVE` and they have completed KYC verification.

```python
# Example: Admin Command Center Route Guard
@router.post("/admin/redis/toggle-nim", dependencies=[Depends(require_role("admin"))])
async def toggle_nim_integration(enabled: bool, db: Session = Depends(get_db)):
    # Admin-only operations...
```

---

## 🚫 5. Account Suspension & Ban Flow
When an administrator bans or locks an account:
1.  The user's database status is switched to `SUSPENDED` or `BANNED`.
2.  Active JWT tokens are instantly blacklisted in Redis.
3.  Any open VPN sessions are immediately revoked at the WireGuard routing table level.
