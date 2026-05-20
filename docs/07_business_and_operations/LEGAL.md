# Legal — NDA Contracts, Platform Terms & Policies

## Document Metadata
- **Type:** Business & Legal Reference
- **Tags:** `legal`, `nda`, `terms`, `policies`, `contracts`
- **Related Links:** [COMPLIANCE.md](COMPLIANCE.md), [PROGRAMS.md](../02_platform_modules/PROGRAMS.md)
- **Last Updated:** 2026-05-20

---

## 1. NDA (Non-Disclosure Agreement)

### When Required
- Before a researcher gains access to program details and testing scope
- Signed digitally within the platform (browser-based)

### NDA Key Clauses
| Clause | Description |
|---|---|
| **Confidentiality** | All vulnerability details are confidential until publicly disclosed by org |
| **Scope Restriction** | Testing limited to in-scope assets defined by program |
| **No Public Disclosure** | Researcher may not publish findings without org written consent |
| **Duration** | 2 years from signing date |
| **Breach Penalty** | Account ban + potential legal action |
| **Safe Harbor** | Good-faith security research protected from legal retaliation |

### Signing Flow
```mermaid
sequenceDiagram
    autonumber
    actor R as Researcher
    participant P as Platform
    actor O as Organization

    R ->> P: Apply to Program
    P ->> R: Present NDA Document
    R ->> P: Review + Digital Signature
    P ->> P: Record signature timestamp + IP + user-agent
    P ->> O: Notify NDA signed
    O ->> P: Confirm & fund escrow
    P ->> R: Access granted
```

---

## 2. Platform Terms of Service

### User Obligations
| Rule | Applies To |
|---|---|
| Accurate registration information | All users |
| Complete KYC/KYB verification | Researchers / Organizations |
| Respect program scope boundaries | Researchers |
| Timely payment of accepted bounties | Organizations |
| No automated scanning without permission | Researchers |
| No denial-of-service testing | Researchers |
| No social engineering attacks | Researchers |

### Platform Rights
| Right | Description |
|---|---|
| Account suspension | For rule violations, pending investigation |
| Account termination | For repeated or severe violations |
| Content moderation | Remove inappropriate report content |
| Fee adjustment | Modify platform fee with 30-day notice |
| Service modification | Update platform features and policies |

---

## 3. Privacy Policy Highlights

| Topic | Policy |
|---|---|
| **Data Collection** | Name, email, role, KYC documents, IP addresses, usage analytics |
| **Data Sharing** | Never sold to third parties; shared with orgs only as needed for reports |
| **Cookies** | Essential cookies only (auth token, theme preference) |
| **Analytics** | Anonymous usage metrics for platform improvement |
| **Third-Party Services** | NVIDIA NIM (AI), Twilio (SMS), Resend (email), Firebase (phone auth) |

---

## 4. Dispute Resolution Policy

| Stage | Timeline | Process |
|---|---|---|
| **Filing** | Within 7 days of report decision | Either party files via dispute form |
| **Admin Review** | Within 14 days of filing | Admin reviews evidence, audit logs, communication |
| **Decision** | At review completion | Admin issues binding decision |
| **Appeal** | Within 7 days of decision | One appeal allowed to super admin |
| **Final** | At appeal resolution | Decision is final and binding |

### Dispute Grounds
- Incorrect severity rating affecting bounty amount
- Report wrongly marked as duplicate
- Org refusing to pay accepted report
- Researcher violating scope but claiming valid finding

---

## 5. Safe Harbor Statement

> Cypher supports coordinated vulnerability disclosure. Researchers acting in good faith within program scope are protected from legal retaliation. Organizations participating on Cypher agree to safe harbor provisions for authorized testing activities.

### Safe Harbor Conditions
1. Researcher has signed the program NDA
2. Testing stays within defined program scope
3. No intentional damage to production systems
4. Findings reported exclusively through the platform
5. No data exfiltration beyond minimum PoC requirements
