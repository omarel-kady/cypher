# NLP Engine — Local Text Analysis Models

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `nlp`, `sentence-transformer`, `sgd-classifier`, `calibrated-classifier`, `embedding`, `cpu`
- **Related Links:** [AI_PIPELINES.md](AI_PIPELINES.md), [SEVERITY_PREDICTION.md](SEVERITY_PREDICTION.md), [AI_ML.md](AI_ML.md)
- **Last Updated:** 2026-06-14

---

## 1. Architecture

```mermaid
graph LR
    Input[Report Text] --> Tokenizer[SentenceTransformer Tokenizer]
    Tokenizer --> Encoder[all-MiniLM-L6-v2 Encoder]
    Encoder --> Embedding[384-dim Embedding Vector]
    Embedding --> SGD[Calibrated SGDClassifier]
    Embedding --> TFIDF[TF-IDF Duplicate Checker]
    SGD --> Severity[Predicted Severity Label]
    TFIDF --> Score[Cosine Similarity Score]
```

---

## 2. SentenceTransformer Model

| Property | Value |
|---|---|
| **Model Name** | `all-MiniLM-L6-v2` |
| **Source** | HuggingFace `sentence-transformers` |
| **Embedding Dim** | 384 |
| **Max Sequence Length** | 512 tokens |
| **Device** | CPU only (`torch.device("cpu")`) |
| **Cache Location** | `ML_Cypher/models/{active_version}/sentence_transformer_clf.joblib` |
| **Active Version Lock** | `ML_Cypher/models/active_model.json` |
| **Load Time** | ~3 seconds (first load, sub-millisecond on cache hit) |

### Text Preprocessing
1. Concatenate: `title + " " + description + " " + poc_text`
2. Strip HTML tags and markdown formatting
3. Truncate to 256 tokens (model max)
4. Encode to 384-dim float32 vector

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer('all-MiniLM-L6-v2', device='cpu')
embedding = model.encode(preprocessed_text, normalize_embeddings=True)
```

---

## 3. Keyword Extraction

In addition to embeddings, the NLP engine extracts security-relevant keywords:

| Category | Keywords |
|---|---|
| **Injection** | `sql injection`, `sqli`, `xss`, `csrf`, `command injection`, `ldap injection` |
| **Auth** | `broken authentication`, `session fixation`, `privilege escalation`, `idor` |
| **Crypto** | `weak cipher`, `cleartext`, `insecure tls`, `certificate pinning` |
| **Config** | `misconfiguration`, `default credentials`, `exposed admin`, `debug mode` |
| **Data** | `data leak`, `pii exposure`, `sensitive data`, `information disclosure` |

Keywords are matched using regex patterns and influence the severity prediction as feature inputs to the Calibrated SGDClassifier.

---

## 4. Model Caching Strategy

- Models are loaded **once** at Celery worker startup and cached in memory.
- If model files are missing, they are auto-downloaded from HuggingFace on first use.
- Model cache is persisted to disk at `ml_models/` to survive worker restarts.
- Memory footprint: ~90 MB per loaded model instance.

---

## 5. Performance Metrics

| Metric | Value |
|---|---|
| Encoding time (single report) | 50–200 ms |
| Batch encoding (10 reports) | 300–800 ms |
| Memory usage | ~90 MB |
| CPU cores utilized | 1–2 (no multi-threading lock) |
