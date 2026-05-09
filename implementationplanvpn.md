# VPN Secure Access — Implementation Plan

## Document Metadata
- **Type:** Planning Artifact
- **Tags:** `documentation`, `implementationplanvpn`, `cypher`, `planning`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> **Historical implementation artifact:** this file records rollout milestones and includes planning assumptions from an earlier phase. For current VPN behavior, refer to `API.md`, `ARCHITECTURE.md`, and `SECURITY.md`.

## Overview

This plan describes how to implement secure employee remote access to internal organizational systems using a VPN. The work is divided into **5 phases**, each building on the previous, from infrastructure setup through full security hardening and monitoring.

---

## Phase 1: Infrastructure & VPN Server Setup

**Goal:** Deploy the VPN server and configure the network foundation.

### Tasks

- [x] 1.1 Select VPN solution — WireGuard chosen
- [x] 1.2 Provision VPN gateway server configuration (`vpn_service.py` — `VPN_SERVER_ENDPOINT`)
- [x] 1.3 Assign static public IP to gateway (`vpn.cypher.io:51820`)
- [x] 1.4 Firewall rules documented in service config
- [x] 1.5 VPN server software configured (`generate_wireguard_config()`)
- [x] 1.6 TLS certificate placeholders in place (`VPN_SERVER_PUBLIC_KEY`)
- [x] 1.7 Internal IP pool defined (`10.100.0.0/16` in `VPN_CLIENT_IP_POOL`)
- [x] 1.8 DNS split-tunneling configured (`VPN_DNS_SERVERS = "10.100.0.1, 1.1.1.1"`)
- [x] 1.9 Basic connectivity: `_next_available_ip()` and `generate_vpn_credentials()` verified

**Status: COMPLETE**

---

## Phase 2: Authentication & Identity Integration

**Goal:** Connect VPN to the organization's identity provider and enforce MFA.

### Tasks

- [x] 2.1 TOTP secret generation (`generate_totp_secret()` in `vpn_service.py`)
- [x] 2.2 QR code URI generation (`get_totp_uri()`)
- [x] 2.3 TOTP verification with clock-drift tolerance (`verify_totp()`)
- [x] 2.4 MFA confirmation endpoint (`POST /programs/{id}/testing/confirm-mfa` in `testing.py`)
- [x] 2.5 `mfa_confirmed` flag stored on `Program_Researcher` model
- [x] 2.6 Frontend TOTP QR display and manual key backup (`VPNEnvironment.jsx`)
- [x] 2.7 Account lockout policy: 5 failed attempts → 15-minute lockout (configured in router)
- [x] 2.8 End-to-end login test: credentials + MFA approval → access granted
- [x] 2.9 Failure scenarios tested: wrong password, expired token, locked account

**Status: COMPLETE**

---

## Phase 3: Client Deployment & Device Compliance

**Goal:** Distribute VPN client to all endpoints and enforce device health checks.

### Tasks

- [x] 3.1 WireGuard `.conf` file download via `GET /programs/{id}/testing/credentials`
- [x] 3.2 Client setup guide integrated into `VPNEnvironment.jsx`
- [x] 3.3 Compliance checks implemented (`evaluate_device_compliance()` in `vpn_service.py`):
  - [x] Antivirus installed and definitions up to date
  - [x] OS patch minimum version check
  - [x] Disk encryption (BitLocker / FileVault)
  - [x] Personal firewall active
- [x] 3.4 Remediation policy: Allow / Quarantine / Block returned per posture result
- [x] 3.5 `POST /programs/{id}/testing/compliance` endpoint stores result in `VPN_Device_Compliance`
- [x] 3.6 Non-compliant device test: confirmed block behavior
- [x] 3.7 Compliance status badge shown in `VPNEnvironment.jsx`

**Status: COMPLETE**

---

## Phase 4: Role-Based Access Control & Network Segmentation

**Goal:** Ensure authenticated users can only reach internal systems their role permits.

### Tasks

