# Business Model Canvas — Cypher

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `business-model-canvas`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


## 1. Customer Segments

| Segment | Description |
|---|---|
| **Security Researchers** | Freelance ethical hackers, pentesters, and bug hunters seeking paid vulnerability disclosure opportunities |
| **Organizations (Companies)** | Egyptian and regional businesses (fintech, e-commerce, SaaS, gov-adjacent) that need continuous security coverage without a full internal red team |
| **Enterprise / High-Value Targets** | Larger firms requiring managed, scoped programs with SLA-backed triage and isolated VPN testing environments |

---

## 2. Value Propositions

### For Researchers
- Access to a curated marketplace of paid bug bounty programs
- KYC-verified identity = credibility and trust with organizations
- Transparent wallet + double-entry ledger for instant, auditable payouts
- Isolated VPN testing environments — safe, legal scope enforcement
- Reputation system and CVSS-scored report feedback

### For Organizations
- On-demand access to a vetted researcher pool — no recruitment cost
- Managed triage layer (Cypher staff reviews before org sees anything)
- AI-assisted duplicate detection and severity scoring
- Full audit trail, dispute resolution, and compliance documentation
- Controlled program scoping with VPN-enforced boundaries

---

## 3. Channels

- **Platform website** — public program explorer, researcher/org landing pages
- **Direct sales** — org onboarding and account management
- **Community & word-of-mouth** — researcher reputation leaderboards, social sharing of disclosed CVEs
- **Partner referrals** — cybersecurity firms, compliance consultancies
- **Content marketing** — FAQ, educational pages, disclosed vulnerability writeups

---

## 4. Customer Relationships

| Type | How |
|---|---|
| **Self-service** | Researchers sign up, complete KYC, browse and join programs autonomously |
| **Assisted onboarding** | Org onboarding wizard + account manager for enterprise clients |
| **Managed service** | Cypher triage team handles report validation before org involvement |
| **Community** | Leaderboards, reputation scores, and researcher performance dashboards |
| **Support** | In-platform support tickets, dispute resolution, admin command center |

---

## 5. Revenue Streams

| Stream | Model |
|---|---|
| **Platform fee on payouts** | % commission taken from each bounty paid to researchers (primary revenue) |
| **Organization subscription / program fee** | Monthly or per-program fee for orgs to publish and manage programs |
| **Managed triage SLA tier** | Premium tier for guaranteed triage turnaround time |
| **VPN environment provisioning** | Usage-based fee for isolated testing infrastructure |
| **Enterprise contracts** | Fixed-fee managed programs for large orgs with custom scopes |

---

## 6. Key Resources

| Resource | Detail |
|---|---|
| **Platform** | FastAPI backend, React frontend, PostgreSQL, Celery async workers |
| **Triage team** | Cypher staff who validate and score incoming vulnerability reports |
| **KYC pipeline** | OCR + face-liveness verification ensuring researcher identity |
| **VPN infrastructure** | Isolated environments for safe, scoped security testing |
| **AI models** | Duplicate detection, CVSS scoring, reputation recalculation |
| **Researcher community** | Verified pool of ethical hackers (the supply side of the marketplace) |

---

## 7. Key Activities

- Vetting and onboarding security researchers (KYC, reputation tracking)
- Running the triage pipeline (AI pre-screening → staff review → org delivery)
- Maintaining VPN testing environments for scoped program access
- Processing payouts through a compliant double-entry ledger
- Dispute resolution and audit logging for every sensitive action
- Org program lifecycle management (create, scope, publish, close)

---

## 8. Key Partnerships

| Partner | Role |
|---|---|
| **Payment / banking rails** | Wallet funding and researcher withdrawals (local Egyptian + international) |
| **KYC / OCR providers** | EasyOCR, face liveness APIs for identity verification |
| **Cloud / VPN infrastructure** | VPN provisioning and isolated environment hosting |
| **Compliance & legal** | Responsible disclosure legal frameworks, data protection (Egypt PDPL) |
| **Cybersecurity firms** | Referral partners who recommend Cypher to their clients |

---

## 9. Cost Structure

| Cost | Type |
|---|---|
| **Engineering & platform** | Salaries, hosting, CI/CD — largest fixed cost |
| **Triage team** | Staff salaries for report validation (scales with volume) |
| **VPN infrastructure** | Variable — scales with active programs |
| **KYC verification** | Per-submission API costs (OCR, face match) |
| **Payment processing** | Transaction fees on withdrawals and deposits |
| **Sales & marketing** | Org acquisition, researcher community growth |
| **Legal & compliance** | Responsible disclosure policies, data privacy |

---

## Summary

Cypher is a **managed bug bounty marketplace** positioned for the Egyptian and regional market. It captures value by sitting between organizations that need security coverage and researchers who supply it — taking a platform fee on every bounty while differentiating through a human-backed triage layer, KYC-verified researchers, AI-assisted scoring, and controlled VPN testing environments.
