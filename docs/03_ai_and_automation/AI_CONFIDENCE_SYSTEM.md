# AI Confidence System — Score Thresholds & Trust Calibration

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `ai`, `confidence`, `thresholds`, `trust`, `calibration`
- **Related Links:** [CVSS_ENGINE.md](CVSS_ENGINE.md), [AI_PIPELINES.md](AI_PIPELINES.md)
- **Last Updated:** 2026-05-23

---

## 1. Confidence Score Sources

| Source | Range | Description |
|---|---|---|
| **MLP Softmax** | 0.0 – 1.0 | Max probability from severity classifier output |
| **NIM Reasoning** | 0.0 – 1.0 | Extracted confidence from NIM response metadata |
| **Duplicate Cosine** | 0.0 – 1.0 | Cosine similarity score from TF-IDF check |
| **Keyword Match** | 0.0 – 1.0 | Normalized count of matched security patterns |

---

## 2. Decision Thresholds

### Severity Confidence
| Range | Label | UI Display | Staff Action Required |
|---|---|---|---|
| >= 0.90 | **High** | Green badge "AI Confident" | Review suggested — accept/override |
| 0.70 – 0.89 | **Medium** | Yellow badge "Review Recommended" | Staff must confirm severity |
| < 0.70 | **Low** | Red badge "Manual Required" | Staff must set severity manually |

### Duplicate Confidence
| Range | Label | Action |
|---|---|---|
| >= 0.95 | **Near-Certain** | Auto-close if Redis toggle enabled |
| 0.80 – 0.94 | **Likely Duplicate** | Flag — staff confirms |
| 0.60 – 0.79 | **Possible Similarity** | Show info panel — no flag |
| < 0.60 | **No Match** | No duplicate indication |

---

## 3. Combined Confidence Score

The overall AI confidence for a report is computed as:

```
Combined = (0.50 × severity_confidence) + (0.30 × consensus_agreement) + (0.20 × keyword_clarity)
```

Where:
- `severity_confidence` = MLP softmax max probability
- `consensus_agreement` = 1.0 - abs(NIM_severity - NLP_severity) / 4
- `keyword_clarity` = min(matched_keywords / 3, 1.0)

---

## 4. Triage Dashboard Indicators

```
┌──────────────────────────────────────────────┐
│  Report: SQL Injection in User Search API    │
│                                              │
│  AI Severity: HIGH        [████████░░] 0.84  │
│  Duplicate:   No Match    [██░░░░░░░░] 0.23  │
│  Overall AI:  Medium      [███████░░░] 0.78  │
│                                              │
│  ⚠️ Review Recommended                       │
└──────────────────────────────────────────────┘
```

---

## 5. Calibration & Drift Monitoring

| Metric | Threshold | Alert |
|---|---|---|
| MLP accuracy (rolling 30 days) | < 70% | Retrain model alert to admin |
| NIM agreement rate with staff | < 60% | Review NIM prompt template |
| Average confidence score | < 0.65 | Corpus quality degradation alert |
| False duplicate rate | > 15% | Adjust duplicate threshold |

---

## 6. Staff Override Tracking

When staff overrides an AI suggestion, the system logs:

```json
{
  "report_id": "uuid",
  "ai_severity": "MEDIUM",
  "ai_confidence": 0.76,
  "staff_severity": "HIGH",
  "override_reason": "Exploitable in production environment",
  "staff_id": "uuid",
  "timestamp": "2026-05-20T18:40:00Z"
}
```

These overrides feed back into the retraining dataset to improve future predictions.
