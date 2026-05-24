# Hybrid VPN Access System

Complete technical reference for the Cypher platform VPN architecture.

---

## Table of Contents

1. [Overview](#overview)
2. [VPN Modes](#vpn-modes)
3. [Access Prerequisites](#access-prerequisites)
4. [Database Schema](#database-schema)
5. [Backend Architecture](#backend-architecture)
6. [API Reference](#api-reference)
7. [Security Layer](#security-layer)
8. [Anomaly Detection](#anomaly-detection)
9. [Device Compliance](#device-compliance)
10. [Billing](#billing)
11. [Frontend Pages](#frontend-pages)
12. [Configuration](#configuration)
13. [Migration History](#migration-history)
14. [Flow Diagrams](#flow-diagrams)

---

## Overview

The Hybrid VPN Access System allows organizations running private bug bounty programs to give researchers secure, audited access to internal infrastructure. Organizations choose one of three modes when creating a program:

| Mode | Description | Who manages infra |
|------|-------------|-------------------|
| `NONE` | No VPN required — public targets | N/A |
| `ORG_MANAGED` | Organization uploads its own credentials | Organization |
| `CYPHER_MANAGED` | Cypher provisions WireGuard on behalf of org | Cypher (premium) |

VPN access is enforced as a gate — it becomes available only after a researcher completes the full onboarding handshake: selection → NDA signing → MFA verification → ACTIVE status.

---

## VPN Modes

### NONE

Used for programs targeting public web applications, internet-facing APIs, or mobile apps. No credentials are generated or stored. `GET /vpn/my-access` returns `{"vpn_mode": "NONE"}` immediately.

### ORG_MANAGED

The organization uploads VPN credentials (configs, passwords, keys, instructions) through the Cypher credential vault. Cypher:

- Encrypts all payloads at rest using Fernet (AES-128-CBC + HMAC-SHA256)
- Gates reveal behind a TOTP/MFA code
- Tracks every view and download in the audit log
- Supports one-time-view credentials that self-revoke after first reveal
- Supports per-researcher or shared (program-wide) credential assignment
- Enforces file type allowlist on upload

Supported credential types:

| Type | Description |
|------|-------------|
| `OPENVPN` | `.ovpn` config file |
| `WIREGUARD` | `.conf` file |
| `USERNAME_PASSWORD` | Plain credentials |
| `SSH_BASTION` | Host, port, username, private key |
| `PRIVATE_KEY` | Raw private key material |
| `MANUAL_INSTRUCTIONS` | Freeform text instructions |

### CYPHER_MANAGED

Cypher provisions a WireGuard server (hosted on GCP, managed via the wg-easy REST API) for the organization. The org submits a provisioning request → admin approves → Celery task automatically:

1. Creates WireGuard peers for all currently ACTIVE researchers
2. Assigns unique IPs from the `10.100.0.0/16` pool
3. Generates per-researcher TOTP secrets
4. Generates downloadable `.conf` files (fetched live from wg-easy)

New researchers who join an already-provisioned program receive WireGuard credentials automatically at the moment their escrow payment is confirmed (in `payments.py`).

**Billing:** `$15.00 USD per active researcher per month`, charged on the 1st of each month via Celery beat against the organization's wallet using a `VPN_FEE` ledger entry.

---

## Access Prerequisites

A researcher must satisfy **all four** conditions before any VPN access is granted:

```
Program_Researcher.status  == ACTIVE
Program_Researcher.nda_status == SIGNED
User.mfa_enabled           == True
User.is_verified           == True   (KYC approved)
```

These are enforced by `assert_vpn_access_eligible()` in `hybrid_vpn_service.py`. Each failure returns a structured error with a machine-readable `code` field so the frontend can show the right CTA:

| Code | Meaning | Frontend action |
|------|---------|-----------------|
| `NOT_ACTIVE` | Researcher not yet active | Show status |
| `NDA_REQUIRED` | NDA not signed | Link to Applications page |
| `MFA_REQUIRED` | MFA not enabled | Link to Profile settings |
| `KYC_REQUIRED` | Identity not verified | Link to KYC wizard |

For `CYPHER_MANAGED`, the researcher must also confirm their TOTP code (`mfa_confirmed = True` on `Program_Researcher`) before the `/vpn/connect` session log endpoint accepts a connection.

---

## Database Schema

### Tables Added

#### `vpn_credential`

Stores organization-uploaded VPN credentials. The `encrypted_payload` column is a Fernet-encrypted JSON blob — the plaintext is never written to the database.

| Column | Type | Description |
|--------|------|-------------|
| `credential_id` | `uuid` PK | — |
| `organization_id` | `uuid` FK | Owning organization |
| `program_id` | `uuid` FK | Target program |
| `researcher_id` | `uuid` FK nullable | If set, only this researcher can access; `NULL` = shared |
| `vpn_type` | `vpncredentialtype` | One of the 6 types above |
| `title` | `varchar(255)` | Display name |
| `encrypted_payload` | `bytea` | Fernet-encrypted JSON |
| `file_name` | `varchar(255)` | Original filename (sanitized) |
| `file_size` | `integer` | Bytes |
| `uploaded_by` | `uuid` FK | User who uploaded |
| `created_at` | `timestamp` | — |
| `expires_at` | `timestamp` nullable | After this time, reveal is blocked |
| `viewed_at` | `timestamp` nullable | First successful reveal timestamp |
| `revoked_at` | `timestamp` nullable | Set to revoke; checked before every reveal |
| `one_time_view` | `boolean` | If true, `revoked_at` is set on the same transaction as the first reveal |
| `download_count` | `integer` | Incremented on every download |
| `reveal_attempt_count` | `integer` | Failed MFA attempts; locked at `VPN_REVEAL_RATE_LIMIT` (default 5) |

#### `vpn_provisioning_request`

Tracks the lifecycle of a CYPHER_MANAGED provisioning request. One active request per program (enforced by unique constraint on `program_id`).

| Column | Type | Description |
|--------|------|-------------|
| `request_id` | `uuid` PK | — |
| `organization_id` | `uuid` FK | — |
| `program_id` | `uuid` FK unique | One request per program |
| `requested_by` | `uuid` FK | Org member who submitted |
| `provisioning_status` | `vpnprovisioningstatus` | See statuses below |
| `monthly_cost` | `decimal(10,2)` | Locked at request time from `VPN_MONTHLY_COST_USD` |
| `access_scope` | `text` nullable | Org-defined notes on allowed assets |
| `session_duration_hours` | `integer` nullable | Max session length |
| `notes` | `text` nullable | — |
| `approved_at` | `timestamp` nullable | — |
| `approved_by` | `uuid` FK nullable | Admin who approved |
| `provisioned_at` | `timestamp` nullable | When Celery task completed |
| `revoked_at` | `timestamp` nullable | — |
| `rejection_reason` | `text` nullable | — |
| `created_at` / `updated_at` | `timestamp` | — |

Provisioning status transitions:

```
PENDING → APPROVED → PROVISIONING → ACTIVE
                  ↘ REVOKED (rejected or manually revoked)
                               ↘ FAILED (Celery task error, retried up to 3×)
```

### Columns Added to Existing Tables

#### `program`

| Column | Type | Default |
|--------|------|---------|
| `vpn_enabled` | `boolean` | `false` |
| `vpn_mode` | `vpnmode` | `NONE` |
| `vpn_required_for_submission` | `boolean` | `false` |
| `vpn_monthly_cost` | `decimal(10,2)` | `null` |
| `vpn_session_limit` | `integer` | `null` |
| `vpn_notes` | `text` | `null` |

When `vpn_required_for_submission` is `true`, report submission is blocked unless the researcher has a `vpn_session_log` entry with `connected_at >= now() - 24h` for the same program. The check is scoped to the researcher's `program_researcher_id` — sessions on other programs do not satisfy this gate.

#### `vpn_session_log`

The original table (`e1f2a3b4c5d6`) had 13 columns. Migration `3a9f1b2c4d5e` added:

| Column | Type | Description |
|--------|------|-------------|
| `bytes_uploaded` | `bigint` | Reported on disconnect |
| `bytes_downloaded` | `bigint` | Reported on disconnect |
| `last_activity_at` | `timestamp` | Updated on connect and disconnect |
| `anomaly_score` | `integer` | Count of triggered anomaly rules |

#### `program_researcher` (migration `8eb6326a5362`)

| Column | Description |
|--------|-------------|
| `vpn_username` | WireGuard peer name (15-char max, format `cph_{5 chars researcher}{5 chars program}`) |
| `vpn_password` | Random urlsafe token, 16 chars |
| `assigned_ip_address` | IP from `10.100.0.0/16` pool |
| `testing_totp_secret` | Base32 TOTP secret (pyotp) |
| `mfa_confirmed` | `true` after researcher verifies their TOTP code |

#### `ledger_reference_type` enum

`VPN_FEE` was added to the `LedgerReferenceType` enum in `finance.py` and via `ALTER TYPE` in migration `9d7a4c3b2e1f`.

---

## Backend Architecture

### File Map

```
cypher-backend/
├── app/
│   ├── models/
│   │   ├── vpn.py                    Enums + VPN_Credential + VPN_ProvisioningRequest
│   │   ├── meta.py                   VPN_Session_Log + VPN_Device_Compliance
│   │   ├── program.py                Program model (vpn_* columns)
│   │   └── finance.py                LedgerReferenceType.VPN_FEE
│   ├── services/
│   │   ├── hybrid_vpn_service.py     Encryption, access gate, strategy pattern, billing
│   │   └── vpn_service.py            WireGuard/wg-easy, TOTP, compliance, anomaly detection
│   ├── routers/
│   │   ├── vpn.py                    All /vpn/* and /admin/vpn/* endpoints
│   │   ├── testing.py                Legacy /programs/{id}/testing/* endpoints (CYPHER_MANAGED flow)
│   │   ├── reports.py                vpn_required_for_submission gate
│   │   ├── applications.py           VPN revocation on researcher withdrawal/rejection
│   │   └── payments.py               Auto-provision on escrow confirmation
│   └── tasks/
│       ├── vpn_tasks.py              vpn_provisioning_task, vpn_billing_task
│       └── celery_app.py             Beat schedule: vpn_billing_task on 1st of month
└── alembic/versions/
    ├── 9d7a4c3b2e1f_hybrid_vpn_schema.py          Core tables, program columns, enums
    ├── e1f2a3b4c5d6_vpn_session_log_and_compliance.py
    ├── 8eb6326a5362_add_vpn_fields_to_program_researcher.py
    ├── 177809827825_add_vpn_session_enhanced_columns.py   (no-op placeholder)
    └── 3a9f1b2c4d5e_add_vpn_session_metrics_columns.py   bytes_uploaded/downloaded/etc.
```

### Strategy Pattern (`hybrid_vpn_service.py`)

`GET /vpn/my-access` dispatches to a provider based on the program's `vpn_mode`:

```python
class VPNProvider(ABC):
    def get_access_info(program_id, researcher, user, db) -> dict
    def revoke_researcher_access(program_id, researcher_id, db) -> dict

class OrgManagedVPNProvider(VPNProvider):
    # Queries vpn_credential rows visible to this researcher
    # Returns: {vpn_mode, credentials: [...metadata only, no payload...]}

class CypherManagedVPNProvider(VPNProvider):
    # Auto-provisions peer if missing (idempotent)
    # Returns: {vpn_mode, vpn_username, vpn_password, assigned_ip_address,
    #           vpn_config (wg-easy .conf text), totp_uri, mfa_confirmed}

def get_vpn_provider(vpn_mode: VPNMode) -> VPNProvider
```

### WireGuard Integration (`vpn_service.py`)

All WireGuard operations talk to the wg-easy REST API running at `WG_EASY_URL`. If the API is unreachable, the code falls back to config-file-only mode (credentials are still stored in the DB, but the peer is not registered in the live server — it must be added manually).

Key functions:

| Function | Description |
|----------|-------------|
| `_wg_easy_session()` | Authenticates via `POST /api/session` — returns a `requests.Session` with the `connect.sid` cookie, or `None` on failure |
| `_wg_easy_add_peer(session, name, ip)` | Creates a WireGuard peer via `POST /api/wireguard/client` |
| `_wg_easy_remove_peer(session, name)` | Looks up peer by name, deletes via `DELETE /api/wireguard/client/{id}` |
| `_wg_easy_get_peer_config(session, name, ip)` | Downloads `.conf` from `GET /api/wireguard/client/{id}/configuration`, then post-processes it |
| `_postprocess_wg_conf(conf, allowed_ips)` | Fixes three wg-easy defaults: Address mask `/24→/32`, AllowedIPs full-tunnel→split-tunnel, adds `PersistentKeepalive = 25` |
| `generate_vpn_credentials(researcher_id, program_id, used_ips)` | Allocates next free IP, calls `_wg_easy_add_peer` |
| `generate_wireguard_config(ip, user_type, program_allowed_ips)` | Builds a static `.conf` template (fallback when wg-easy is offline) |
| `get_program_allowed_ips(program_id, db)` | Queries `Scope` table for CIDR entries — used for split-tunnel `AllowedIPs` |
| `revoke_access(program_researcher_id, db)` | Clears all credential fields, closes open sessions, removes wg-easy peer |

**IP allocation:** iterates the `/16` pool starting from `10.100.0.2`, skipping `.0`, `.1`, `.255` addresses, and any already in `used_ips`. Falls back to a random IP only if the pool is exhausted (>65k addresses, extremely unlikely).

**Peer name format:** `cph_{researcher_id[:5]}{program_id[:5]}` — max 15 chars (Linux `IFNAMSIZ` limit, also valid as a WireGuard tunnel name on Windows).

### Encryption (`hybrid_vpn_service.py`)

All credential payloads are encrypted using [Fernet](https://cryptography.io/en/latest/fernet/) (AES-128-CBC + HMAC-SHA256) before being stored:

```python
from cryptography.fernet import Fernet

cipher = Fernet(settings.vpn_encryption_key_value().encode())
encrypted = cipher.encrypt(json.dumps(payload).encode())   # → bytes stored in DB
decrypted = json.loads(cipher.decrypt(blob).decode())
```

`VPN_ENCRYPTION_KEY` should be a valid 32-byte base64url-encoded Fernet key. If omitted, the app derives a stable fallback key from `SECRET_KEY` (recommended only for local/dev). Generate an explicit key with:

```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

The application warns at startup if the key is not set and uses the fallback derived key.  
For key rotation/recovery of old encrypted credentials, you can set `VPN_ENCRYPTION_KEY_LEGACY` to one or more previous Fernet keys (comma-separated), and decrypt will try them after the current key.

---

## API Reference

All endpoints require a valid JWT bearer token. Role enforcement is noted per endpoint.

### Organization Endpoints (role: `ORG_MEMBER`)

#### `POST /vpn/credentials`

Upload a VPN credential to the vault. The `encrypted_payload` is Fernet-encrypted before storage — plaintext never touches the database.

**Request body:**

```json
{
  "program_id": "uuid",
  "vpn_type": "OPENVPN | WIREGUARD | USERNAME_PASSWORD | SSH_BASTION | PRIVATE_KEY | MANUAL_INSTRUCTIONS",
  "title": "string",
  "payload_json": { "server": "...", "username": "...", "password": "..." },
  "file_bytes_b64": "base64-encoded file content (optional)",
  "file_name": "config.ovpn (optional)",
  "expires_at": "ISO-8601 datetime (optional)",
  "one_time_view": false,
  "researcher_id": "uuid (optional — null = shared for all program researchers)"
}
```

**Rules:**
- Program must be `ORG_MANAGED`
- File uploads: allowed extensions `.ovpn`, `.conf`, `.txt` only; blocked extensions `.exe`, `.bat`, `.ps1`, `.sh`, `.py`, `.rb`, `.cmd`, `.vbs`, `.jar`
- Max file size: 5 MB
- Returns metadata only (no payload)

---

#### `GET /vpn/credentials?program_id=<uuid>`

List all credentials for a program. Returns metadata only — the `encrypted_payload` field is never included in any list or detail response.

---

#### `PATCH /vpn/credentials/{credential_id}/revoke`

Soft-revoke a credential. Sets `revoked_at = now()`. Revoked credentials are blocked at every access point (list, view, download, QR). Only the owning organization can revoke.

---

#### `POST /vpn/provision`

Request Cypher-managed VPN provisioning for a program. Creates a `VPN_ProvisioningRequest` in `PENDING` status. If a non-revoked request already exists, returns it unchanged (idempotent).

**Request body:**

```json
{
  "program_id": "uuid",
  "access_scope": "e.g. staging.internal, 10.0.0.0/8 (optional)",
  "session_duration_hours": 8,
  "notes": "string (optional)"
}
```

Program must have `vpn_mode = CYPHER_MANAGED`.

---

#### `GET /vpn/provision?program_id=<uuid>`

Get the provisioning request for a program.

---

#### `GET /vpn/sessions?program_id=<uuid>&limit=50`

List `VPN_Session_Log` rows for programs owned by the requesting organization.

---

### Researcher Endpoints (role: `RESEARCHER`)

#### `GET /vpn/my-access?program_id=<uuid>`

Mode-aware entry point for researcher VPN access. Runs the 4-step eligibility gate. Response shape varies by mode:

**`NONE`:**
```json
{ "vpn_mode": "NONE" }
```

**`ORG_MANAGED`:**
```json
{
  "vpn_mode": "ORG_MANAGED",
  "credentials": [
    {
      "credential_id": "uuid",
      "vpn_type": "OPENVPN",
      "title": "Main VPN Config",
      "file_name": "config.ovpn",
      "file_size": 1234,
      "expires_at": null,
      "viewed_at": null,
      "revoked_at": null,
      "one_time_view": false,
      "download_count": 0,
      "reveal_attempt_count": 0
    }
  ]
}
```

**`CYPHER_MANAGED`:**
```json
{
  "vpn_mode": "CYPHER_MANAGED",
  "provisioning_status": "ACTIVE",
  "vpn_username": "cph_abc12def34",
  "vpn_password": "random-urlsafe-16",
  "assigned_ip_address": "10.100.0.5",
  "vpn_config": "[Interface]\nPrivateKey = ...\n[Peer]\n...",
  "totp_uri": "otpauth://totp/...",
  "testing_totp_secret": "BASE32SECRET",
  "mfa_confirmed": false
}
```

---

#### `POST /vpn/credentials/{credential_id}/view`

**MFA-gated credential reveal.** Decrypts and returns the credential payload.

**Request body:**
```json
{ "mfa_code": "123456", "program_id": "uuid" }
```

**Sequence:**
1. Verify researcher eligibility (4-step gate)
2. Check rate limit (`reveal_attempt_count < VPN_REVEAL_RATE_LIMIT`)
3. Verify TOTP code against `user.totp_secret`
   - On failure: increment `reveal_attempt_count`, write `VPN_CREDENTIAL_VIEW_FAILED` audit, return HTTP 401
   - On success: reset `reveal_attempt_count` to 0
4. Decrypt payload
5. Set `viewed_at = now()` if first view
6. If `one_time_view = true`: set `revoked_at = now()` in the same transaction
7. Write `VPN_CREDENTIAL_VIEWED` audit
8. Return `{ credential: <metadata>, payload: <decrypted dict> }`

**Error codes:**

| HTTP | Code | Reason |
|------|------|--------|
| 401 | `INVALID_MFA` | Wrong TOTP code |
| 403 | `NOT_ACTIVE` / `NDA_REQUIRED` / `MFA_REQUIRED` / `KYC_REQUIRED` | Gate failure |
| 403 | Credential revoked/expired | — |
| 404 | Credential not found or not assigned to researcher | — |
| 429 | `REVEAL_LOCKED` | Exceeded `VPN_REVEAL_RATE_LIMIT` failed attempts |

---

#### `POST /vpn/credentials/{credential_id}/download`

Same eligibility gate as `/view`. Increments `download_count`. Returns the credential as a file download (`Content-Disposition: attachment`). No MFA required — eligibility gate only.

---

#### `GET /vpn/credentials/{credential_id}/qr?program_id=<uuid>`

Returns a PNG QR code. Content priority: WireGuard `.conf` text → TOTP URI → raw JSON payload.

---

#### `POST /vpn/connect`

Logs the start of a VPN session. Runs anomaly detection. Closes zombie sessions for the same `program_researcher_id` (not other programs).

**Request body:**
```json
{ "program_id": "uuid", "source_ip": "1.2.3.4 (optional)" }
```

**Response:**
```json
{
  "session_id": "uuid",
  "connected_at": "ISO-8601",
  "assigned_vpn_ip": "10.100.0.5",
  "anomalies": [],
  "message": "Session logged."
}
```

Requires `pr.mfa_confirmed = true` and no `Block` compliance status.

---

#### `POST /vpn/disconnect`

Logs session end. Calculates `duration_seconds`. Only updates byte counts if client sends non-null values (no accidental zeroing). Appends `HIGH_DATA_TRANSFER` anomaly flag at disconnect if `bytes_transferred >= VPN_HIGH_TRANSFER_BYTES`.

**Request body:**
```json
{
  "session_id": "uuid",
  "bytes_transferred": 104857600,
  "bytes_uploaded": 52428800,
  "bytes_downloaded": 52428800
}
```

---

### Admin Endpoints (role: `ADMIN`)

#### `GET /admin/vpn/provisioning?status=PENDING&limit=50`

List all provisioning requests. Optional `status` filter.

---

#### `POST /admin/vpn/provisioning/{request_id}/approve`

Approves a request: sets `status = APPROVED`, writes audit, then synchronously enqueues `vpn_provisioning_task.delay(request_id)`. The Celery task handles the actual WireGuard provisioning asynchronously.

---

#### `POST /admin/vpn/provisioning/{request_id}/reject`

Sets `status = REVOKED` and stores `rejection_reason`.

---

#### `POST /admin/vpn/terminate`

Force-closes an active session: sets `disconnected_at`, calculates duration, writes `VPN_SESSION_TERMINATED_ADMIN` audit.

**Request body:** `{ "session_id": "uuid" }`

---

#### `POST /admin/vpn/revoke`

Two modes:
- `{ "credential_id": "uuid" }` — revokes a single ORG_MANAGED credential
- `{ "program_researcher_id": "uuid" }` — full CYPHER_MANAGED revocation (clears credentials, closes sessions, removes wg-easy peer)

---

#### `GET /admin/vpn/billing`

Returns VPN_FEE ledger entries grouped by organization: `org_name`, `entry_count`, `total_charged`, `last_charged_at`.

---

#### `GET /admin/vpn/health`

```json
{
  "vpn_server_status": "online | offline",
  "active_sessions": 3,
  "anomaly_sessions": 1,
  "pending_provisioning_requests": 2
}
```

`vpn_server_status` is determined by attempting to authenticate with wg-easy. Refreshed every 15 seconds on the frontend.

---

### Legacy Testing Endpoints (role: `RESEARCHER` / `ADMIN`)

These endpoints exist from the original Phase 1–5 implementation and remain in use for the CYPHER_MANAGED flow:

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/programs/{id}/testing/setup` | Provision WireGuard credentials (idempotent) |
| `GET` | `/programs/{id}/testing/credentials` | Get credentials + compliance status |
| `GET` | `/programs/{id}/testing/config/download` | Download `.conf` file directly |
| `POST` | `/programs/{id}/testing/confirm-mfa` | Verify TOTP, set `mfa_confirmed = true` |
| `POST` | `/programs/{id}/testing/compliance` | Submit device posture, evaluate compliance |
| `POST` | `/programs/{id}/testing/session/connect` | Log session start (anomaly detection) |
| `POST` | `/programs/{id}/testing/session/disconnect` | Log session end |
| `GET` | `/admin/vpn/rbac` | RBAC access matrix |
| `GET` | `/admin/vpn/sessions` | Session list with anomaly filter |
| `GET` | `/admin/vpn/access-review` | Monthly stale-account review |
| `POST` | `/admin/vpn/revoke/{program_researcher_id}` | Admin revocation |
| `GET` | `/triage/reports/{id}/vpn-activity` | VPN sessions around a report submission |
| `GET` | `/programs/{id}/activity-summary` | Org VPN activity heatmap data |

---

## Security Layer

### File Upload Validation

All uploaded files are processed through `validate_upload()` before storage:

```
Allowed: .ovpn  .conf  .txt
Blocked: .exe  .bat  .ps1  .sh  .py  .rb  .cmd  .vbs  .jar
Max size: 5 MB
Path traversal: filenames with ".." or "/" or "\" are rejected
```

### MFA Reveal Gate

Every call to `POST /vpn/credentials/{id}/view` requires a valid TOTP code from the researcher's authenticator app. The code is verified against `user.totp_secret` using pyotp with a `valid_window=1` (±30 seconds clock drift tolerance).

Failed attempts increment `reveal_attempt_count`. At `VPN_REVEAL_RATE_LIMIT` (default 5) the credential is locked with HTTP 429. The count resets to 0 on a successful reveal.

### One-Time-View Credentials

When a credential has `one_time_view = true`, the `revoked_at` timestamp is set in the **same database transaction** as the decrypted payload is returned. There is no window between reveal and revocation.

### Access Revocation

`revoke_access()` in `vpn_service.py` is called in three situations:

1. Researcher withdraws from a program (`applications.py`)
2. Researcher is rejected by an org or admin (`applications.py`)
3. Admin manually revokes (`vpn.py` or `testing.py`)

It performs four operations atomically:
1. Clears `vpn_username`, `vpn_password`, `assigned_ip_address`, `testing_totp_secret`, `mfa_confirmed`
2. Closes all open `VPN_Session_Log` rows for this `program_researcher_id`
3. Removes the WireGuard peer from the live server via wg-easy (`DELETE /api/wireguard/client/{id}`)
4. Returns a result dict — the caller writes the audit log

If wg-easy is unreachable, the credentials are still cleared from the DB and a warning is logged. The peer must be removed manually from the server.

### Audit Log

Every VPN mutation writes a row to `audit_log` via `write_audit()`. Action strings:

| Action | Trigger |
|--------|---------|
| `VPN_CREDENTIAL_UPLOADED` | Org uploads a credential |
| `VPN_CREDENTIAL_VIEWED` | Researcher reveals a credential (success) |
| `VPN_CREDENTIAL_VIEW_FAILED` | Researcher fails MFA on reveal |
| `VPN_CREDENTIAL_DOWNLOADED` | Researcher downloads a credential |
| `VPN_CREDENTIAL_REVOKED` | Org revokes a credential |
| `VPN_CREDENTIAL_REVOKED_ADMIN` | Admin revokes a credential |
| `VPN_PROVISIONING_REQUESTED` | Org requests Cypher-managed provisioning |
| `VPN_PROVISIONING_APPROVED` | Admin approves |
| `VPN_PROVISIONING_REJECTED` | Admin rejects |
| `VPN_PROVISIONING_COMPLETED` | Celery task finishes |
| `VPN_PROVISIONING_FAILED` | Celery task errors |
| `VPN_SESSION_STARTED` | Researcher logs a connection |
| `VPN_SESSION_ENDED` | Researcher logs a disconnect |
| `VPN_SESSION_TERMINATED_ADMIN` | Admin force-closes a session |
| `VPN_ACCESS_REVOKED` | Researcher withdraws/rejected |
| `VPN_ACCESS_REVOKED_ADMIN` | Admin revokes full access |
| `VPN_MONTHLY_FEE_CHARGED` | Billing task charges org |
| `VPN_MONTHLY_FEE_FAILED` | Billing task skips org (insufficient balance) |

---

## Anomaly Detection

`detect_anomalies()` in `vpn_service.py` evaluates every new connection against four rules:

| Rule | Severity | Trigger |
|------|----------|---------|
| `OUTSIDE_BUSINESS_HOURS` | LOW | Connection hour (UTC) outside `VPN_BUSINESS_HOURS_START`–`VPN_BUSINESS_HOURS_END` (default 08:00–20:00) |
| `NEW_SOURCE_IP` | MEDIUM | Source IP not seen in any of the researcher's previous sessions (cross-program) |
| `CONCURRENT_SESSIONS_DIFFERENT_IPS` | HIGH | Another open session exists for the same `program_researcher_id` from a different IP |
| `HIGH_DATA_TRANSFER` | HIGH | `bytes_transferred >= VPN_HIGH_TRANSFER_BYTES` (default 1 GB) — checked at disconnect |

**Scoping note:** Known-IP detection uses cross-program history (a researcher's IP appearing on any program counts as known). Concurrent-session detection is scoped to the same `program_researcher_id` only — a researcher legitimately using VPN on two different programs simultaneously does not trigger this rule.

Anomalies are stored as a JSON array in `vpn_session_log.anomaly_flags`:
```json
[
  { "rule": "NEW_SOURCE_IP", "severity": "MEDIUM", "detail": "First-seen source IP: 1.2.3.4" },
  { "rule": "OUTSIDE_BUSINESS_HOURS", "severity": "LOW", "detail": "Connection at 2026-05-09T03:00:00+00:00 (hour=3 UTC)" }
]
```

`anomaly_score` is the count of triggered rules.

---

## Device Compliance

Researchers self-report their device posture before connecting. `evaluate_device_compliance()` evaluates four checks:

| Check | Required | Block on failure? |
|-------|----------|-------------------|
| `antivirus_up_to_date` | Yes | No (Quarantine) |
| `os_patch_compliant` | Yes | Yes (Block) |
| `disk_encryption` | Yes | Yes (Block) |
| `firewall_active` | Yes | No (Quarantine) |

Remediation policy:
- All checks pass → `Allow`
- `disk_encryption` or `os_patch_compliant` fail → `Block` (connection refused at `/vpn/connect`)
- Any other check fails → `Quarantine` (connection allowed, but routed to restricted subnet in future)

The most recent compliance result per researcher per program is stored in `vpn_device_compliance`. The `/vpn/connect` endpoint reads the latest row and blocks if `remediation = "Block"`.

---

## Billing

Billing applies only to `CYPHER_MANAGED` programs with an `ACTIVE` provisioning request.

**Monthly cycle (Celery beat, 1st of each month at 00:00 UTC):**

```python
vpn_billing_task()
  for each ACTIVE VPN_ProvisioningRequest on a CYPHER_MANAGED program:
    researcher_count = count of ACTIVE Program_Researcher rows
    if researcher_count == 0: skip
    charge_vpn_fee(organization_id, program_id, researcher_count, db)
      → amount = VPN_MONTHLY_COST_USD × researcher_count
      → debit org wallet by amount
      → create Ledger_Entry(entry_type=DEBIT, reference_type=VPN_FEE, amount=amount)
    write_audit("VPN_MONTHLY_FEE_CHARGED")
```

If an org has insufficient wallet balance, that org is skipped with a `VPN_MONTHLY_FEE_FAILED` audit entry and the task continues to the next org (per-org error isolation — one failed charge does not abort the billing run).

**Rate:** `$15.00 USD / active researcher / month` (configurable via `VPN_MONTHLY_COST_USD`).

Billing history is visible in the admin dashboard under the **Billing** tab and via `GET /admin/vpn/billing`.

---

## Frontend Pages

### Researcher — `/researcher/vpn`

**File:** `src/pages/researcher/testing/VPNEnvironment.jsx`

The researcher selects a program from their active authorizations. The page then calls `hybridVpnApi.getMyAccess(programId)` and branches on `vpn_mode`:

- **NONE** → "No VPN Required" empty state
- **ORG_MANAGED** → `<OrgManagedPanel>`: shows credential cards with Reveal (MFA modal) and Download buttons
- **CYPHER_MANAGED** → Full WireGuard panel:
  - Phase 1: Generate / regenerate credentials button (`testingApi.setupTesting`)
  - Connection details: username, password (masked), assigned IP, `.conf` download, Copy
  - Phase 2: TOTP QR code + 6-digit confirm input (`testingApi.confirmMfa`)
  - Phase 3: Device compliance checklist (`testingApi.submitCompliance`)
  - Phase 5: Log Connection / Log Disconnect session buttons (`testingApi.sessionConnect/Disconnect`)

Access gate errors (NDA required, MFA required, etc.) show inline banners with direct CTAs instead of a generic error.

**API namespaces used:** `hybridVpnApi`, `testingApi`, `applicationsApi`

---

### Organization — `/org/programs/:id/vpn`

**File:** `src/pages/org/programs/VPNManagement.jsx`

Tabs shown depend on `program.vpn_mode`:

| Tab | Shown for |
|-----|-----------|
| Credentials | `ORG_MANAGED` |
| Provisioning | `CYPHER_MANAGED` |
| Sessions | both |
| Monitoring | both |

**Credentials tab:** File upload form (title, type, file, notes, one-time-view toggle, researcher assignment) + credential vault list with revoke button.

**Provisioning tab:** Shows provisioning status with progress. If no request exists, shows "Request Cypher VPN Provisioning" button.

**Sessions tab:** Table of `VPN_Session_Log` rows for the program.

**Monitoring tab:** Activity heatmap (14-day hourly bars) from `testingApi.getProgramActivity`.

The page is linked from the org program list when `program.vpn_mode !== 'NONE'` via a shield icon button.

**API namespaces used:** `hybridVpnApi`, `programsApi`, `testingApi`

---

### Admin — `/admin/vpn`

**File:** `src/pages/admin/VPNDashboard.jsx`

Six tabs:

| Tab | Content |
|-----|---------|
| Tunnel Monitor | Live session list, anomaly filter, expand for detail + flags |
| Provisioning | Queue of all provisioning requests; Approve/Reject actions |
| Billing | VPN_FEE ledger grouped by org |
| Health | wg-easy status, active/anomaly session counts, pending requests |
| Protocol Matrix | RBAC matrix (role → AllowedIPs) |
| Access Audit | Monthly stale-account review with revoke buttons |

Sessions auto-refresh every 5 seconds. Health auto-refreshes every 15 seconds. Access review auto-refreshes every 30 seconds.

**API namespaces used:** `hybridVpnApi`, `adminVpnApi`

---

### Program Creation/Editing

**Files:** `src/pages/org/programs/CreateProgram.jsx`, `EditProgram.jsx`

The **Settings** step includes a 3-card VPN mode selector. Selecting `CYPHER_MANAGED` reveals:
- Pricing callout ($15/researcher/month)
- Max concurrent sessions input
- Access scope / allowed assets textarea

Selecting `ORG_MANAGED` reveals:
- Access instructions textarea

Both non-NONE modes show a "Require VPN for report submission" toggle.

The payload sent to `POST /programs` or `PATCH /programs/{id}` includes:
```json
{
  "vpn_mode": "ORG_MANAGED",
  "vpn_enabled": true,
  "vpn_required_for_submission": false,
  "vpn_monthly_cost": null,
  "vpn_session_limit": null,
  "vpn_notes": "..."
}
```

---

## Configuration

All settings live in `cypher-backend/.env` and are loaded via `pydantic_settings.BaseSettings`.

| Key | Default | Description |
|-----|---------|-------------|
| `VPN_SERVER_ENDPOINT` | `35.202.69.61:51820` | WireGuard server `Endpoint` in generated configs |
| `VPN_SERVER_PUBLIC_KEY` | `mU4GBUEcLiKwS2qTIhzcbd8GwHxXAkqBYdMLzTjXXgE=` | WireGuard server `PublicKey` in generated configs |
| `VPN_CLIENT_IP_POOL` | `10.100.0.0/16` | IP pool for peer address allocation |
| `VPN_DNS_SERVERS` | `10.100.0.1, 1.1.1.1` | Split-tunnel DNS (internal first) |
| `WG_EASY_URL` | `http://35.202.69.61:51821` | wg-easy management panel base URL |
| `WG_EASY_PASSWORD` | (password) | wg-easy API password used by the backend for `POST /api/session` |
| `VPN_BUSINESS_HOURS_START` | `8` | UTC hour — anomaly detection window start |
| `VPN_BUSINESS_HOURS_END` | `20` | UTC hour — anomaly detection window end |
| `VPN_HIGH_TRANSFER_BYTES` | `1073741824` | 1 GB — HIGH_DATA_TRANSFER anomaly threshold |
| `VPN_ENCRYPTION_KEY` | `""` | Fernet key for credential encryption. If empty, app falls back to a `SECRET_KEY`-derived key and logs a warning. |
| `VPN_ENCRYPTION_KEY_LEGACY` | `""` | Optional comma-separated previous Fernet keys used only for decrypting existing credentials after key rotation. |
| `VPN_MONTHLY_COST_USD` | `15.0` | Per-researcher monthly cost for CYPHER_MANAGED |
| `VPN_REVEAL_RATE_LIMIT` | `5` | Max failed MFA reveals before lockout |

**Generating a Fernet key:**
```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Add the output to `.env` as `VPN_ENCRYPTION_KEY="<key>"`.

**wg-easy v14 note:**
- The Docker container must be started with `PASSWORD_HASH`, not `PASSWORD`.
- The Cypher backend still authenticates to the wg-easy HTTP API with `WG_EASY_PASSWORD`.
- Keep the backend `.env` password aligned with the password used to generate the container hash.

---

## Migration History

Applied in order:

| Revision | Description |
|----------|-------------|
| `e1f2a3b4c5d6` | Creates `vpn_session_log` and `vpn_device_compliance` tables |
| `8eb6326a5362` | Adds 5 VPN columns to `program_researcher` |
| `9d7a4c3b2e1f` | Creates `vpn_credential`, `vpn_provisioning_request`; adds 6 VPN columns to `program`; adds `VPN_FEE` to `ledgerreferencetype` enum; creates `vpnmode`, `vpncredentialtype`, `vpnprovisioningstatus` enums |
| `177809827825` | Placeholder (no-op — was intended as the enhanced columns migration but never filled in) |
| `3a9f1b2c4d5e` | Adds `bytes_uploaded`, `bytes_downloaded`, `last_activity_at`, `anomaly_score` to `vpn_session_log` |

To apply all migrations:
```bash
cd cypher-backend && source venv/bin/activate
alembic upgrade head
```

---

## Flow Diagrams

### Researcher Onboarding → VPN Access

```
Application submitted
        │
        ▼
Org selects researcher (SELECTED)
        │
        ▼
Researcher accepts (ACCEPTED)
        │
        ▼
Researcher signs NDA (PENDING_ESCROW)
        │
        ▼
Org pays escrow invoice
        │
        ▼
Program_Researcher.status = ACTIVE
        │
        ├─── CYPHER_MANAGED ──────────────────────────────┐
        │    If active provisioning request exists:        │
        │    generate_vpn_credentials()                    │
        │    generate_totp_secret()                        │
        │    → pr.vpn_username, assigned_ip set            │
        │                                                  │
        └─── ORG_MANAGED / NONE ──────────────────────────┘
                                                           │
                                                           ▼
                                              GET /vpn/my-access
                                                (4-step gate)
                                              ← credentials / config
```

### ORG_MANAGED Credential Reveal

```
Researcher → GET /vpn/my-access        → credential list (metadata only)
Researcher → clicks "Reveal"            → MFA modal appears
Researcher → POST /vpn/credentials/{id}/view  { mfa_code }
                │
                ├── check eligibility gate (4 conditions)
                ├── check reveal_attempt_count < limit
                ├── verify TOTP
                │      ├── FAIL → increment attempt_count → HTTP 401
                │      └── PASS → reset attempt_count to 0
                ├── decrypt payload (Fernet)
                ├── set viewed_at if first view
                ├── if one_time_view → set revoked_at (same transaction)
                ├── write_audit("VPN_CREDENTIAL_VIEWED")
                └── return { credential: metadata, payload: decrypted_json }
```

### CYPHER_MANAGED Provisioning

```
Org → POST /vpn/provision              → VPN_ProvisioningRequest (PENDING)
Admin → GET /admin/vpn/provisioning    → sees PENDING request
Admin → POST /admin/vpn/provisioning/{id}/approve
                │
                ├── status = APPROVED
                ├── write_audit("VPN_PROVISIONING_APPROVED")
                ├── db.commit()
                └── vpn_provisioning_task.delay(request_id)
                          │
                          ▼ (Celery worker)
                    status = PROVISIONING
                    for each ACTIVE researcher in program:
                        generate_vpn_credentials()   → IP + wg-easy peer
                        generate_totp_secret()
                        set pr.vpn_username, assigned_ip, totp_secret
                    status = ACTIVE
                    write_audit("VPN_PROVISIONING_COMPLETED")
```

### Monthly Billing

```
Celery beat → 1st of month, 00:00 UTC
    vpn_billing_task()
        │
        for each ACTIVE VPN_ProvisioningRequest on CYPHER_MANAGED program:
            │
            count = ACTIVE researchers in program
            │
            ├── count == 0 → skip
            │
            └── charge_vpn_fee(org_id, program_id, count, db)
                    │
                    ├── check org wallet balance ≥ amount
                    │      └── insufficient → log VPN_MONTHLY_FEE_FAILED, rollback, continue
                    ├── wallet.current_balance -= amount
                    ├── create Ledger_Entry(DEBIT, VPN_FEE, amount)
                    └── write_audit("VPN_MONTHLY_FEE_CHARGED")
```
