# Cypher Platform: Reputation & Ranking Mechanics

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `reputation-calculation`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


This document provides a comprehensive overview of how reputation is calculated for both **Researchers** and **Organizations** on the Cypher platform.

---

## 1. Researcher Reputation (Points & Ranking)

Researcher reputation is a multi-dimensional score that drives the **Global Leaderboard** and determines **Badge Tiers**. It rewards technical skill, speed, consistency, and professional conduct.

### 🛡️ The Core Formula
For every **Accepted (Confirmed)** bug report, points are awarded using this weighted logic:

$$Final\ Points = (Base \times Difficulty \times FirstBlood \times Streak) \times Accuracy \times Trust \times DR - Penalties$$

### 📊 Calculation Components

#### A. Base Points & Difficulty (Technical Severity)
The higher the severity, the more points earned. Difficulty multipliers ensure "Critical" bugs are significantly more valuable than "Low" severity ones.
- **CRITICAL**: 200 pts × 3.0 multiplier = **600 pts**
- **HIGH**: 100 pts × 2.0 multiplier = **200 pts**
- **MEDIUM**: 50 pts × 1.5 multiplier = **75 pts**
- **LOW**: 20 pts × 1.0 multiplier = **20 pts**
- **INFORMATIONAL**: 5 pts × 1.0 multiplier = **5 pts**

#### B. The "First Blood" Bonus (1.5x)
Awarded to the **first** researcher to report a bug of a specific severity (or higher) in a program. It rewards speed and early discovery.

#### C. Streak Bonus (Up to 1.3x)
Earn a **+5% bonus for every active week** (weeks with at least one accepted report). This caps at **+30%** (1.3x) after 6 consecutive weeks of activity.

#### D. Signal-to-Noise Ratio (Accuracy)
Calculated as: `Accepted Reports / Total Submissions`
- **100% Accuracy**: Up to **1.4x multiplier**.
- **Low Accuracy (<50%)**: Multiplier drops to as low as **0.5x**.
*Rule: Low-quality submissions dilute your high-quality findings.*

#### E. Trust Multiplier (1.2x)
Researchers who have successfully completed **KYC (Know Your Customer) Verification** receive a permanent **+20% bonus** to all points earned.

#### F. Diminishing Returns (DR)
To prevent "farming" simple bugs in one program, points for the $n$-th bug of the same severity in a single program are multiplied by $0.85^{(n-1)}$.

---

## 2. Organization Reputation (Maturity Index)

Organization reputation is measured on a **0.00 to 5.00 Star** scale. It reflects the organization's professionalism and how they are perceived by the researcher community.

### ⭐ The Logic
The score is the **Arithmetic Mean** of all valid researcher reviews.

$$Org\ Reputation = \frac{\sum (Ratings)}{Total\ Reviews}$$

### 🗝️ Key Factors
1. **Source**: Ratings are collected from researchers only after a report is **Resolved & Paid**.
2. **Dispute Protection**: Reviews flagged as "Disputed" are excluded from the average calculation until an admin resolves the conflict. This prevents "retaliatory" ratings from disgruntled researchers.
3. **Maturity Metrics**: While the star rating is public, the internal **Security Maturity Index** (Grade A-F) also factors in:
   - **MTTR (Mean Time to Respond)**: How fast you triage.
   - **Payout Consistency**: How reliably you fund your bounty pool.
   - **Researcher Satisfaction**: Based on direct qualitative feedback.

---

## 3. Badge Tiers (Researcher)

Reputation points translate directly into platform-wide status:

| Tier | Points Required | Benefits |
| :--- | :--- | :--- |
| **Bronze** | 0 - 250 | Standard access to public programs. |
| **Silver** | 251 - 500 | Early access to private invites. |
| **Gold** | 501 - 1,000 | Custom profile themes & priority triage support. |
| **Platinum** | 1,001+ | Exclusive "Elite" program access & swag eligibility. |

---

## 4. Maintenance & Decay

- **Negative Impact**: Points are deducted for **Duplicates (-10)**, **Invalid (-20)**, and **Spam (-50)**.
- **Inactivity Decay**: Researchers inactive for >30 days lose **2% of their total score** monthly to ensure the leaderboard remains competitive.
