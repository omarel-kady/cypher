# Organization Portal Manual

## Document Metadata
- **Type:** User & Workflow Manual
- **Tags:** `organization`, `kyb`, `bounty-escrow`, `payouts`, `program-scope`
- **Relationships:** Defines client page routes and backend capabilities for the Organization Member user role.
- **Related Links:** [UML](UML.md), [VPN](VPN.md), [REPUTATION](REPUTATION.md)
- **Last Updated:** 2026-05-23

---

## 1. Registration, Team Invites & KYB Verification

To host programs and interact with researchers, companies must register their workspace and pass the **Know Your Business (KYB)** document verification gate.

### 🏢 Organization Setup & Team Management
*   **Page Route:** `/org/settings/team`
*   **Purpose:** Registers the company name and structure. Owners can invite members using unique registration links or email invitations (managed in the `org_invitation` table). Member permissions are governed by role flags (e.g., `is_owner`, `is_active` in `organization_member`).

### 📄 KYB Verification Pipeline
*   **Page Route:** `/org/onboarding/verify`
*   **The Document Analysis Workflow:**
    1.  **Document Upload:** The organization uploads legal company credentials (business license, tax registry certificates).
    2.  **Visual AI Pre-Screening:** The uploaded files (PDF or images) are parsed by backend workers. PDF pages are rasterized to images via PyMuPDF. An async Celery task (`doc_tasks`) calls the NVIDIA NIM Vision model (`meta/llama-3.2-11b-vision-instruct`) with the document stream.
    3.  **Fallback Check:** If NVIDIA NIM is offline, the task automatically routes the payload to Google Gemini (`GEMINI_API_KEY`). If Gemini is also unavailable, the document score defaults to `MODERATE` for manual inspection.
    4.  **Grading:** The AI returns a completeness score (`GOOD`, `MODERATE`, `BAD`) and a concise summary critique.
    5.  **Admin Review:** A platform administrator inspects the AI summary and the source documents. Once approved, the organization's status updates to `VERIFIED`, unlocking program publishing.

---

## 2. Program Setup & Scope Management

*   **Page Route:** `/org/programs/new` or `/org/programs/{id}/edit`
*   **Asset Scopes:** Organizations define the technical boundaries of their security tests.
    *   **In-Scope:** Targeted assets (e.g., API subdomains, web targets, mobile package identifiers).
    *   **Out-of-Scope:** Excluded resources (e.g., third-party providers, staging environments).
*   **Reward Configuration:** Organizations set bounty ranges for each severity tier:
    *   **Critical:** Minimum to maximum USD bounty (e.g., $5,000 - $10,000).
    *   **High:** USD bounty boundaries (e.g., $2,000 - $4,999).
    *   **Medium:** USD bounty boundaries (e.g., $500 - $1,999).
    *   **Low:** USD bounty boundaries (e.g., $100 - $499).
*   **Bounty Multipliers:** Can adjust reward matrices based on program visibility (Public vs. Private target constraints).

---

## 3. Escrow Funding & Payments

To ensure researchers are guaranteed compensation for valid vulnerability discoveries, Cypher enforces a **Bounty Escrow Model**.

*   **Page Route:** `/org/payments/escrow`
*   **Mechanics:**
    1.  **Researcher Selection:** When an organization selects a researcher, the slot moves to `PENDING_ESCROW` status.
    2.  **Payment Hold:** The organization initiates a payment hold matching the slot's baseline bounty value via `/payments/hold-escrow`.
    3.  **Payment Processing:** The system validates card details (standard Luhn algorithm verification) and charges the organization's account.
    4.  **Ledger Update:** The transaction creates a payment record (status `HELD`) and credits the organization's wallet ledger balance.
    5.  **Activation:** The researcher's slot transitions to `ACTIVE`, opening WireGuard VPN target pathways.

---

## 4. Report Review, Verification & Payout Authorization

Once researchers submit vulnerabilities and they pass the triage queue, the organization is notified to review the findings.

*   **Page Route:** `/org/reports/{id}`
*   **Key Actions:**
    *   **Collaboration Chat:** Organizations discuss findings directly with triage staff or the researcher using the report's built-in message logs.
    *   **Remediation Suggestion:** Triage staff can share the NVIDIA NIM-suggested code fixes with the organization to accelerate remediation.
    *   **AI Code Verification:** Organizations can view details of admin-approved `cypher_ai_verification` checks, which execute code sandboxes or LLM checks to verify bugs.
    *   **Final Payout:** Once the organization confirms a bug is valid, they click **Authorize Payout**. This triggers the `/payments/final-payment` API:
        1.  The payment status changes from `HELD` to `RELEASED`.
        2.  A `DEBIT` ledger entry is applied to the Organization's wallet balance.
        3.  A `CREDIT` ledger entry is applied to the Researcher's wallet balance (minus the platform platform fee).
        4.  The bug status updates to `RESOLVED`.

---

## 5. Organization Review & Disputes

*   **Page Route:** `/org/reviews`
*   **Feedback Rating:** Displays researcher feedback and rating scores (1 to 5 stars). Ratings directly influence the organization's public **Maturity Index**.
*   **Disputing Reviews:** If an organization receives an unfair or retaliatory rating, they can click **Dispute Review** to create a `DISPUTE` record. This action flags the review and temporarily excludes it from the organization's star calculation while it is reviewed by a platform admin.
