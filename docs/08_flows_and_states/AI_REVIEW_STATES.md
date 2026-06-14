# AI Review States — Automated Analysis Pipeline States

## Document Metadata
- **Type:** State Machine Reference
- **Tags:** `states`, `ai`, `nlp`, `triage`, `automation`, `sgd-classifier`
- **Related Links:** [AI_PIPELINES.md](../03_ai_and_automation/AI_PIPELINES.md), [REPORT_STATES.md](REPORT_STATES.md), [AI_ML.md](../03_ai_and_automation/AI_ML.md)
- **Last Updated:** 2026-06-14

---

## AI Review Pipeline State Diagram

```mermaid
stateDiagram-v2
    [*] --> QUEUED : Report submitted — Celery task enqueued

    QUEUED --> NLP_RUNNING : Celery worker picks up task

    NLP_RUNNING --> DUPLICATE_CHECK : Rules Engine + Calibrated SGDClassifier outputs severity scores
    NLP_RUNNING --> NLP_FAILED : Local model unavailable or error

    NLP_FAILED --> NLP_RUNNING : Retry (max 3 attempts, exponential backoff)
    NLP_FAILED --> MANUAL_REVIEW : All retries exhausted — fallback to human

    DUPLICATE_CHECK --> NIM_ANALYSIS : Similarity < 0.80 — not a duplicate
    DUPLICATE_CHECK --> DUPLICATE_FLAGGED : Similarity >= 0.80 — duplicate candidate

    DUPLICATE_FLAGGED --> NIM_ANALYSIS : Staff overrides duplicate flag
    DUPLICATE_FLAGGED --> RESOLVED_DUPLICATE : Staff confirms duplicate — report closed

    NIM_ANALYSIS --> CVSS_CONSENSUS : NIM returns severity estimation
    NIM_ANALYSIS --> NIM_FAILED : NIM API unavailable or rate-limited

    NIM_FAILED --> CVSS_CONSENSUS : Fallback — use NLP score only (no NIM)

    CVSS_CONSENSUS --> TRIAGE_READY : Consensus severity computed — staff can review
    MANUAL_REVIEW --> TRIAGE_READY : Admin escalates to triage

    TRIAGE_READY --> [*] : Handed off to human triage flow
    RESOLVED_DUPLICATE --> [*]
```

---

## State Definitions

| State | Description |
|---|---|
| `QUEUED` | Task sitting in Redis Celery queue, not yet picked up |
| `NLP_RUNNING` | Local SentenceTransformer + Calibrated SGDClassifier running on CPU (Layer 1 Rules + Layer 2 ML) |
| `NLP_FAILED` | Local model error — retrying |
| `DUPLICATE_CHECK` | TF-IDF cosine similarity running against accepted report corpus |
| `DUPLICATE_FLAGGED` | Similarity threshold breached — flagged for staff confirmation |
| `RESOLVED_DUPLICATE` | Confirmed duplicate — no further AI processing |
| `NIM_ANALYSIS` | NVIDIA NIM (deepseek-r1) queried for CVSS + severity reasoning |
| `NIM_FAILED` | NIM API rate-limited or key missing — fallback activated |
| `CVSS_CONSENSUS` | Final severity computed by combining NLP + NIM scores |
| `TRIAGE_READY` | AI pipeline complete — report placed in triage queue |
| `MANUAL_REVIEW` | All automated pipelines failed — escalated to admin |

---

## AI Score Confidence Thresholds

| Score Range | Decision |
|---|---|
| Confidence >= 0.90 | Auto-assign NIM severity — staff sees suggestion |
| 0.70 – 0.89 | Suggest severity — staff must confirm |
| < 0.70 | Flag low-confidence — staff must manually set severity |
| Duplicate >= 0.80 | Flag as DUPLICATE candidate — staff confirms |
| Duplicate >= 0.95 | Auto-close as DUPLICATE (if admin toggle enabled) |
