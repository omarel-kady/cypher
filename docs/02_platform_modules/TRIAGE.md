# Triage Staff Manual

## Document Metadata
- **Type:** User & Workflow Manual
- **Tags:** `triage`, `vulnerability-review`, `duplicate-finder`, `severity-consensus`, `remediation`
- **Relationships:** Defines client page routes and backend capabilities for the Triage Staff user role.
- **Related Links:** [UML](UML.md), [AI_ML](AI_ML.md), [REPUTATION](REPUTATION.md)
- **Last Updated:** 2026-06-14

---

## 1. Auto-Assignment & Team Load Balancing

To prevent bottlenecks, incoming vulnerability reports are distributed across staff members based on workload.

*   **Page Route:** `/triage/team-load`
*   **Mechanics:**
    1.  **Workload Metrics:** The dashboard tracks active report counts assigned to each triage member.
    2.  **Routing Engine:** The system routes incoming reports to staff with the lowest current workload.
    3.  **Manual Reassignment:** Triage managers can override auto-assignments and manually redistribute reports.

---

## 2. The Triage Queue & Report Details

*   **Page Route:** `/triage/queue`
*   **Triage Interface:**
    *   Shows submitted reports sorted by SLA deadlines or severity flags.
    *   Highlights reports containing duplicate alerts or high similarity flags.
*   **Report Detail View (`/triage/reports/{id}`):**
    *   Displays researcher description, reproduction steps, in-scope assets, and POC attachments.
    *   Shows the **AI Triage Panel** (3 engine cards):
        *   **Rule Engine Result:** Indicates if a keyword/pattern rule triggered a severity floor (e.g., `CRITICAL floor — sql injection matched`).
        *   **ML Engine (Calibrated SGDClassifier):** Outputs local severity prediction + confidence probability. Shown with color badge (🟢 ≥0.90, 🟡 0.70–0.89, 🔴 <0.70).
        *   **NVIDIA NIM (Llama-3.3-70b) Analysis:** Displays estimated CVSS score, reasoning chain, attack vector, and confidence metrics.
        *   **Consensus Engine Result:** Final resolved severity and source (`RULE`, `ML`, `NIM`, or `DEFAULT`).
        *   **Duplicate Intel Panel:** Lists similar bugs with cosine similarity scores.

---

## 3. Reviewing Duplicates & Similar Bugs

*   **Trigger:** If the TF-IDF Cosine Similarity index exceeds `0.80`, the UI displays a warning banner.
*   **Triage Action:**
    1.  Click **Compare Similar Bugs** to view a side-by-side comparison of description text and reproduction steps.
    2.  **Confirmation:** If the bug is verified as a duplicate, select the matching baseline bug ID and mark the report as a duplicate. This action links the report to the original submission and applies a `-10 points` reputation penalty to the researcher.

---

## 4. Consensus Decisions & Severity Overrides

Staff members review automated scores and make the final decision on a report.

```mermaid
graph TD
    A[Inspect AI/ML Consensus Card] --> B{AI Severity Accurate?}
    B -->|Yes| C[Approve Severity Tier]
    B -->|No| D[Select Severity Override Tier]
    C --> E[Submit Decision]
    D --> E
    E --> F{Select Triage Decision}
    F -->|Accept| G[Move to ACCEPTED. Notify Organization]
    F -->|Reject| H[Select Reject Reason. Move to REJECTED]
    F -->|Needs Info| I[Write request comment. Move to NEEDS_INFO]
```

### Decision Gates
1.  **Accept:** Validates the finding. The report moves to `ACCEPTED`, and the final severity and CVSS scores are locked.
2.  **Reject:** If the bug is out-of-scope, invalid, or not reproducible, select **Reject**. This moves the report to `REJECTED`, requiring staff to choose a rejection category.
3.  **Needs Info:** If a proof of concept is missing, select **Needs Info** to pause the triage timer. This changes the status to `NEEDS_INFO` and notifies the researcher to upload additional details.

---

## 5. AI Tool Integrations

Triage staff can leverage several built-in AI tools:

*   **Executive Summary:** Click **Request CISO Summary** to call `meta/llama-3.2-3b-instruct`. This action generates a 3-5 sentence plain-English summary of the vulnerability.
*   **Remediation Guide:** Click **Suggest Remediation** to call `meta/llama-3.1-405b-instruct`. The model evaluates the CWE type and vulnerable parameters, returning a step-by-step fix guide and code block.
*   **AI Code Verification:** Staff can request automated verification of a bug. This action creates a verification job (`cypher_ai_verification`) that runs a DeepSeek model on the code target after admin approval.
*   **Re-trigger ML Engine:** Staff can selectively re-run only the Calibrated SGDClassifier (`engine=ml`) to get an updated local prediction after editing bug details, without overwriting the existing NIM analysis.
*   **Severity Override & Continuous Learning:** When staff override an AI-suggested severity, the system logs the override to `ml_feedback` (including the AI prediction, confidence score, and staff-assigned severity). These overrides feed back into the next model retraining cycle to improve future predictions.

---

## 6. Dispute & Conflict Handlers

*   **Page Route:** `/triage/disputes`
*   **Rating Disputes:** Review cases where organizations dispute researcher reviews. Staff evaluate transaction logs and decide whether to reinstate or delete the review.
*   **Triage Decision Disputes:** If a researcher disputes a rejected status, staff re-evaluate the target scope and triage timeline to issue a final verdict.
