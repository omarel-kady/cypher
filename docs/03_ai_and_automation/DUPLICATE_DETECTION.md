# Duplicate Detection — TF-IDF Cosine Similarity Engine

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `duplicate`, `tfidf`, `cosine-similarity`, `detection`
- **Related Links:** [AI_PIPELINES.md](AI_PIPELINES.md), [REPORT_STATES.md](../08_flows_and_states/REPORT_STATES.md)
- **Last Updated:** 2026-05-20

---

## 1. Detection Flow

```mermaid
graph TD
    New[New Report Submitted] --> Vectorize[TF-IDF Vectorize New Report]
    Corpus[(Existing Report Corpus)] --> Matrix[TF-IDF Corpus Matrix]
    Vectorize --> Compare[Cosine Similarity Against Corpus]
    Compare --> Score{Max Score >= 0.80?}
    Score -->|Yes| Flag[Flag as DUPLICATE Candidate]
    Score -->|No| Pass[Continue to Severity Prediction]
    Flag --> Top3[Return Top-3 Similar Reports]
```

---

## 2. TF-IDF Configuration

| Parameter | Value |
|---|---|
| **Vectorizer** | `sklearn.feature_extraction.text.TfidfVectorizer` |
| **Max Features** | 5,000 |
| **N-gram Range** | (1, 2) — unigrams and bigrams |
| **Stop Words** | English defaults + custom security terms |
| **Min Document Frequency** | 2 |
| **Sublinear TF** | `True` (logarithmic term frequency scaling) |

---

## 3. Corpus Scope

The comparison corpus is scoped to prevent false positives:

| Filter | Rule |
|---|---|
| **Same Program** | Only compare within the same program's reports |
| **Status Filter** | Include `ACCEPTED`, `IN_TRIAGE`, `PAID` reports only |
| **Time Window** | Reports from last 12 months |
| **Minimum Reports** | Corpus must have >= 5 reports for comparison to activate |

---

## 4. Similarity Scoring

```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

vectorizer = TfidfVectorizer(max_features=5000, ngram_range=(1, 2), sublinear_tf=True)

# Fit on corpus + new report
corpus_texts = [r.title + " " + r.description for r in corpus_reports]
corpus_texts.append(new_report_text)

tfidf_matrix = vectorizer.fit_transform(corpus_texts)

# Compare last vector (new report) against all others
similarities = cosine_similarity(tfidf_matrix[-1:], tfidf_matrix[:-1]).flatten()
```

---

## 5. Threshold Rules

| Similarity Score | Action |
|---|---|
| `>= 0.95` | Auto-close as DUPLICATE (if `ai:auto_duplicate_close` Redis toggle = true) |
| `0.80 – 0.94` | Flag as DUPLICATE candidate — staff must confirm or override |
| `0.60 – 0.79` | Show "Similar Reports" panel — informational only |
| `< 0.60` | No duplicate indication |

---

## 6. Output Payload

```json
{
  "is_duplicate_candidate": true,
  "max_similarity": 0.87,
  "similar_reports": [
    {
      "report_id": "uuid-1",
      "title": "SQL Injection in /api/users",
      "similarity": 0.87,
      "status": "ACCEPTED"
    },
    {
      "report_id": "uuid-2",
      "title": "SQLi via user search endpoint",
      "similarity": 0.82,
      "status": "PAID"
    }
  ]
}
```

---

## 7. Known Limitations

- TF-IDF is a bag-of-words approach — it does not understand semantic meaning.
- Reports with different vocabulary describing the same vulnerability may score low.
- Mitigated by combining with SentenceTransformer embeddings for semantic similarity as a secondary check.
