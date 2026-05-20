# CVSS Engine — Consensus Severity Scoring

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `cvss`, `scoring`, `consensus`, `nim`, `severity`
- **Related Links:** [SEVERITY_PREDICTION.md](SEVERITY_PREDICTION.md), [AI_PIPELINES.md](AI_PIPELINES.md)
- **Last Updated:** 2026-05-20

---

## 1. Consensus Architecture

```mermaid
graph TD
    NLP[Local MLP Severity] --> Consensus[Consensus Engine]
    NIM[NIM CVSS Score] --> Consensus
    Keywords[Keyword Regex Match] --> Consensus
    Consensus --> Final[Final Severity + CVSS Score]
    Final --> Queue[Triage Queue with Priority]
```

---

## 2. CVSS v3.1 Score Mapping

| CVSS Score | Severity Rating | Priority Level |
|---|---|---|
| 9.0 – 10.0 | CRITICAL | P1 — Immediate |
| 7.0 – 8.9 | HIGH | P2 — Urgent |
| 4.0 – 6.9 | MEDIUM | P3 — Normal |
| 0.1 – 3.9 | LOW | P4 — Low |
| 0.0 | INFORMATIONAL | P5 — FYI |

---

## 3. Consensus Scoring Algorithm

The final severity is computed using a weighted consensus of multiple signals:

```
Final_Score = (W_nim × NIM_Score) + (W_nlp × NLP_Score) + (W_kw × Keyword_Score)
```

### Default Weights (configurable via Redis)

| Signal | Weight | Redis Key |
|---|---|---|
| NIM CVSS Score | 0.50 | `ai:consensus_nim_weight` |
| Local MLP Score | 0.35 | `ai:consensus_nlp_weight` |
| Keyword Match Score | 0.15 | `ai:consensus_kw_weight` |

### Score Normalization
- NIM outputs a CVSS score (0.0–10.0) — used directly.
- MLP outputs a severity category — mapped to CVSS midpoint: CRITICAL=9.5, HIGH=8.0, MEDIUM=5.5, LOW=2.0, INFO=0.0.
- Keyword match produces a score based on count and severity of matched patterns (0.0–10.0 scale).

---

## 4. Keyword Regex Severity Map

| Pattern | Base Score | Category |
|---|---|---|
| `remote code execution\|rce` | 9.5 | CRITICAL |
| `sql.?injection\|sqli` | 8.5 | HIGH |
| `cross.?site.?scripting\|xss` | 7.0 | HIGH |
| `privilege.?escalation` | 8.0 | HIGH |
| `idor\|insecure.?direct` | 6.5 | MEDIUM |
| `csrf\|cross.?site.?request` | 6.0 | MEDIUM |
| `information.?disclosure` | 4.0 | MEDIUM |
| `open.?redirect` | 3.5 | LOW |
| `missing.?header` | 2.0 | LOW |

---

## 5. Authority Hierarchy (Conflict Resolution)

When MLP and NIM disagree by more than 2 severity levels:

```mermaid
graph TD
    Disagree{NLP vs NIM differ by > 2 levels?}
    Disagree -->|No| UseConsensus[Use weighted average]
    Disagree -->|Yes| FlagReview[Flag for Manual Review]
    FlagReview --> Staff{Staff Decision}
    Staff --> Override[Staff sets final severity]
```

**Override priority (highest to lowest):**
1. Staff manual assignment (always final)
2. NIM CVSS score (cloud AI with reasoning chain)
3. Local MLP prediction
4. Keyword regex match

---

## 6. NIM CVSS Prompt Template

```
Analyze the following vulnerability report and estimate a CVSS v3.1 base score.

Title: {title}
Description: {description}
Vulnerability Type: {category}
Proof of Concept: {poc_summary}

Respond with:
1. CVSS Base Score (0.0-10.0)
2. Severity Rating (CRITICAL/HIGH/MEDIUM/LOW/INFORMATIONAL)
3. Brief reasoning (2-3 sentences)
```