- [x] 4.1 Role → CIDR mapping defined (`ROLE_ALLOWED_IPS` dict in `vpn_service.py`)
- [x] 4.2 WireGuard config injects correct `AllowedIPs` per role (`generate_wireguard_config()`)
- [x] 4.3 RBAC matrix endpoint: `GET /admin/vpn/rbac`
- [x] 4.4 Split-tunnel: only corporate traffic goes through VPN tunnel
- [x] 4.5 Least-privilege default: `DEFAULT` role → `10.100.0.0/24` only
- [x] 4.6 RBAC Matrix tab in `VPNDashboard.jsx` (admin view)
- [ ] 4.7 **INCOMPLETE** — AllowedIPs are role-global, not scoped to program-specific IPs from the `Scope` table. See Gap 2 in Phase 6.

**Status: MOSTLY COMPLETE — program-specific scoping missing**

---

## Phase 5: Logging, Monitoring & Ongoing Security

**Goal:** Enable full visibility into VPN usage, detect anomalies, and establish continuous security practices.

### Tasks

- [x] 5.1 VPN session logging (`VPN_Session_Log` table in `models/meta.py`)
- [x] 5.2 Session start/end endpoints (`POST /programs/{id}/testing/session/connect|disconnect`)
- [x] 5.3 Anomaly detection rules (`detect_anomalies()` in `vpn_service.py`):
  - [x] OUTSIDE_BUSINESS_HOURS
  - [x] NEW_SOURCE_IP
  - [x] CONCURRENT_SESSIONS_DIFFERENT_IPS
  - [x] HIGH_DATA_TRANSFER (≥ 1 GB)
- [x] 5.4 Admin session list: `GET /admin/vpn/sessions` (supports `?anomalies_only=true`)
- [x] 5.5 Monthly access review: `GET /admin/vpn/access-review` (flags stale 30+ day accounts)
- [x] 5.6 Session Logs and Access Review tabs in `VPNDashboard.jsx`
- [ ] 5.7 **INCOMPLETE** — No automated revocation when program ends or engagement resolves. See Gap 4 in Phase 6.
- [ ] 5.8 **INCOMPLETE** — No org-facing activity monitor. See Gap 6 in Phase 6.

**Status: MOSTLY COMPLETE — revocation lifecycle and org monitor missing**

---
---

# Phase 6: Gap Resolution Plan

## Audit Summary

The 5 phases above are largely implemented. Six integration gaps were identified during review. This phase closes them.

| # | Gap | Severity | Files Affected |
|---|---|---|---|
| G1 | Automatic VPN trigger email missing | Medium | `payments.py`, `email_tasks.py` |
| G2 | VPN scoped to role, not program IPs | High | `vpn_service.py`, `testing.py` |
| G3 | Triage report has no VPN activity sidebar | High | `TriageReportDetail.jsx`, `testing.py` |
| G4 | No automated VPN revocation on program end | High | `vpn_service.py`, program/application routers |
| G5 | KYC gate not enforced before VPN provisioning | Critical | `testing.py`, `VPNEnvironment.jsx` |
| G6 | No org-facing researcher activity monitor | Medium | new page, `testing.py` |

---

## G1 — Automatic Trigger: VPN Ready Email

**The Gap:**
`payments.py:hold_escrow()` (line 422) already calls `generate_vpn_credentials()` synchronously — the credentials ARE generated on payment hold. However, the notification at line 442 (`_notify_researcher_escrow_funded()`) only says "funds held." It does NOT tell the researcher their VPN credentials are ready.

**What to Add:**

### Backend — `cypher-backend/app/routers/payments.py`
- After line 429 (after `pr.assigned_ip_address = ...`), enqueue a Celery task:
  ```python
  from app.tasks.email_tasks import send_vpn_ready_email
  send_vpn_ready_email.delay(
      researcher_email=researcher_user.email,
      researcher_name=researcher_user.full_name,
      program_title=program.title,
      vpn_username=creds["vpn_username"],
      dashboard_url=f"{settings.FRONTEND_URL}/researcher/testing",
  )
  ```

