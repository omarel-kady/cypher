# Cypher Reputation System Documentation

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `reputation-logic`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


This document explains the technical implementation and mathematical logic behind the reputation systems for both Researchers and Organizations on the Cypher platform.

---

## 1. Researcher Reputation (Ranking & Points)

Researcher reputation is a complex, multi-dimensional score used for the global leaderboard and to determine "Badge Tiers" (Bronze, Silver, Gold, Platinum).

### The Formula
Every time a bug report is **Accepted (Confirmed)**, points are calculated using the following formula:

$$Final\ Score = (Base \times Difficulty \times FirstBlood \times Streak) \times Accuracy \times Trust \times DiminishingReturns - Penalties$$

### Components Breakdown

#### A. Base Points (by Severity)
The starting point based on the final severity assigned during triage:
- **CRITICAL**: 200 pts
- **HIGH**: 100 pts
- **MEDIUM**: 50 pts
- **LOW**: 20 pts
- **NONE (Informational)**: 5 pts (Note: Usually doesn't earn points in restricted programs)

#### B. Difficulty Multiplier
Higher severity bugs require more skill and are rewarded exponentially:
- **CRITICAL**: 3.0x
- **HIGH**: 2.0x
- **MEDIUM**: 1.5x
- **LOW/NONE**: 1.0x

#### C. First Blood Bonus (1.5x)
Awarded if you are the first researcher to report a bug of that severity level (or higher) in a specific program.

#### D. Streak Bonus (Up to 1.3x)
Rewards consistency. Researchers earn a **+5% bonus per active week** (weeks with at least one accepted submission), capped at **+30% (1.3x)**.

#### E. Accuracy Multiplier (0.5x – 1.4x)
Calculated based on your "Signal-to-Noise" ratio (Accepted Reports / Total Submissions):
- **High Accuracy (100%)**: Up to 1.4x multiplier.
- **Low Accuracy (<50%)**: Multiplier drops as low as 0.5x.

#### F. Trust Multiplier (1.2x)
A flat **+20% bonus** to all points earned if the researcher has completed **KYC Verification**.

#### G. Diminishing Returns (DR)
To prevent "farming" easy bugs in the same program, points for the $n$-th bug of the same severity in one program are multiplied by $0.85^{(n-1)}$, with a floor of $0.30$.

#### H. Penalties
Points are deducted immediately for low-quality submissions:
- **Duplicate**: -10 pts
- **Invalid/Not Applicable**: -20 pts
- **Spam**: -50 pts (Triggered by multiple rejected reports in a short window)

#### I. Monthly Decay
To keep the leaderboard fresh, inactive researchers (no submissions for >30 days) lose **2% of their total score** every month.

---

## 2. Organization Reputation (Stars)

Organization reputation is a simpler metric (0.00 to 5.00 stars) that reflects how researchers perceive the organization's transparency, responsiveness, and payout fairness.

### The Logic
The score is the **arithmetic mean** of all ratings received from researchers.

$$Org\ Reputation = \frac{\sum (Researcher\ Ratings)}{Total\ Reviews}$$

### Key Rules:
1. **Source of Data**: After a report is resolved and paid, the researcher is prompted to rate the organization from 1 to 5 stars.
2. **Review Filtering**:
   - Only **Researcher-to-Organization** reviews (ReviewType: `RESEARCHER_REVIEWED`) are counted.
   - **Disputed Reviews**: If a review is marked as "Disputed" and not yet resolved by an admin, it is **excluded** from the average to prevent retaliatory ratings.
3. **Real-Time Updates**: The score is recalculated by a background Celery task (`recalculate_reputation`) every time a new valid review is submitted.

---

## 3. Implementation Summary

| Metric | Researcher | Organization |
| :--- | :--- | :--- |
| **Primary Unit** | Points (Integers/Floats) | Stars (0.00 - 5.00) |
| **Calculation** | Multiplicative Formula | Average (Mean) |
| **Storage** | `researcher.reputation_score` | `organization.reputation_score` |
| **Service** | `scoring_service.py` | `reputation_service.py` |
| **Background Task** | `award_bug_points_task` | `recalculate_reputation` |
