# Audit Logging — Event Schema & Database Trail

## Document Metadata
- **Type:** Security Reference
- **Tags:** `audit`, `logging`, `trail`, `compliance`, `database`
- **Related Links:** [ACTIVITY_FEED.md](../05_realtime_and_events/ACTIVITY_FEED.md), [INCIDENT_RESPONSE.md](INCIDENT_RESPONSE.md)
- **Last Updated:** 2026-05-23

---

## 1. Audit Log Table Schema

```sql
CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id        UUID REFERENCES users(id),
    actor_role      VARCHAR(20) NOT NULL,
    action          VARCHAR(100) NOT NULL,
    target_type     VARCHAR(50),
    target_id       UUID,
    old_value       JSONB,
    new_value       JSONB,
    ip_address      INET,
    user_agent      TEXT,
    metadata        JSONB DEFAULT '{}',
    created_at      TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_audit_actor ON audit_logs(actor_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_target ON audit_logs(target_type, target_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at);
```

---

## 2. Logged Actions

### Authentication
| Action | Trigger |
|---|---|
| `auth.login` | Successful login |
| `auth.login_failed` | Failed login attempt |
| `auth.mfa_verified` | MFA challenge completed |
| `auth.mfa_failed` | MFA challenge failed |
| `auth.password_reset` | Password changed via reset flow |
| `auth.token_refresh` | JWT token refreshed |

### User Management
| Action | Trigger |
|---|---|
| `user.created` | New user registration |
| `user.updated` | Profile fields modified |
| `user.suspended` | Admin suspended account |
| `user.banned` | Admin permanently banned account |
| `user.reactivated` | Admin lifted suspension |
| `user.kyc_submitted` | KYC documents uploaded |
| `user.kyc_approved` | Admin approved KYC |
| `user.kyc_rejected` | Admin rejected KYC |

### Financial
| Action | Trigger |
|---|---|
| `escrow.funded` | Org deposited to escrow wallet |
| `payout.authorized` | Org released bounty payment |
| `payout.disputed` | Dispute opened on payment |
| `withdrawal.requested` | Researcher requested withdrawal |
| `withdrawal.approved` | Admin approved withdrawal |
| `withdrawal.rejected` | Admin rejected withdrawal |

### VPN
| Action | Trigger |
|---|---|
| `vpn.session_started` | Tunnel activated |
| `vpn.session_terminated` | Tunnel closed (manual or timeout) |
| `vpn.session_revoked` | Admin force-terminated session |
| `vpn.anomaly_detected` | Traffic anomaly flagged |

### Admin
| Action | Trigger |
|---|---|
| `admin.nim_toggled` | NIM API enabled/disabled |
| `admin.config_changed` | System configuration modified |
| `admin.user_impersonated` | Admin viewed user context |

---

## 3. Immutability Rules

- Audit log rows are **INSERT-only** — no updates or deletes allowed.
- Database role for the application has `REVOKE DELETE, UPDATE ON audit_logs`.
- Backup audit logs are replicated to a separate read-only database for compliance.

---

## 4. Query Examples

```sql
-- Find all admin actions in the last 24 hours
SELECT * FROM audit_logs
WHERE actor_role = 'admin' AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- Trace all actions on a specific report
SELECT * FROM audit_logs
WHERE target_type = 'vulnerability_report' AND target_id = 'report-uuid'
ORDER BY created_at ASC;

-- Find failed login attempts from an IP
SELECT * FROM audit_logs
WHERE action = 'auth.login_failed' AND ip_address = '192.168.1.100'
ORDER BY created_at DESC;
```

---

## 5. Retention

| Category | Retention Period |
|---|---|
| Authentication events | 2 years |
| Financial events | 5 years |
| VPN events | 1 year |
| General admin actions | 2 years |