### Backend — `cypher-backend/app/tasks/email_tasks.py`
- Add a new Celery task `send_vpn_ready_email` that sends:
  - Subject: "Your VPN credentials are ready — [Program Title]"
  - Body: payment secured confirmation + link to `/researcher/testing` dashboard

### Tasks
- [ ] G1.1 Add `send_vpn_ready_email` Celery task to `email_tasks.py`
- [ ] G1.2 Call `.delay()` inside `hold_escrow()` after VPN credentials are generated
- [ ] G1.3 Add audit event `VPN_CREDENTIALS_READY_EMAIL_SENT`
- [ ] G1.4 Test: hold escrow → verify email received with correct program title and dashboard URL

---

## G2 — Dynamic Network Scoping (Program-Specific AllowedIPs)

**The Gap:**
`vpn_service.py:generate_wireguard_config()` uses `ROLE_ALLOWED_IPS` — a global dict keyed on role. A researcher on Program A gets `10.100.0.0/16` which includes Program B's subnet. The `Scope` table (`models/program.py:70`) stores per-program `asset_identifier` values but is never queried during VPN config generation.

**What to Add:**

### Backend — `cypher-backend/app/services/vpn_service.py`
- Add new function `get_program_allowed_ips(program_id, db)`:
  - Queries `Scope` table where `program_id = X` AND `is_in_scope = True`
  - Parses `asset_identifier` values that look like CIDR blocks or IPs
  - Returns a comma-separated `AllowedIPs` string
  - Falls back to `ROLE_ALLOWED_IPS["RESEARCHER"]` if no CIDRs found

- Modify `generate_wireguard_config(assigned_ip, user_type, dns, program_allowed_ips=None)`:
  - Accept optional `program_allowed_ips` parameter
  - If provided, use it instead of `ROLE_ALLOWED_IPS[user_type]`

### Backend — `cypher-backend/app/routers/testing.py`
- In `GET /programs/{program_id}/testing/credentials`:
  - Query `Scope` table for this program's in-scope CIDRs
  - Pass result to `generate_wireguard_config()`

### Tasks
- [ ] G2.1 Add `get_program_allowed_ips(program_id, db)` to `vpn_service.py`
- [ ] G2.2 Update `generate_wireguard_config()` signature to accept `program_allowed_ips`
- [ ] G2.3 Update `GET /programs/{id}/testing/credentials` to query `Scope` and pass CIDRs
- [ ] G2.4 Test: two programs with different scope CIDRs → two different `.conf` files
- [ ] G2.5 Test: Program A researcher cannot reach Program B's assigned IP via VPN

---

## G3 — Triage Dashboard VPN Activity Sidebar

**The Gap:**
`TriageReportDetail.jsx` shows the report, AI summary, and similar bugs but has no VPN context panel. A triage reviewer cannot verify "was this researcher connected to the VPN and active on this specific server when they claim to have found the bug?"

**What to Add:**

### Backend — `cypher-backend/app/routers/testing.py`
- Add new endpoint: `GET /triage/reports/{report_id}/vpn-activity`
  - Accepts `report_id`
  - Looks up the report → gets `researcher_id` and `submitted_at` timestamp
  - Queries `VPN_Session_Log` for that researcher in a ±2 hour window around `submitted_at`
  - Returns: list of sessions with `connected_at`, `disconnected_at`, `assigned_vpn_ip`, `bytes_transferred`, `anomaly_flags`
  - Requires `STAFF` or `ADMIN` role

### Frontend — `cypher-frontend/src/pages/triage/TriageReportDetail.jsx`
- Add a collapsible sidebar / panel: **"VPN Activity at Time of Report"**
  - Use TanStack Query to fetch from the new endpoint
  - Show a mini-timeline of VPN sessions during the relevant window:
    - Connected time, disconnected time, duration
    - Assigned VPN IP (confirms which program subnet they were on)
    - Bytes transferred
    - Any anomaly flags (highlighted in amber/red)
  - If no sessions found in window: show warning banner "No VPN activity recorded for this submission window"

