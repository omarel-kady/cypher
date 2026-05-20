# Compliance — Regulatory Standards & Data Protection

## Document Metadata
- **Type:** Business & Legal Reference
- **Tags:** `compliance`, `gdpr`, `kyc`, `kyb`, `iso`, `data-protection`
- **Related Links:** [SECURITY.md](../04_security_and_vpn/SECURITY.md), [LEGAL.md](LEGAL.md)
- **Last Updated:** 2026-05-20

---

## 1. Data Protection (GDPR Alignment)

| Principle | Implementation |
|---|---|
| **Lawful Basis** | Consent (registration) + Legitimate Interest (security research) |
| **Data Minimization** | Collect only required fields for each role |
| **Purpose Limitation** | PII used only for verification and platform operations |
| **Storage Limitation** | Retention policies per data category (see below) |
| **Right to Access** | Users can download their data via settings page |
| **Right to Erasure** | Users can request account deletion (admin-approved) |
| **Data Portability** | Reports and profile data exportable as JSON/PDF |
| **Breach Notification** | Admin notified within 1 hour; users within 72 hours |

---

## 2. KYC/KYB Compliance

### KYC (Know Your Customer) — Researchers
| Check | Method | Compliance Standard |
|---|---|---|
| Identity Document | OCR extraction (EasyOCR) | Government-issued ID required |
| Face Liveness | Webcam capture + YuNet/SFace match | Anti-spoofing: requires live camera |
| Document Authenticity | Pattern matching + admin visual review | Manual verification gate |
| Daily Submission Limit | Max 3 per day | Prevents abuse |
| Face Match Threshold | 85% minimum | Configurable via `KYC_FACE_MATCH_THRESHOLD` |

### KYB (Know Your Business) — Organizations
| Check | Method | Compliance Standard |
|---|---|---|
| Commercial Registration | Document upload + NIM vision analysis | Government-issued document |
| Tax Registration | Document upload + admin review | Valid tax ID verification |
| Utility Bill | Document upload for address verification | Recent (< 3 months) |
| Admin Review | Human verification of all documents | Final approval gate |

---

## 3. Data Retention Policies

| Data Category | Retention Period | After Expiry |
|---|---|---|
| User accounts (active) | Indefinite | Maintained |
| User accounts (deleted) | 30 days soft-delete, then anonymize | PII removed |
| KYC/KYB documents | 2 years after verification | Securely deleted |
| Vulnerability reports | 5 years | Archived (read-only) |
| Financial records | 7 years | Legal compliance hold |
| Audit logs | 2 years (security), 5 years (financial) | Archived |
| VPN session logs | 1 year | Deleted |
| Chat messages | 2 years | Archived |

---

## 4. Security Compliance Alignment

| Standard | Status | Notes |
|---|---|---|
| **ISO 27001** | Aligned | Information security management practices followed |
| **SOC 2 Type II** | Planned | Audit trail + access controls in place |
| **PCI DSS** | N/A | No direct payment card processing (escrow model) |
| **OWASP Top 10** | Addressed | Input validation, auth, injection prevention |

---

## 5. Encryption Standards

| Data State | Method | Standard |
|---|---|---|
| Data at rest (DB) | PostgreSQL TDE or disk encryption | AES-256 |
| Data at rest (files) | Encrypted filesystem | AES-256 |
| Data in transit (API) | TLS 1.3 | HTTPS required |
| Data in transit (VPN) | WireGuard | ChaCha20-Poly1305 |
| Passwords | bcrypt | Cost factor 12 |
| JWT signing | HMAC | HS256 |

---

## 6. Access Auditing

All access to PII is logged:
- Who accessed what data
- When it was accessed
- From which IP address
- What action was performed

See [AUDIT_LOGGING.md](../04_security_and_vpn/AUDIT_LOGGING.md) for full schema.
