# Incident Response — Security Incident Playbook

## Document Metadata
- **Type:** Security Playbook
- **Tags:** `incident`, `response`, `breach`, `playbook`, `security`
- **Related Links:** [THREAT_MODEL.md](THREAT_MODEL.md), [AUDIT_LOGGING.md](AUDIT_LOGGING.md)
- **Last Updated:** 2026-05-20

---

## 1. Incident Classification

| Severity | Description | Response Time | Example |
|---|---|---|---|
| **SEV-1** | Active data breach or system compromise | < 15 minutes | KYC documents exfiltrated |
| **SEV-2** | Vulnerability exploited, no data loss confirmed | < 1 hour | Unauthorized API access detected |
| **SEV-3** | Suspicious activity, investigation needed | < 4 hours | Unusual login patterns |
| **SEV-4** | Policy violation, low risk | < 24 hours | Failed rate limit bypass attempts |

---

## 2. Response Flow

```mermaid
graph TD
    Detect[1. Detection] --> Classify[2. Classification]
    Classify --> Contain[3. Containment]
    Contain --> Investigate[4. Investigation]
    Investigate --> Remediate[5. Remediation]
    Remediate --> Recover[6. Recovery]
    Recover --> Review[7. Post-Incident Review]
```

---

## 3. Playbook: Data Breach

1. **Contain:** Immediately revoke all active JWT tokens (Redis flush of token blacklist)
2. **Isolate:** Disable affected user accounts (`status = SUSPENDED`)
3. **Preserve:** Snapshot all audit logs for the affected time window
4. **Notify:** Alert all platform admins via system notification
5. **Investigate:** Trace access patterns through audit logs — identify entry point
6. **Remediate:** Patch vulnerability, rotate JWT secret key, rotate database credentials
7. **Recover:** Re-enable services, force all users to re-authenticate
8. **Report:** Document findings in incident report

---

## 4. Playbook: Rogue Researcher Isolation

1. **Detect:** Anomaly detection flags suspicious VPN traffic or report patterns
2. **Suspend:** Set researcher status to `SUSPENDED` — immediate JWT blacklist
3. **Revoke VPN:** Remove WireGuard peer from all active routing tables
4. **Freeze Wallet:** Block all pending withdrawals
5. **Review:** Admin examines all reports, VPN logs, and communication threads
6. **Decision:** Ban permanently or lift suspension with warning

---

## 5. Playbook: Key Rotation

### JWT Secret Key
```bash
# Generate new secret
python -c "import secrets; print(secrets.token_hex(32))"

# Update .env
SECRET_KEY=<new_key>

# Restart backend — all existing tokens invalidated automatically
```

### Database Credentials
1. Create new database user with same permissions
2. Update `DATABASE_URL` in `.env`
3. Restart backend
4. Drop old database user
5. Verify connections in health check

### WireGuard Keys
1. Generate new server keypair
2. Update `VPN_SERVER_PUBLIC_KEY` in `.env`
3. Revoke all active VPN sessions
4. All researchers must re-download VPN configs

---

## 6. Communication Matrix

| Audience | SEV-1 | SEV-2 | SEV-3 | SEV-4 |
|---|:---:|:---:|:---:|:---:|
| Platform Admins | Immediate | < 1h | < 4h | Daily digest |
| Affected Users | < 1h | < 4h | If needed | No |
| All Users | If data affected | No | No | No |
| Legal/Compliance | < 24h | If needed | No | No |
