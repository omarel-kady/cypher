# AI Pipelines — End-to-End Report Analysis Flow

## Document Metadata
- **Type:** Technical Pipeline Reference
- **Tags:** `ai`, `pipeline`, `nlp`, `nim`, `celery`, `automation`
- **Related Links:** [AI_ML.md](AI_ML.md), [AI_REVIEW_STATES.md](../08_flows_and_states/AI_REVIEW_STATES.md)
- **Last Updated:** 2026-05-23

---

## 1. Pipeline Overview

```mermaid
graph TD
    A[Report Submitted] --> B[Celery Task Enqueued]
    B --> C[Stage 1: NLP Text Analysis]
    C --> D[Stage 2: Duplicate Detection]
    D --> E{Duplicate Score >= 0.80?}
    E -->|Yes| F[Flag as DUPLICATE Candidate]
    E -->|No| G[Stage 3: Severity Prediction]
    G --> H[Stage 4: CVSS Estimation via NIM]
    H --> I[Stage 5: Consensus Scoring]
    I --> J[Stage 6: Queue Assignment]
    J --> K[TRIAGE_READY — Human Review]
    F --> K
```

---

## 2. Pipeline Stages Detail

### Stage 1: NLP Text Analysis
- **Model:** Local SentenceTransformer (`all-MiniLM-L6-v2`)
- **Input:** Report title + description + PoC text
- **Output:** 384-dim embedding vector + keyword extraction
- **Device:** CPU only (no GPU required)
- **Timeout:** 10 seconds max

### Stage 2: Duplicate Detection
- **Method:** TF-IDF vectorization + Cosine Similarity
- **Corpus:** All `ACCEPTED` and `IN_TRIAGE` reports within the same program
- **Threshold:** `>= 0.80` flags as duplicate candidate
- **Output:** Top-3 similar reports with similarity scores

### Stage 3: Severity Prediction
- **Model:** Local MLP classifier (3 hidden layers: 256→128→64)
- **Input:** NLP embedding vector
- **Output:** Severity category (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `INFORMATIONAL`)
- **Confidence:** Float between 0.0–1.0

### Stage 4: CVSS Estimation (NVIDIA NIM)
- **Model:** `deepseek-r1` via NVIDIA NIM API
- **Input:** Structured prompt with report text + vulnerability category
- **Output:** CVSS v3.1 base score (0.0–10.0) + reasoning chain
- **Rate Limit:** `NIM_RATE_LIMIT_PER_HOUR` (default: 20 requests/hour)
- **Fallback:** If NIM unavailable → skip, use local MLP score only

### Stage 5: Consensus Scoring
- **Logic:** Weighted average of local MLP prediction and NIM CVSS estimation
- **Weights:** NIM = 0.6, Local NLP = 0.4 (configurable via Redis)
- **Override:** If scores differ by > 2 severity levels → flag for manual review

### Stage 6: Queue Assignment
- **Input:** Final consensus severity + program priority
- **Output:** Triage queue position + auto-assignment to available staff
- **Logic:** See [QUEUE_SYNC.md](../05_realtime_and_events/QUEUE_SYNC.md)

---

## 3. Pipeline Configuration (Redis Toggles)

| Redis Key | Type | Default | Description |
|---|---|---|---|
| `nim:enabled` | Boolean | `true` | Enable/disable NIM API calls globally |
| `nim:rate_limit` | Integer | `20` | Max NIM calls per hour |
| `ai:duplicate_threshold` | Float | `0.80` | Cosine similarity threshold |
| `ai:consensus_nim_weight` | Float | `0.60` | NIM weight in consensus scoring |
| `ai:auto_duplicate_close` | Boolean | `false` | Auto-close reports >= 0.95 similarity |

---

## 4. Error Handling & Retry

| Failure | Retry Strategy | Fallback |
|---|---|---|
| NLP model load failure | 3 retries, 5s backoff | Escalate to MANUAL_REVIEW |
| NIM API timeout (30s) | 2 retries, exponential backoff | Use NLP score only |
| NIM rate limit hit | No retry — queue for next hour | Use NLP score only |
| Redis unavailable | 3 retries, 2s backoff | Use hardcoded defaults |
| Celery worker crash | Auto-restart via supervisor | Task re-queued |

---

## 5. Pipeline Execution Time (Typical)

| Stage | Duration |
|---|---|
| NLP Analysis | 2–5 seconds |
| Duplicate Check | 1–3 seconds |
| NIM API Call | 5–15 seconds |
| Consensus + Queue | < 1 second |
| **Total** | **8–24 seconds** |
