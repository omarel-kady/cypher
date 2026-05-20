# Severity Prediction — Local MLP Classifier

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `severity`, `mlp`, `classifier`, `prediction`, `cpu`
- **Related Links:** [NLP_ENGINE.md](NLP_ENGINE.md), [CVSS_ENGINE.md](CVSS_ENGINE.md)
- **Last Updated:** 2026-05-20

---

## 1. Model Architecture

```mermaid
graph LR
    Input[384-dim Embedding] --> H1[Hidden Layer 1: 256 neurons, ReLU]
    H1 --> D1[Dropout 0.3]
    D1 --> H2[Hidden Layer 2: 128 neurons, ReLU]
    H2 --> D2[Dropout 0.3]
    D2 --> H3[Hidden Layer 3: 64 neurons, ReLU]
    H3 --> Out[Output Layer: 5 neurons, Softmax]
    Out --> Label[CRITICAL / HIGH / MEDIUM / LOW / INFO]
```

---

## 2. Model Specification

| Property | Value |
|---|---|
| **Type** | Multi-Layer Perceptron (MLP) |
| **Framework** | PyTorch |
| **Input Dimension** | 384 (from SentenceTransformer embedding) |
| **Hidden Layers** | 3 (256 → 128 → 64) |
| **Activation** | ReLU (hidden), Softmax (output) |
| **Dropout** | 0.3 between hidden layers |
| **Output Classes** | 5 (CRITICAL, HIGH, MEDIUM, LOW, INFORMATIONAL) |
| **Device** | CPU only |
| **Model File** | `ml_models/severity_classifier.pt` |
| **File Size** | ~2 MB |

---

## 3. Training Data

| Property | Value |
|---|---|
| **Source** | Historical accepted vulnerability reports |
| **Labels** | Manual severity assigned by triage staff |
| **Split** | 80% train / 10% validation / 10% test |
| **Minimum Samples** | 500 labeled reports recommended |
| **Retraining Frequency** | Monthly or after 100 new labeled reports |

---

## 4. Inference Pipeline

```python
import torch
from models.severity_mlp import SeverityMLP

model = SeverityMLP(input_dim=384, hidden_dims=[256, 128, 64], num_classes=5)
model.load_state_dict(torch.load('ml_models/severity_classifier.pt', map_location='cpu'))
model.eval()

with torch.no_grad():
    embedding_tensor = torch.FloatTensor(embedding).unsqueeze(0)
    logits = model(embedding_tensor)
    probabilities = torch.softmax(logits, dim=1)
    confidence, predicted_class = torch.max(probabilities, dim=1)
```

---

## 5. Output Format

```json
{
  "predicted_severity": "HIGH",
  "confidence": 0.847,
  "probabilities": {
    "CRITICAL": 0.05,
    "HIGH": 0.847,
    "MEDIUM": 0.08,
    "LOW": 0.02,
    "INFORMATIONAL": 0.003
  }
}
```

---

## 6. Confidence-Based Actions

| Confidence | Action |
|---|---|
| >= 0.90 | High confidence — auto-suggest to triage staff |
| 0.70–0.89 | Medium confidence — suggest with "Review Recommended" flag |
| < 0.70 | Low confidence — severity marked as "Unclassified" for manual entry |

---

## 7. Model Limitations

- Trained on historical data — new vulnerability types may be misclassified until retrained.
- Bias towards most common severity in training set (usually MEDIUM).
- Does not consider exploit complexity or environmental factors — those come from NIM CVSS analysis.