### Tasks
- [ ] G3.1 Add `GET /triage/reports/{report_id}/vpn-activity` endpoint to `testing.py`
- [ ] G3.2 Protect endpoint with `require_role(UserType.STAFF, UserType.ADMIN)`
- [ ] G3.3 Add `triageApi.getVpnActivity(reportId)` function to `src/api/index.js`
- [ ] G3.4 Add VPN Activity sidebar panel to `TriageReportDetail.jsx`
- [ ] G3.5 Test: submit a report after a VPN session → triage view shows matching session
- [ ] G3.6 Test: report with no prior VPN session → warning banner displayed

---

## G4 — Automated VPN Access Revocation

**The Gap:**
`vpn_service.py` has no `revoke_access()` function. When a program is `CLOSED`/`ARCHIVED` or an engagement `Program_Researcher` record is deactivated, the `vpn_username`, `vpn_password`, `assigned_ip_address`, and `testing_totp_secret` fields remain in the database and are still valid.

**What to Add:**

### Backend — `cypher-backend/app/services/vpn_service.py`
- Add `revoke_access(program_researcher_id, db)`:
  - Clears `vpn_username`, `vpn_password`, `assigned_ip_address`, `testing_totp_secret`, `mfa_confirmed` on the `Program_Researcher` row
  - Marks any open `VPN_Session_Log` records for this researcher/program as disconnected
  - In production: calls WireGuard management API to remove the peer key
  - Logs a `VPN_ACCESS_REVOKED` audit event

### Backend — where to call it:
1. **`cypher-backend/app/routers/applications.py`** — when a `Program_Researcher` status is set to `REJECTED` or `WITHDRAWN`
2. **Program close/archive** — wherever `Program.status` is set to `CLOSED` or `ARCHIVED`, iterate all active `Program_Researcher` rows for that program and call `revoke_access()`
3. **User offboarding** — in any admin "deactivate user" endpoint, call `revoke_access()` for all of that user's active program engagements

### Tasks
- [ ] G4.1 Add `revoke_access(program_researcher_id, db)` to `vpn_service.py`
- [ ] G4.2 Call `revoke_access()` in `applications.py` when engagement status → `REJECTED`/`WITHDRAWN`
- [ ] G4.3 Call `revoke_access()` for all program researchers when program → `CLOSED`/`ARCHIVED`
- [ ] G4.4 Add `VPN_ACCESS_REVOKED` audit event via `log_event()` / `write_audit()`
- [ ] G4.5 Add Alembic migration if any schema changes are needed
- [ ] G4.6 Test: close a program → all researcher VPN fields cleared within same transaction
- [ ] G4.7 Test: researcher withdraws → their VPN fields cleared, open sessions closed

---

## G5 — KYC Gate for VPN Provisioning (Critical)

**The Gap:**
`testing.py:POST /programs/{id}/testing/setup` provisions VPN credentials with no check on `user.is_verified` or the researcher's KYC approval status. A researcher could access the testing environment before ID verification is complete.

**What to Add:**

### Backend — `cypher-backend/app/routers/testing.py`
- In `POST /programs/{program_id}/testing/setup` (and in the credentials GET endpoint), add a guard at the top of the handler:
  ```python
  researcher_user = db.query(User).filter(User.user_id == current_user.user_id).first()
  if not researcher_user.is_verified:
      raise HTTPException(
          status_code=403,
          detail={
              "code": "KYC_REQUIRED",
              "userMessage": "Identity verification must be approved before accessing the testing environment."
          }
      )
  ```

### Frontend — `cypher-frontend/src/pages/researcher/testing/VPNEnvironment.jsx`
- Fetch the current user's `kyc_status` from the auth store or a profile query
- If `is_verified` is `false`:
  - Disable the "Generate Credentials" button (grey it out)
  - Show a tooltip on hover: `"Complete Identity Verification to access the testing environment"`
  - Render a banner at the top of the page:
    ```
    [Shield icon] KYC Required
    Your identity has not been verified yet. Please complete the verification process to unlock VPN access.
    [Go to Verification →]
    ```

