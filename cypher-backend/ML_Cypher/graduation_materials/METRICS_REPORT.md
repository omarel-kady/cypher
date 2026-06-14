# Cypher ML Engine Graduation Metrics Report

This report contains the final evaluation metrics for the ML models, calculated against the official `evaluation_dataset.json` and `adversarial_test_cases.json`.

## Model: v1
- **Accuracy:** 0.7500
- **Macro Precision:** 0.5583
- **Macro Recall:** 0.5814
- **Macro F1 Score:** 0.5635
- **HIGH/CRITICAL Combined Recall:** 1.0000  *(Deployment Threshold: >0.90)*
- **HIGH/CRITICAL Combined Precision:** 0.9200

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
- **Accuracy:** 0.7143
- **Macro Precision:** 0.7535
- **Macro Recall:** 0.6023
- **Macro F1 Score:** 0.6257
- **HIGH/CRITICAL Combined Recall:** 0.9565  *(Deployment Threshold: >0.90)*
- **HIGH/CRITICAL Combined Precision:** 0.8800

### Per-Severity Metrics
| Severity | Precision | Recall | False Positive Rate (FPR) | False Negative Rate (FNR) |
|----------|-----------|--------|---------------------------|---------------------------|
| **CRITICAL** | 0.6250 | 0.9091 | 0.3529 | 0.0909 |
| **HIGH** | 0.8889 | 0.6667 | 0.0625 | 0.3333 |
| **MEDIUM** | 1.0000 | 0.3333 | 0.0000 | 0.6667 |
| **LOW** | 0.5000 | 0.5000 | 0.0385 | 0.5000 |
| **NONE** | 0.0000 | 0.0000 | 0.0000 | 0.0000 |

---

