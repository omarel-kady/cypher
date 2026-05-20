# Reputation & Ranking Mechanics

## Document Metadata
- **Type:** Documentation & Guides
- **Tags:** `reputation`, `scoring`, `leaderboard`, `gamification`
- **Relationships:** Governed by `scoring_service.py` and `reputation_service.py`.
- **Related Links:** [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## 1. Researcher Reputation (Points & Ranking)

Researcher reputation is a multi-dimensional score tracked in `researcher.reputation_score`. It drives the global leaderboard, determines access tiers, and rewards high-quality, consistent contributions.

### 🛡️ The Core Formula
For every accepted (confirmed) bug report, points are calculated using the following formula:

$$Final\ Points = (Base \times Difficulty \times FirstBlood \times Streak) \times Accuracy \times Trust \times DiminishingReturns - Penalties$$

### 📊 Calculation Components

#### A. Base Points & Severity Multipliers
Bugs are scored according to their final severity determined during triage. Severity multipliers ensure that critical and complex vulnerability findings are rewarded far more than low-severity findings.

| Severity | Base Points | Difficulty Multiplier | Total Base Points |
| :--- | :--- | :--- | :--- |
| **CRITICAL** | 200 | 3.0x | **600 pts** |
| **HIGH** | 100 | 2.0x | **200 pts** |
| **MEDIUM** | 50 | 1.5x | **75 pts** |
| **LOW** | 20 | 1.0x | **20 pts** |
| **NONE (Informational)** | 5 | 1.0x | **5 pts** |

#### B. First Blood Bonus (1.5x)
*   **Trigger:** Awarded to the **first** researcher to report a valid bug of a given severity level (or higher) in a specific bounty program.
*   **Purpose:** Rewards speed, deep reconnaissance, and prompt submission.

#### C. Streak Bonus (1.0x – 1.3x)
*   **Trigger:** Rewards continuous active participation. For every consecutive week in which the researcher has at least one accepted vulnerability report, they receive a **+5% streak bonus**.
*   **Cap:** The streak bonus is capped at **+30%** (1.3x multiplier) after 6 active weeks. A single week without an accepted submission resets the streak to 0%.

#### D. Signal-to-Noise Ratio (Accuracy Multiplier)
*   **Formula:** `Accepted Reports / Total Submissions`
*   **Range:** **0.5x to 1.4x**
*   **Logic:**
    *   Researchers with 100% accuracy are rewarded with a **1.4x multiplier** on their earned points.
    *   High-volume spam or low-quality submissions dilute the researcher's ranking. If accuracy drops below 50%, the multiplier scales down to **0.5x**, significantly reducing all earned points.

#### E. Trust Multiplier (1.2x)
*   **Trigger:** Enforced when a researcher successfully completes **KYC (Know Your Customer) Verification**.
*   **Bonus:** A permanent **+20% bonus** (+1.2x) applied to all points gained on the platform.

#### F. Diminishing Returns (DR)
*   **Formula:** $0.85^{(n-1)}$ (with a hard floor of **0.30**) where $n$ is the count of accepted bugs of the same severity in a single program.
*   **Purpose:** Prevents researchers from "farming" duplicate or simple variants of the same bug type to artificially inflate leaderboard status.

#### G. Penalties (Direct Deductions)
Point deductions are applied immediately when submissions are rejected with negative tags:
*   **Duplicate Report:** `-10 pts`
*   **Invalid / Not Applicable Report:** `-20 pts`
*   **Spam Submission:** `-50 pts` (triggered by multiple low-quality or automatic submissions in a short window)

#### H. Monthly Inactivity Decay
*   **Trigger:** Executed via a monthly scheduled Celery beat task (`apply_decay_task`).
*   **Decay rate:** If a researcher goes **more than 30 days** without submitting a valid report, they lose **2% of their total accumulated score** each month until they resume active submissions.

---

## 2. Badge Tiers (Researcher)

Reputation points translate directly into platform status and unlock progressively more lucrative benefits:

| Tier | Points Range | Platform Privileges & Benefits |
| :--- | :--- | :--- |
| **Bronze** | `0 - 250` | Standard access to all public vulnerability disclosure programs. |
| **Silver** | `251 - 500` | Early access to private, invite-only program applications. |
| **Gold** | `501 - 1,000` | Custom profile themes, priority triage processing, and priority support. |
| **Platinum** | `1,001+` | Exclusive access to high-value "Elite" programs, private VPN subnets, and swag eligibility. |

---

## 3. Organization Reputation (Maturity Index)

Organization reputation is rated on a **0.00 to 5.00 Star** scale and stored in `organization.reputation_score`. It is calculated as the arithmetic mean of ratings submitted by researchers.

### ⭐ Core Rating Formula

$$Org\ Reputation = \frac{\sum (Researcher\ Ratings)}{Total\ Reviews}$$

### 🗝️ Rules & Protections
1.  **Valid Reviews Only:** Reviews can only be submitted by a researcher after a report has been officially **Resolved & Paid**.
2.  **Dispute Protection:** If an organization flags a researcher's review as "Disputed" due to disagreement or unfair rating, it is excluded from the average calculation. An admin must review the dispute. Once resolved, the review is either reinstated or permanently discarded.
3.  **Real-Time Processing:** The score is re-evaluated by the `recalculate_reputation` Celery task on every review submit/update.
4.  **Internal Security Maturity Index (Grades A to F):**
    Aside from the public star rating, an internal maturity index is calculated for organizations, factoring in:
    *   **MTTR (Mean Time to Respond):** How long on average it takes the organization to triage a submitted bug.
    *   **Payout Consistency:** The frequency and speed of funding the program's wallet and paying out resolved bounties.
    *   **Qualitative Feedback:** Keyword analysis of researcher comments.

---

## 4. Technical Implementation Summary

| Component | Researcher Reputation | Organization Reputation |
| :--- | :--- | :--- |
| **Database Attribute** | `researcher.reputation_score` | `organization.reputation_score` |
| **Service Layer File** | [scoring_service.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/app/services/scoring_service.py) | [reputation_service.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/app/services/reputation_service.py) |
| **Background Celery Tasks** | `award_bug_points_task`, `apply_penalty_task`, `apply_decay_task` | `recalculate_reputation` |
| **Storage Unit** | Integer Points | Decimal (0.00 - 5.00) Stars |
| **Exclusion Rules** | None | Out-of-scope/unfunded reviews, active disputes |
