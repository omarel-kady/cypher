# VPN States — WireGuard Session Lifecycle

## Document Metadata
- **Type:** State Machine Reference
- **Tags:** `states`, `vpn`, `wireguard`, `lifecycle`, `security`
- **Related Links:** [VPN.md](../04_security_and_vpn/VPN.md), [REPORT_STATES.md](REPORT_STATES.md)
- **Last Updated:** 2026-05-20

---

## VPN Session State Diagram

```mermaid
stateDiagram-v2
    [*] --> PROVISIONING : Researcher requests VPN config

    PROVISIONING --> PENDING_MFA : WireGuard keypair generated, config ready
    PENDING_MFA --> COMPLIANCE_CHECK : MFA code verified successfully
    PENDING_MFA --> PROVISIONING : MFA failed — session reset

    COMPLIANCE_CHECK --> ACTIVE : Device posture check passed
    COMPLIANCE_CHECK --> BLOCKED : Device fails compliance scan

    ACTIVE --> IDLE : No traffic for 30 minutes
    IDLE --> ACTIVE : Traffic resumes
    IDLE --> EXPIRED : No traffic for 24 hours

    ACTIVE --> TERMINATED : Researcher manually disconnects
    ACTIVE --> REVOKED : Admin force-revokes session
    ACTIVE --> ANOMALY_HOLD : Anomaly detection flags session

    ANOMALY_HOLD --> ACTIVE : Admin clears anomaly flag
    ANOMALY_HOLD --> REVOKED : Admin confirms threat

    EXPIRED --> [*]
    TERMINATED --> [*]
    REVOKED --> [*]
    BLOCKED --> [*]
```

---

## State Definitions

| State | Description |
|---|---|
| `PROVISIONING` | WireGuard keypair being generated server-side |
| `PENDING_MFA` | Config delivered — awaiting researcher MFA verification |
| `COMPLIANCE_CHECK` | Local agent scanning device posture (AV, disk encryption, OS version) |
| `ACTIVE` | Tunnel established — researcher has split-tunnel routing access to org scope |
| `IDLE` | Session open but no data packets in 30 min |
| `EXPIRED` | Session automatically expired after 24h idle |
| `TERMINATED` | Clean disconnect by researcher |
| `REVOKED` | Admin force-terminated — peer entry removed from routing table |
| `ANOMALY_HOLD` | Suspicious traffic pattern detected — session rate-limited |
| `BLOCKED` | Device compliance failed — session denied, no access granted |

---

## The 5-Phase Gate

Each VPN session must pass all 5 phases sequentially:

| Phase | Gate | Check |
|---|---|---|
| **1** | Server Setup | WireGuard keypair generation + config file creation |
| **2** | MFA Confirmation | TOTP / Email / SMS / WhatsApp / Face ID verified |
| **3** | Device Compliance | Anti-virus active, disk encrypted, OS patched |
| **4** | Session Activation | Peer config inserted into routing table — tunnel live |
| **5** | Anomaly Monitoring | Continuous traffic pattern analysis — auto-alert on deviation |

---

## VPN Mode Types

| Mode | Description |
|---|---|
| `ORG_MANAGED` | Organization runs its own WireGuard server — Cypher provisions keys only |
| `CYPHER_MANAGED` | Cypher operates the VPN server — full routing and monitoring control |
