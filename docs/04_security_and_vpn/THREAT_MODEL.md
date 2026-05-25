# Threat Model — Platform Security Threat Analysis

## Document Metadata
- **Type:** Security Reference
- **Tags:** `threat-model`, `security`, `stride`, `risk`
- **Related Links:** [SECURITY.md](SECURITY.md), [VPN.md](VPN.md), [INCIDENT_RESPONSE.md](INCIDENT_RESPONSE.md)
- **Last Updated:** 2026-05-23

---

## 1. Threat Categories (STRIDE)

### Spoofing
| Threat | Target | Mitigation |
|---|---|---|
| Stolen JWT token replay | API endpoints | Short-lived access tokens (30 min) + refresh rotation |
| Fake researcher identity | KYC verification | Face liveness check (YuNet/SFace) + ID OCR cross-match |
| Session hijacking | WebSocket | Token-based WS auth + IP binding |

### Tampering
| Threat | Target | Mitigation |
|---|---|---|
| Report content modification after submission | Reports table | Immutable audit log on all report mutations |
| Ledger balance manipulation | Financial records | Double-entry ledger — balances computed, never stored |
| VPN config file tampering | WireGuard configs | Server-side key generation — client never provides keys |

### Repudiation
| Threat | Target | Mitigation |
|---|---|---|
| Denial of report submission | Report actions | Full audit trail with user ID, IP, timestamp |
| Denial of payment authorization | Financial actions | OTP confirmation + audit log entry |
| Denial of NDA signing | Legal documents | Timestamped signature record in database |

### Information Disclosure
| Threat | Target | Mitigation |
|---|---|---|
| Report data leakage | Vulnerability details | Role-based access control — researchers see only own reports |
| KYC document exposure | PII documents | Encrypted storage + admin-only access |
| VPN traffic interception | Network data | WireGuard encryption (ChaCha20) + split-tunnel routing |

### Denial of Service
| Threat | Target | Mitigation |
|---|---|---|
| API rate flooding | REST endpoints | Rate limiting per IP + per user |
| NIM API exhaustion | AI pipeline | Redis-backed rate limiter (20/hour default) |
| WebSocket connection flood | WS server | Max connections per user + IP-based limits |

### Elevation of Privilege
| Threat | Target | Mitigation |
|---|---|---|
| Role escalation via JWT manipulation | Auth system | Server-side role verification on every request |
| Researcher accessing org endpoints | RBAC routes | `require_role()` dependency injection |
| Staff accessing admin controls | Admin routes | Separate admin JWT claims + route guards |

---

## 2. Critical Asset Register

| Asset | Sensitivity | Protection Level |
|---|---|---|
| Vulnerability reports | HIGH | Encrypted at rest, RBAC, audit logged |
| KYC/KYB documents | CRITICAL | Encrypted storage, admin-only view |
| Financial ledger | CRITICAL | Immutable entries, double-entry accounting |
| VPN keys | CRITICAL | Server-generated, never transmitted in plaintext |
| User credentials | CRITICAL | bcrypt hashed, never stored in plaintext |
| JWT secret key | CRITICAL | Environment variable, rotated quarterly |

---

## 3. Risk Matrix

| Risk | Likelihood | Impact | Overall | Priority |
|---|---|---|---|---|
| JWT token theft | Medium | High | HIGH | P1 |
| NIM API abuse | Low | Medium | MEDIUM | P3 |
| KYC document leak | Low | Critical | HIGH | P1 |
| VPN session hijack | Low | High | MEDIUM | P2 |
| Financial fraud | Low | Critical | HIGH | P1 |
| DDoS on API | Medium | Medium | MEDIUM | P2 |