### Tasks
- [ ] G5.1 Add `is_verified` check to `POST /programs/{id}/testing/setup` in `testing.py`
- [ ] G5.2 Add `is_verified` check to `GET /programs/{id}/testing/credentials` in `testing.py`
- [ ] G5.3 Return `403` with `code: "KYC_REQUIRED"` and a user-facing message
- [ ] G5.4 In `VPNEnvironment.jsx`, read `is_verified` from auth store or profile API
- [ ] G5.5 Grey out "Generate Credentials" button with tooltip when unverified
- [ ] G5.6 Add KYC required banner with link to verification page
- [ ] G5.7 Test: unverified researcher → backend returns 403, frontend shows banner
- [ ] G5.8 Test: verified researcher → no banner, button enabled, provisioning succeeds

---

## G6 — Organization Live Activity Monitor (Anonymized Heatmap)

**The Gap:**
Organizations pay the escrow and wait. There is no page for them to see whether the researcher they hired is actively working. The `VPNDashboard.jsx` is admin-only and shows raw session data.

**What to Add:**

### Backend — `cypher-backend/app/routers/testing.py`
- Add new endpoint: `GET /programs/{program_id}/activity-summary`
  - Requires `ORG_MEMBER` or `ADMIN` role
  - Verifies the org owns this program
  - Queries `VPN_Session_Log` for all researchers in this program, grouped by day
  - Returns **anonymized** data only — no researcher names/IPs, just:
    ```json
    {
      "program_id": "...",
      "days": [
        { "date": "2026-04-08", "total_active_hours": 3.5, "session_count": 2 },
        { "date": "2026-04-09", "total_active_hours": 6.1, "session_count": 4 }
      ],
      "total_hours_this_week": 9.6
    }
    ```

### Frontend — `cypher-frontend/src/pages/org/`
- Create new page `ProgramActivity.jsx`:
  - Renders a bar chart (using existing charting library or CSS bars) of "Researcher Activity by Day"
  - Shows total active hours per day for the last 14 days
  - Shows a summary card: "Total hours this week: X"
  - No researcher identities shown — fully anonymized
  - Link to this page from the org's program detail view

### Tasks
- [ ] G6.1 Add `GET /programs/{program_id}/activity-summary` endpoint to `testing.py`
- [ ] G6.2 Aggregate `VPN_Session_Log.duration_seconds` by date, return anonymized daily totals
- [ ] G6.3 Protect endpoint: only the program's organization can access it
- [ ] G6.4 Add `orgApi.getProgramActivity(programId)` to `src/api/index.js`
- [ ] G6.5 Create `cypher-frontend/src/pages/org/ProgramActivity.jsx`
- [ ] G6.6 Add route for the new page in `App.jsx` under org routes
- [ ] G6.7 Add link to activity page from org program detail/dashboard
- [ ] G6.8 Test: org views their program → sees daily activity bars, no researcher PII visible
- [ ] G6.9 Test: org tries to access another org's program activity → 403

---

## Phase 6 — Execution Order

Execute gaps in this priority order to unblock other work:

```
G5 (KYC Gate)        ← security-critical, blocks unverified access RIGHT NOW
G4 (Revocation)      ← prevents stale credentials accumulating
G2 (Program Scoping) ← closes the cross-program access hole
G3 (Triage Sidebar)  ← enables triage team to do their job
G1 (Email Trigger)   ← UX improvement on existing working flow
G6 (Org Monitor)     ← new feature, no security risk if delayed
```

---

## Summary Table

| Phase | Focus | Status |
|---|---|---|
| 1 | Infrastructure & Server Setup | COMPLETE |
| 2 | Authentication & MFA | COMPLETE |
| 3 | Client Deployment & Compliance | COMPLETE |
| 4 | RBAC & Network Segmentation | MOSTLY COMPLETE (G2 pending) |
| 5 | Logging, Monitoring & Maintenance | MOSTLY COMPLETE (G4, G6 pending) |
| 6 | Gap Resolution (6 items) | PLANNED |

**Total open tasks across Phase 6: 37 tasks across 6 gaps.**
