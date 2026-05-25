# Zero Trust — Device Posture & Network Isolation

## Document Metadata
- **Type:** Security Reference
- **Tags:** `zero-trust`, `posture`, `compliance`, `isolation`, `vpn`
- **Related Links:** [VPN.md](VPN.md), [VPN_STATES.md](../08_flows_and_states/VPN_STATES.md)
- **Last Updated:** 2026-05-23

---

## 1. Zero Trust Principles

1. **Never trust, always verify** — every request is authenticated regardless of origin
2. **Least privilege** — users only access what their role permits
3. **Assume breach** — design as if the internal network is compromised
4. **Verify device** — endpoint compliance checked before network access

---

## 2. Device Posture Checks

Before a VPN session is activated, the researcher's device must pass compliance:

| Check | Requirement | Detection Method |
|---|---|---|
| **Anti-Virus** | Active and up-to-date AV software running | Client agent scan |
| **Disk Encryption** | Full disk encryption enabled (BitLocker/FileVault) | OS API query |
| **OS Version** | Minimum supported OS version | User-agent + client report |
| **Firewall** | Host firewall enabled | OS API query |
| **Screen Lock** | Auto-lock configured (< 5 min timeout) | Client agent scan |

### Posture Report Payload
```json
{
  "device_id": "uuid",
  "os": "Windows 11 Pro 23H2",
  "antivirus": { "name": "Windows Defender", "status": "active", "last_update": "2026-05-20" },
  "disk_encryption": { "enabled": true, "method": "BitLocker" },
  "firewall": { "enabled": true },
  "screen_lock": { "enabled": true, "timeout_seconds": 300 },
  "scan_timestamp": "2026-05-20T18:42:00Z"
}
```

---

## 3. Network Isolation

### Split-Tunnel VPN Routing
- Only traffic to in-scope organizational assets routes through the VPN tunnel
- All other traffic (email, browsing, etc.) routes normally through the researcher's ISP
- DNS queries for in-scope domains resolve through the VPN DNS server

### Network Segmentation
```mermaid
graph TD
    Researcher[Researcher Device] --> VPN[WireGuard Tunnel]
    VPN --> Firewall[VPN Firewall Rules]
    Firewall --> Scope[In-Scope Assets Only]
    Firewall -->|Blocked| OOScope[Out-of-Scope Assets]
    Researcher --> ISP[Normal Internet via ISP]
```

---

## 4. Continuous Verification

- **JWT re-validation** on every API request (not cached)
- **VPN heartbeat** every 30 seconds — session revoked if 3 missed
- **Posture re-check** every 4 hours during active VPN session
- **Anomaly monitoring** — traffic pattern analysis flags deviations

---

## 5. Access Tiers

| Tier | Requirements | Access Level |
|---|---|---|
| **Tier 0** | Email verified only | Public pages, program browsing |
| **Tier 1** | KYC approved | Apply to programs, submit reports |
| **Tier 2** | KYC + NDA signed | Access report details, communicate |
| **Tier 3** | KYC + NDA + Posture pass | VPN access to in-scope targets |
