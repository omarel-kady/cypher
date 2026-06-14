# AI Pipelines — End-to-End Report Analysis Flow

## Document Metadata
- **Type:** Technical Pipeline Reference
- **Tags:** `ai`, `pipeline`, `nlp`, `nim`, `celery`, `automation`, `rule-engine`, `consensus`
- **Related Links:** [AI_ML.md](AI_ML.md), [AI_REVIEW_STATES.md](../08_flows_and_states/AI_REVIEW_STATES.md), [ML_UPGRADE_SUMMARY.md](ML_UPGRADE_SUMMARY.md)
- **Last Updated:** 2026-06-14

---

## 1. Pipeline Overview

```mermaid
graph TD
    A[Report Submitted] --> B[Celery Task Enqueued]
    B --> C[Stage 1: TF-IDF Duplicate Detection]
    C --> D{Duplicate Score >= 0.80?}
    D --> |Yes| E[Flag as DUPLICATE Candidate]
    D --> |No| F[Stage 2: Layer 1 — Security Rules Engine]
    E --> F
    F --> G[Stage 3: Layer 2 — Calibrated SGDClassifier]
    G --> H[Stage 4: Layer 3 — NVIDIA NIM Analysis]
    H --> I[Stage 5: Consensus Resolution]
    I --> J[Stage 6: Write Triage Record]
    J --> K[TRIAGE_READY — Human Review]
```

---

## 2. Pipeline Stages Detail

### Stage 1: TF-IDF Duplicate Detection
- **Method:** TF-IDF vectorization + Cosine Similarity
- **Input:** Concatenation of 10 bug text fields
- **Corpus:** All `CONFIRMED` bugs within the same program
- **Threshold:** `>= 0.80` flags as duplicate candidate
- **Output:** Top similar bug IDs + max similarity score
- **Note:** Duplicate flagging does NOT block the rest of the AI pipeline — all engines still run

### Stage 2: Layer 1 — Security Rules Engine
- **Source:** `SECURITY_RULES` dict in `ai_service.py` + `feature_extraction.py` conversational feature analysis
- **Input:** `bug_type` + `bug_description` text
- **Output:** `{triggered: bool, severity: str, cvss: float, rule: str}`
- **Action:** Sets a **minimum severity floor** — the rule result is only enforced if it produces a strictly higher severity than the ML prediction

Key rule patterns:
| Pattern | Floor Severity | CVSS |
|---------|---------------|------|
| `rce`, `remote code execution`, `command injection` | CRITICAL | 9.5 |
| `sql injection`, `authentication bypass`, `account takeover` | CRITICAL | 9.0 |
| `jwt forgery`, `arbitrary file upload`, `admin takeover` | CRITICAL | 9.0 |
| `ssrf`, `path traversal`, `lfi`, `xxe` | HIGH | 7.5 |
| `idor`, `bola`, `privilege escalation` | HIGH | 7.0–8.0 |
| Conversational: `"admin panel accessible without login"` | CRITICAL | 9.5 |
| Conversational: `"reset token predictable"` | CRITICAL | 9.0 |

### Stage 3: Layer 2 — Calibrated SGDClassifier (Local ML)
- **Model:** `SGDClassifier` wrapped in `CalibratedClassifierCV`
- **Loaded From:** `ML_Cypher/models/{active_version}/sentence_transformer_clf.joblib` (version controlled by `active_model.json`)
- **Input:** Combined text of `bug_type + cwe_type + description` encoded to 384-dim vector
- **Output:** `prediction`, `confidence`, `reasoning`, `probabilities`
- **Threshold Tuning:** CRITICAL ≥ 0.25, HIGH ≥ 0.30 (aggressively low to maximize recall on dangerous vulns)
- **Device:** CPU only
- **Timeout:** 10 seconds max

### Stage 4: Layer 3 — NVIDIA NIM Analysis
- **Model:** `meta/llama-3.3-70b-instruct` via NVIDIA NIM API
- **Input:** Structured prompt with sanitized bug text + vulnerability category
- **Output:** CVSS v3.1 base score (0.0–10.0), severity tier, reasoning chain
- **Rate Limit:** `NIM_RATE_LIMIT_PER_HOUR` (default: 20 requests/hour)
- **Fallback:** If NIM unavailable → skip, preserve existing NIM data in DB (idempotent)
- **Kill-Switch:** Redis key `platform:nim_enabled` — Super Admin can toggle off instantly

### Stage 5: Consensus Resolution
- **Logic:**
  1. Start with ML prediction as base
  2. If NIM available, use NIM's numeric CVSS as the CVSS value
  3. Apply Rule Engine as minimum floor: if rule severity > base severity → enforce rule
  4. Record `consensus_source`: `RULE`, `ML`, `NIM`, or `DEFAULT`
- **Idempotent Re-analysis:** Running only `engine="ml"` preserves existing NIM data; running `engine="nim"` preserves existing ML data

### Stage 6: Write Triage Record
- **Creates or updates** the `Triage` row for each bug
- **Stores** all engine outputs independently in separate columns (`ml_severity`, `nim_severity`, etc.)
- **Updates** `bug.status` to `IN_TRIAGE`
- **Links** `Similar_Bug` records for duplicate candidates

---

## 3. Pipeline Configuration (Redis Toggles)

| Redis Key | Type | Default | Description |
|---|---|---|---|
| `platform:nim_enabled` | String `"1"/"0"` | `"1"` | Enable/disable NIM API calls globally (Super Admin) |
| `nim:enabled` | Boolean | `true` | Legacy NIM toggle |
| `nim:rate_limit` | Integer | `20` | Max NIM calls per hour |
| `ai:duplicate_threshold` | Float | `0.80` | Cosine similarity threshold for duplicate flagging |
| `ai:auto_duplicate_close` | Boolean | `false` | Auto-close reports >= 0.95 similarity |

---

## 4. Error Handling & Retry

| Failure | Retry Strategy | Fallback |
|---|---|---|
| NLP model load failure | 3 retries, 5s backoff | Escalate to MANUAL_REVIEW |
| NIM API timeout (30s) | 2 retries, exponential backoff | Use ML score only |
| NIM rate limit hit | No retry — queue for next hour | Use ML score only |
| Redis unavailable | 3 retries, 2s backoff | Use hardcoded defaults |
| Celery worker crash | Auto-restart via supervisor | Task re-queued |

---

## 5. Selective Engine Re-triggering

Triage staff can re-run specific engines via the triage API with `engine` parameter:

| Value | Runs | Preserves |
|---|---|---|
| `engine=None` (default) | All engines | — |
| `engine="duplicates"` | TF-IDF only | ML + NIM results |
| `engine="ml"` | SGDClassifier only | NIM results |
| `engine="nim"` | NIM only | ML results |

---

## 6. Pipeline Execution Time (Typical)

| Stage | Duration |
|---|---|
| TF-IDF Duplicate Check | 1–3 seconds |
| Rules Engine | < 0.1 seconds |
| ML Classifier (cached) | < 1 millisecond |
| ML Classifier (cold start) | ~3 seconds |
| NIM API Call | 5–15 seconds |
| Consensus + DB Write | < 1 second |
| **Total (NIM available)** | **6–20 seconds** |
| **Total (NIM unavailable)** | **1–5 seconds** |
