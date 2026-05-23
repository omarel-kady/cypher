# Duplicate Detection — TF-IDF Cosine Similarity Engine

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `duplicate`, `tfidf`, `cosine-similarity`, `detection`
- **Related Links:** [AI_PIPELINES.md](AI_PIPELINES.md), [REPORT_STATES.md](../08_flows_and_states/REPORT_STATES.md)
- **Last Updated:** 2026-05-23

---

## 1. Detection Flow

```mermaid
graph TD
    New[New Report Submitted] --> Vectorize[TF-IDF Vectorize New Report]
    Corpus[(Existing Report Corpus)] --> Matrix[TF-IDF Corpus Matrix]
    Vectorize --> Compare[Cosine Similarity Against Corpus]
    Compare --> Score{Max Score >= 0.80?}
    Score -->|Yes| Flag[Flag as DUPLICATE Candidate]
    Score -->|No| Pass[Continue to Triage Process]
    Flag --> Relate[Write Similar_Bug link to Database]
```

---

## 2. TF-IDF Configuration

| Parameter | Value |
|---|---|
| **Vectorizer** | `sklearn.feature_extraction.text.TfidfVectorizer` |
| **Max Features** | 1,000 |
| **Stop Words** | `"english"` |
| **Input Fields** | `bug_title`, `bug_type`, `bug_summary`, `bug_description`, `asset_domain`, `vulnerable_parameter`, `reproduction_steps`, `poc_details`, `impact`, `recommendation` |

---

## 3. Corpus Scope

The comparison corpus is scoped strictly to prevent false positives:

| Filter | Rule |
|---|---|
| **Same Program** | Only compare within the same program's reports (`Vulnerability_Report.program_id == report.program_id`) |
| **Status Filter** | Include `BugStatus.CONFIRMED` reports only |
| **Time Trigger** | Automatically scheduled via Celery background tasks on new non-draft submissions or updates |

---

## 4. Similarity Scoring

The calculation uses `scikit-learn` to compute the cosine similarity of the sparse vectors:

```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Initialize vectorizer
vectorizer = TfidfVectorizer(stop_words="english", max_features=1000)

# Build text list containing existing bugs + incoming new bug
all_texts = [_get_bug_text(b) for b in confirmed_bugs]
all_texts.append(new_bug_text)

# Run vectorization
tfidf_matrix = vectorizer.fit_transform(all_texts)

# Slice vectors
new_vec = tfidf_matrix[-1]
existing_vecs = tfidf_matrix[:-1]

# Calculate cosine similarities
similarities = cosine_similarity(new_vec, existing_vecs)[0]
```

---

## 5. Threshold Rules

| Similarity Score | Action |
|---|---|
| `>= 0.80` | Flag as DUPLICATE candidate — links are created in the `similar_bug` table, and triage reviews the match. |
| `< 0.80` | Passed — no duplicate candidate flagged. |

---

## 6. Output Database Schema

When a duplicate is detected, a link is saved in the `similar_bug` table:

```sql
CREATE TABLE similar_bug (
    id UUID PRIMARY KEY,
    triage_id UUID REFERENCES triage(triage_id) ON DELETE CASCADE,
    similar_bug_id UUID REFERENCES bug(bug_id) ON DELETE CASCADE,
    similarity_score FLOAT NOT NULL,
    created_at TIMESTAMP
);
```

---

## 7. Known Limitations

- **Syntactic Matcher**: TF-IDF relies on exact term overlap (keywords). It does not understand synonyms or semantic equivalents.
- **Style-sensitive**: Reports describing the same bug in completely different words may bypass this syntactic detector.
- **Mitigation**: Swapping to SentenceTransformers (`all-MiniLM-L6-v2`) dense vector embeddings is recommended to capture semantic equivalents (contextual similarity) as a secondary check.
