# Cypher ML Engine — Graduation Metrics Report

## Document Metadata
- **Type:** Evaluation Report
- **Tags:** `ml`, `metrics`, `sgd-classifier`, `calibrated-classifier`, `graduation`, `evaluation`, `recall`, `precision`
- **Related Links:** [ML_UPGRADE_SUMMARY.md](ML_UPGRADE_SUMMARY.md), [SEVERITY_PREDICTION.md](SEVERITY_PREDICTION.md), [AI_CONFIDENCE_SYSTEM.md](AI_CONFIDENCE_SYSTEM.md)
- **Last Updated:** 2026-06-14

---

This report contains the final evaluation metrics for the ML models, calculated against the official `evaluation_dataset.json` and `adversarial_test_cases.json`.

**Deployment Gate Requirement:** HIGH/CRITICAL Combined Recall must be **> 0.90** for a model to be eligible for production deployment.

---

## Model: v1

| Metric | Value |
|---|---|
| **Accuracy** | 0.7500 |
| **Macro Precision** | 0.5583 |
| **Macro Recall** | 0.5814 |
| **Macro F1 Score** | 0.5635 |
| **HIGH/CRITICAL Combined Recall** | **1.0000** *(Deployment Threshold: >0.90)* ✅ |
| **HIGH/CRITICAL Combined Precision** | 0.9200 |

### Per-Severity Metrics

| Severity | Precision | Recall | False Positive Rate (FPR) | False Negative Rate (FNR) |
|----------|-----------|--------|---------------------------|---------------------------|
| **CRITICAL** | 0.6667 | 0.9091 | 0.2941 | 0.0909 |
| **HIGH** | 0.9000 | 0.7500 | 0.0625 | 0.2500 |
| **MEDIUM** | 0.6667 | 0.6667 | 0.0400 | 0.3333 |
| **LOW** | 0.0000 | 0.0000 | 0.0000 | 1.0000 |
| **NONE** | 0.0000 | 0.0000 | 0.0000 | 0.0000 |

---

## Model: v2

| Metric | Value |
|---|---|
| **Accuracy** | 0.7143 |
| **Macro Precision** | 0.7535 |
| **Macro Recall** | 0.6023 |
| **Macro F1 Score** | 0.6257 |
| **HIGH/CRITICAL Combined Recall** | **0.9565** *(Deployment Threshold: >0.90)* ✅ |
| **HIGH/CRITICAL Combined Precision** | 0.8800 |

### Per-Severity Metrics

| Severity | Precision | Recall | False Positive Rate (FPR) | False Negative Rate (FNR) |
|----------|-----------|--------|---------------------------|---------------------------|
| **CRITICAL** | 0.6250 | 0.9091 | 0.3529 | 0.0909 |
| **HIGH** | 0.8889 | 0.6667 | 0.0625 | 0.3333 |
| **MEDIUM** | 1.0000 | 0.3333 | 0.0000 | 0.6667 |
| **LOW** | 0.5000 | 0.5000 | 0.0385 | 0.5000 |
| **NONE** | 0.0000 | 0.0000 | 0.0000 | 0.0000 |

---

## Analysis Notes

- **v1 is the currently active model** (locked in `ML_Cypher/models/active_model.json`).
- v1 achieves perfect HIGH/CRITICAL recall (1.0000), meaning zero missed critical threats — this is the primary security metric.
- v2 improves Macro Precision and F1 but has lower HIGH Recall (0.6667 vs 0.7500). The safety gate still passes, but v1 is preferred for lower false negatives on high-severity findings.
- LOW and NONE class recall is poor in v1 (0.0000) — this is acceptable per design, as the model's objective is to maximize recall for dangerous vulnerabilities. Low-risk misclassifications are corrected by triage staff.
- Both models use threshold tuning: CRITICAL threshold ≥ 0.25, HIGH threshold ≥ 0.30 (aggressive lowering to maximize recall on severe vulns).
