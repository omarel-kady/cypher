# Severity Prediction — Calibrated SGDClassifier

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `severity`, `sgd-classifier`, `calibrated-classifier`, `prediction`, `cpu`, `scikit-learn`, `stable-ml-baseline`
- **Related Links:** [NLP_ENGINE.md](NLP_ENGINE.md), [CVSS_ENGINE.md](CVSS_ENGINE.md), [ML_UPGRADE_SUMMARY.md](ML_UPGRADE_SUMMARY.md), [METRICS_REPORT.md](METRICS_REPORT.md)
- **Last Updated:** 2026-06-14

---

## 1. Model Architecture

```mermaid
graph LR
    Input[Combined Text Input] --> Embedder[SentenceTransformer all-MiniLM-L6-v2]
    Embedder --> Embedding[384-dim Embedding Vector]
    Embedding --> SGD[SGDClassifier]
    SGD --> Calibrated[CalibratedClassifierCV]
    Calibrated --> Proba[Class Probabilities]
    Proba --> Threshold[Threshold Tuning Layer]
    Threshold --> Label[CRITICAL / HIGH / MEDIUM / LOW / NONE]
```

---

## 2. Model Specification

| Property | Value |
|---|---|
| **Classifier Type** | `SGDClassifier` wrapped in `CalibratedClassifierCV` |
| **Framework** | scikit-learn |
| **Text Encoder** | SentenceTransformer (`all-MiniLM-L6-v2`, device=CPU) |
| **Input Dimension** | 384 (from `all-MiniLM-L6-v2` embedding) |
| **Output Classes** | 5 (CRITICAL, HIGH, MEDIUM, LOW, NONE) |
| **Device** | CPU for inference (avoids VRAM conflicts with Celery workers) |
| **Model Directory** | `ML_Cypher/models/{active_version}/sentence_transformer_clf.joblib` |
| **Active Version Lock** | `ML_Cypher/models/active_model.json` |

---

## 3. Versioned Model Registry

The active model version is controlled by `active_model.json`:

```json
{
  "active_model": "v1"
}
```

On every prediction call, `_get_active_version()` reads this file. If the version differs from the currently cached model, the cache is invalidated and the new version is loaded. This allows hot-swapping models without restarting the Celery worker.

---

## 4. Training Data

| Property | Value |
|---|---|
| **Source** | `pending_training.csv` — consolidated bug reports + mapped NVD CVEs (151,624 rows) |
| **Labels** | Confirmed bug severities (CRITICAL/HIGH/MEDIUM/LOW/NONE) |
| **Split** | Stratified 80% train / 20% test (prevents class imbalance in test set) |
| **Class Balancing** | `SMOTE` from `imbalanced-learn` — applied **strictly to the training split only** |
| **Training Environment** | Google Colab (GPU-accelerated embedding generation) |

> **Critical:** SMOTE is applied **after** the train-test split. Applying it before would cause data leakage, inflating test metrics by allowing synthetic training samples to influence the test set distribution.

---

## 5. Inference Pipeline

```python
import joblib, json, os
from sentence_transformers import SentenceTransformer

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")

def _get_active_version() -> str:
    json_path = os.path.join(MODELS_DIR, "active_model.json")
    if os.path.exists(json_path):
        with open(json_path) as f:
            return json.load(f).get("active_model", "v1")
    return "v1"

# Load versioned model
active_version = _get_active_version()
model_path = os.path.join(MODELS_DIR, active_version, "sentence_transformer_clf.joblib")
payload = joblib.load(model_path)

clf    = payload["model"]          # CalibratedClassifierCV
le     = payload["label_encoder"]  # LabelEncoder
embedder = SentenceTransformer("all-MiniLM-L6-v2", device="cpu")

# Predict
combined = f"{bug_type} {cwe_type} {description}".strip()
embedding = embedder.encode([combined], show_progress_bar=False)
probas = clf.predict_proba(embedding)[0]

# Map to class labels
class_labels = le.classes_ if le else clf.classes_
proba_dict = {str(class_labels[i]): float(probas[i]) for i in range(len(class_labels))}
```

---

## 6. Threshold Tuning (Security Priority)

Standard argmax (picking the highest probability class) is **not used** for CRITICAL and HIGH. Instead, aggressively lowered probability thresholds are applied to minimize false negatives on dangerous vulnerabilities:

| Threshold Applied | Trigger Condition | Rationale |
|---|---|---|
| CRITICAL ≥ **0.25** | If P(CRITICAL) ≥ 0.25 → predict CRITICAL | A missed critical is catastrophic; false positives are cheap (staff corrects them) |
| HIGH ≥ **0.30** | If P(HIGH) ≥ 0.30 and not CRITICAL → predict HIGH | Same reasoning — under-detection costs more than over-detection |
| Standard argmax | Neither threshold met | Pick the class with the highest probability |

---

## 7. Output Format

```json
{
  "prediction": "CRITICAL",
  "confidence": 0.72,
  "reasoning": "CRITICAL threshold met (>=0.25). Prob: 0.72",
  "probabilities": {
    "CRITICAL": 0.72,
    "HIGH": 0.18,
    "MEDIUM": 0.07,
    "LOW": 0.02,
    "NONE": 0.01
  }
}
```

---

## 8. Deployment Safety Gate

Before any model version is promoted to `active_model.json`, it must pass `test_model.py`:

| Check | Threshold | Fail Action |
|---|---|---|
| HIGH/CRITICAL Combined Recall | **> 0.90** | Block deployment |
| HIGH/CRITICAL Combined Precision | Reported (no hard gate) | Log warning |
| Adversarial test cases | All must pass | Block deployment |

**Current production model:** v1 — HIGH/CRITICAL Recall = **1.0000** (see [METRICS_REPORT.md](METRICS_REPORT.md))

---

## 9. Confidence-Based Triage Actions

| Confidence | Triage UI Indicator | Staff Action |
|---|---|---|
| ≥ 0.90 | 🟢 "AI Confident" | Review and accept/override |
| 0.70–0.89 | 🟡 "Review Recommended" | Staff must confirm severity |
| < 0.70 | 🔴 "Manual Required" | Staff must set severity manually |

---

## 10. Model Strengths & Limitations

* **Calibrated Probabilities:** `CalibratedClassifierCV` ensures probabilities are realistic — a 0.80 confidence actually means ~80% likely correct, unlike raw softmax from MLPs.
* **Security-Optimized Thresholds:** Tuned to maximize HIGH/CRITICAL Recall. False positives (over-flagging MEDIUM as HIGH) are correctable by staff; false negatives (missing CRITICAL) are unacceptable.
* **Speed:** Global memory caching achieves sub-millisecond predictions after first load.
* **Context Limit:** SentenceTransformer has a 512-token limit. Text exceeding this is truncated during vector generation — very long PoC descriptions may lose tail information.
* **LOW/NONE Weakness:** Both v1 and v2 models have near-zero recall for LOW and NONE classes. This is a deliberate trade-off for better HIGH/CRITICAL Recall. Staff are expected to adjust these manually.
