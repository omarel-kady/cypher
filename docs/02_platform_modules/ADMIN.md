# Administrator Portal Manual

## Document Metadata
- **Type:** User & Workflow Manual
- **Tags:** `admin`, `super-admin`, `moderation`, `audit-logs`, `ai-management`, `finance`
- **Relationships:** Defines client page routes and backend capabilities for the Admin/Super Admin user roles.
- **Related Links:** [UML](UML.md), [AI_ML](AI_ML.md), [VPN](VPN.md), [REPUTATION](REPUTATION.md)
- **Last Updated:** 2026-05-20

---

## 1. KYC Onboarding & KYB Company Approvals

Administrators act as the final verification gate for researcher identities and company workspace registrations.

*   **Page Route:** `/admin/verifications`
*   **Verification Queues:**
    *   **Researcher KYC Reviews:**
        1.  The dashboard displays pending KYC verification reports.
        2.  Admins review government ID scans, selfie snapshots, and EasyOCR data side-by-side.
        3.  View YuNet/SFace ONNX matching scores (cosine distance).
        4.  **Action:** Click **Approve** to verify the researcher, enabling program applications and VPN access. Click **Reject** and provide a reason (e.g., "Blurry photo", "Name mismatch") to reset the researcher's onboarding wizard.
    *   **Organization KYB Reviews:**
        1.  Displays pending KYB verification documents.
        2.  Admins inspect company documents alongside the NVIDIA NIM Vision review score (`GOOD`, `MODERATE`, `BAD`).
        3.  **Action:** Click **Approve** to verify the company workspace, allowing them to fund escrows and publish private programs.

---

## 2. Platform Moderation & Safety Center

*   **Page Route:** `/admin/moderation`
*   **User Directory Lookup:** Admins search, filter, and inspect profiles for researchers, organization members, and staff.
*   **Safety Actions:**
    *   **Lock Accounts:** Toggle the `is_active` flag to instantly ban/unban users.
    *   **Abuse Score Tracking:** View safety violations in the `abuse_score` table. Admins can manually add abuse points or clear history flags.
    *   **Chained Audit Logs:** Inspect system-wide events in the `audit_log` table. Logs record timestamps, IP addresses, resources modified, and before/after payloads to ensure system integrity.

---

## 3. Financial Oversight & Withdrawal Processing

Administrators manage system payouts and monitor wallet balances.

*   **Page Route:** `/admin/finance`
*   **Withdrawal Processing:**
    *   Review pending researcher withdrawal requests.
    *   Once the transfer is executed (via bank wire or USDT crypto wallet), click **Approve Withdrawal**. This action marks the `WITHDRAWAL` status as `COMPLETED` and locks the transaction.
    *   If details are incorrect, click **Reject Withdrawal**. This action credits the researcher's wallet balance.
*   **Invoice & Ledger Audit:** Track system-wide invoices, payments, platform fees, and total escrow amounts currently held in organization wallets.

---

## 4. Super Admin settings & AI Controls

Super Administrators have access to global configuration panels to manage staff and control the platform's AI models.

*   **Page Route:** `/admin/command-center`
*   **Key Controls:**

```mermaid
graph TD
    A[Super Admin Dashboard] --> B[Redis AI Kill Switch]
    A --> C[Staff Load Alignments]
    A --> D[AI Verification Approval]
    
    B -->|Toggle 0| E[Disable NVIDIA NIM API Calls]
    B -->|Toggle 1| F[Enable NIM API Calls]
    
    D -->|Approve job| G[Run DeepSeek Verification Sandbox]
```

*   **Redis AI Kill-Switch:** Toggle the Redis key `platform:nim_enabled` to turn off LLM features in case of API latency issues or cost overruns.
*   **AI Verification Queue:** Approve and monitor automated verification jobs (`cypher_ai_verification`) that run DeepSeek models to analyze submitted bugs.
*   **Staff Load Management:** View assigned queues for triage staff, configure load-balancing rules, and adjust department scopes.

---

## 5. Dispute Resolution Center

*   **Page Route:** `/admin/disputes`
*   **Rating Disputes:** Review organization requests to dispute low rating stars. Admins evaluate chat history and decide whether to reinstate or delete the review.
*   **Triage Disputes:** Review cases where researchers dispute rejected findings, issuing final verdicts.
