# AI Confidence System — Score Thresholds & Trust Calibration

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `ai`, `confidence`, `thresholds`, `trust`, `calibration`, `sgd-classifier`
- **Related Links:** [CVSS_ENGINE.md](CVSS_ENGINE.md), [AI_PIPELINES.md](AI_PIPELINES.md), [SEVERITY_PREDICTION.md](SEVERITY_PREDICTION.md)
- **Last Updated:** 2026-06-14

---

## 1. Confidence Score Sources

| Source | Range | Description |
|---|---|---|
| **Calibrated Classifier Probability** | 0.0 – 1.0 | Max probability from `CalibratedClassifierCV` output — realistic calibrated probabilities (unlike raw MLP softmax) |
| **NIM Reasoning Confidence** | 0.0 – 1.0 | Extracted confidence from NIM response metadata |
| **Duplicate Cosine Similarity** | 0.0 – 1.0 | Cosine similarity score from TF-IDF duplicate check |
| **Keyword/Rule Match** | Boolean + CVSS | Security rule triggered or keyword matched (not a probability — acts as floor) |

---

## 2. Decision Thresholds

### Severity Prediction Confidence
| Range | Label | UI Display | Staff Action Required |
|---|---|---|---|
| >= 0.90 | **High** | 🟢 Green badge "AI Confident" | Review suggested — accept/override |
| 0.70 – 0.89 | **Medium** | 🟡 Yellow badge "Review Recommended" | Staff must confirm severity |
| < 0.70 | **Low** | 🔴 Red badge "Manual Required" | Staff must set severity manually |

### Threshold Tuning — Security Override
The classifier also applies aggressively-lowered **prediction** thresholds to maximize recall on dangerous vulnerabilities:

| Prediction Threshold | Applied When | Effect |
|---|---|---|
| CRITICAL predicted if P(CRITICAL) ≥ **0.25** | Always | Catches edge-case critical threats even at 25% probability |
| HIGH predicted if P(HIGH) ≥ **0.30** | If not already CRITICAL | Same principle — prefer false positives over false negatives |
| Standard argmax | Neither threshold met | Normal max-probability selection |

> These thresholds are separate from the **confidence display** thresholds above. A CRITICAL prediction at 0.27 confidence is still shown to staff with the 🔴 "Manual Required" badge, but the prediction itself is still CRITICAL.

### Duplicate Confidence
| Range | Label | Action |
|---|---|---|
| >= 0.95 | **Near-Certain** | Auto-close if Redis toggle `ai:auto_duplicate_close = true` |
| 0.80 – 0.94 | **Likely Duplicate** | Flag for staff confirmation |
| 0.60 – 0.79 | **Possible Similarity** | Show info panel — no flag |
| < 0.60 | **No Match** | No duplicate indication |

---

## 3. Deployment Safety Gate

Before a new model is promoted to active production, `test_model.py` runs an automated gate:

| Metric | Gate Threshold | Consequence if Failed |
|---|---|---|
| HIGH/CRITICAL Combined Recall | **> 0.90** | Deployment blocked — model cannot be set as active |
| Adversarial test case pass rate | 100% | Deployment blocked |

This ensures the model in production always maintains security-first recall guarantees.

---

## 4. Triage Dashboard Indicators

```
┌──────────────────────────────────────────────────────┐
│  Report: SQL Injection in User Search API            │
│                                                      │
│  Rule Engine:   CRITICAL floor (sqli matched)        │
│  ML Engine:     HIGH [████████░░] 0.82               │
│  NIM Engine:    HIGH CVSS 8.5                        │
│  Consensus:     CRITICAL (RULE floor enforced)       │
│                                                      │
│  Duplicate:   No Match    [██░░░░░░░░] 0.23          │
│  AI Confidence: HIGH      [███████░░░] 0.82          │
│                                                      │
│  ⚠️ Review Recommended — Rule floor overrode ML      │
└──────────────────────────────────────────────────────┘
```

---

## 5. Calibration & Drift Monitoring

| Metric | Threshold | Alert |
|---|---|---|
| ML HIGH/CRITICAL Recall (rolling 30 days) | < 90% | Retrain model alert to admin |
| NIM agreement rate with staff | < 60% | Review NIM prompt template |
| Average confidence score | < 0.65 | Corpus quality degradation alert |
| False duplicate rate | > 15% | Adjust duplicate threshold |

---

## 6. Staff Override Tracking & Continuous Learning

When staff overrides an AI suggestion, the system logs it in `ml_feedback`:

```json
{
  "bug_id": "uuid",
  "ai_severity": "MEDIUM",
  "ai_confidence": 0.76,
  "consensus_source": "ML",
  "staff_severity": "HIGH",
  "override_reason": "Exploitable in production environment with auth bypass",
  "staff_id": "uuid",
  "timestamp": "2026-06-14T18:00:00Z"
}
```

These overrides feed back into the retraining dataset via the **Continuous Learning Loop** (`ML_Feedback` SQLAlchemy model) to improve future predictions.
