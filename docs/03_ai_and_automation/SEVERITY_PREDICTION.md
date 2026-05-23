# Severity Prediction — Local MLP Classifier

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `severity`, `mlp`, `classifier`, `prediction`, `cpu`, `scikit-learn`
- **Related Links:** [NLP_ENGINE.md](NLP_ENGINE.md), [CVSS_ENGINE.md](CVSS_ENGINE.md)
- **Last Updated:** 2026-05-23

---

## 1. Model Architecture

```mermaid
graph LR
    Input[384-dim Embedding] --> H1[Hidden Layer 1: 512 neurons, ReLU]
    H1 --> H2[Hidden Layer 2: 256 neurons, ReLU]
    H2 --> Out[Output Layer: 4 neurons, Softmax]
    Out --> Label[CRITICAL / HIGH / MEDIUM / LOW]
```

---

## 2. Model Specification

| Property | Value |
|---|---|
| **Type** | Multi-Layer Perceptron (MLP) |
| **Framework** | scikit-learn |
| **Input Dimension** | 384 (from SentenceTransformer `all-MiniLM-L6-v2` embedding) |
| **Hidden Layers** | 2 (512 → 256) |
| **Activation** | ReLU (hidden), Softmax (output, resolved via `predict_proba`) |
| **Output Classes** | 4 (CRITICAL, HIGH, MEDIUM, LOW) |
| **Device** | CPU for inference, GPU/CPU for training |
| **Model File** | `ML_Cypher/models/sentence_transformer_clf.joblib` |
| **File Size** | ~3.9 MB |

---

## 3. Training Data

| Property | Value |
|---|---|
| **Source** | Consolidated `pending_training.csv` dataset (151,624 reports, including original bugs + mapped NVD CVEs) |
| **Labels** | Confirmed bug severities |
| **Split** | 80% train / 20% test |
| **Class Balancing** | `RandomOverSampler` from `imbalanced-learn` (fixes low/critical under-representation) |
| **Training Environment** | Google Colab (GPU-accelerated) |

---

## 4. Inference Pipeline

The inference pipeline runs locally on CPU using global memory caching to achieve sub-millisecond predictions.

```python
import joblib
from sentence_transformers import SentenceTransformer

# Load serialized model payload
payload = joblib.load('ML_Cypher/models/sentence_transformer_clf.joblib')
clf = payload['model']
le = payload['label_encoder']

# Generate dense embedding
embedder = SentenceTransformer("all-MiniLM-L6-v2", device="cpu")
embedding = embedder.encode([combined_text], show_progress_bar=False)

# Predict numeric class index and decode it
pred_idx = clf.predict(embedding)[0]
severity_label = le.inverse_transform([pred_idx])[0]

# Calculate confidence score
probs = clf.predict_proba(embedding)[0]
confidence = float(probs[pred_idx])
```

---

## 5. Output Format

```json
{
  "predicted_severity": "CRITICAL",
  "confidence": 0.9998,
  "probabilities": {
    "CRITICAL": 0.9998,
    "HIGH": 0.0001,
    "MEDIUM": 0.0001,
    "LOW": 0.0000
  }
}
```

---

## 6. Confidence-Based Actions

| Confidence | Action |
|---|---|
| >= 0.90 | High confidence — auto-suggest to triage staff |
| 0.70–0.89 | Medium confidence — suggest with "Review Recommended" flag |
| < 0.70 | Low confidence — suggested with low-certainty caution flag |

---

## 7. Model Strengths & Limitations

* **Balanced Recall**: Thanks to `RandomOverSampler` class balancing, the model has balanced recall (~90%) across all 4 classes (LOW, MEDIUM, HIGH, CRITICAL).
* **Speed**: Uses global caching in [advanced_severity_classifier.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/ML_Cypher/advanced_severity_classifier.py) to avoid reloading PyTorch/SentenceTransformers on every API call.
* **Context length**: The SentenceTransformer has a 512-token limit. Text exceeding this limit is truncated during vector generation.
