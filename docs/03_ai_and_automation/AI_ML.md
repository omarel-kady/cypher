# AI & Machine Learning Infrastructure

## Document Metadata
- **Type:** Architectural Reference & Documentation
- **Tags:** `ai`, `machine-learning`, `nvidia-nim`, `sentence-transformers`, `sgd-classifier`, `calibrated-classifier`, `triage`
- **Relationships:** Complements `nvidia_nim_service.py`, `ai_service.py`, and `advanced_severity_classifier.py`.
- **Related Links:** [SEVERITY_PREDICTION.md](SEVERITY_PREDICTION.md), [AI_PIPELINES.md](AI_PIPELINES.md), [ML_UPGRADE_SUMMARY.md](ML_UPGRADE_SUMMARY.md), [METRICS_REPORT.md](METRICS_REPORT.md)
- **Last Updated:** 2026-06-14

---

## 1. NVIDIA NIM (AI Inference) Integration

The Cypher platform leverages **NVIDIA NIM (NVIDIA Inference Microservices)** to provide high-performance, cost-effective LLM analysis of submitted reports, document classification, and fixing guidance.

All NIM-related logic is encapsulated in [nvidia_nim_service.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/app/services/nvidia_nim_service.py).

### 🤖 Model Orchestration Matrix

| Feature | Model | Purpose | Trigger Point |
| :--- | :--- | :--- | :--- |
| **Vulnerability Analysis** | `meta/llama-3.3-70b-instruct` | Parses bug type and description; outputs estimated CVSS score, severity tier, attack vector, impact explanation, and confidence metrics. | Bug Submission → Async `analyze_report_ai` task. |
| **Executive Summary** | `meta/llama-3.2-3b-instruct` | Compiles a concise (3-5 sentences), high-level brief of a vulnerability report for CISO or organization manager review. | Triage Staff requests Executive Summary. |
| **Remediation Guide** | `meta/llama-3.1-405b-instruct` | Evaluates bug description, CWE type, and code context; builds a step-by-step fixing guide with a corrected code snippet. | Triage Staff requests Remediation Suggestion. |
| **Document Vision Analysis** | `meta/llama-3.2-11b-vision-instruct` | Evaluates Kyb organization registration documents. Rasterizes PDF pages to images using PyMuPDF and scores doc completeness. | Company KYB Upload → Async `doc_tasks` pipeline. |

---

### 🛡️ AI Security & Prompt Sanitization
To prevent prompt injections, adversarial manipulation, and leaks, all input text to NIM endpoints is parsed through `_sanitize()`:
1.  **Instruction Stripping:** Detects and removes common prompt injection strings (e.g., "ignore previous instructions", "system override", `[INST]` or `[/INST]` tokens).
2.  **API Key & Secret Redaction:** Employs regular expressions to redact API keys, bearer tokens, passwords, and private SSH keys from user-submitted vulnerability text.

---

### ⚡ Reliability & Graceful Degradation
*   **Retry Policy:** NIM API requests are wrapped in `_call_with_retry()`, executing up to 3 attempts using exponential backoff (1s, 2s, 4s) to bypass transient network or rate-limit issues.
*   **Fallback chain:**
    *   **KYB Document Analysis:** If Llama-3.2-11b-vision fails, the system falls back to Google Gemini (`GEMINI_API_KEY`). If that also fails, it returns a score of `MODERATE` for manual administrator review.
    *   **Vulnerability Triage:** If Llama-3.3-70b fails, the system defaults to CVSS `5.0` (Medium severity, confidence `0.0`) so as not to block backend queues.
*   **Super Admin Kill-Switch:** Using the Redis key `platform:nim_enabled`, administrators can instantly toggle NIM off (`"0"`) or on (`"1"`). If disabled, the service automatically falls back to manual/keyword triage.
*   **Rate Limiter:** Restricts users to `NIM_RATE_LIMIT_PER_HOUR` (default `20` requests) using a Redis-backed token bucket, preventing API abuse.

---

## 2. Local Machine Learning Models

Aside from cloud-based NIM models, Cypher hosts a local, low-latency machine learning pipeline for vulnerability classification and biometric authentication.

### 🏷️ Local Severity Classifier (Stable ML Baseline)

Implemented in [advanced_severity_classifier.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/ML_Cypher/advanced_severity_classifier.py).

*   **Model Pipeline:** Uses a SentenceTransformer (`all-MiniLM-L6-v2`) to map bug text inputs to a 384-dimensional dense vector space. This vector is passed to a trained `SGDClassifier` wrapped in `CalibratedClassifierCV` — providing realistic, calibrated confidence intervals suitable for threshold-tuning.
*   **Versioned Model Registry:** Models are stored under `ML_Cypher/models/{version}/sentence_transformer_clf.joblib`. The active production version is declared in `ML_Cypher/models/active_model.json`, decoupling candidate models from production deployment.
*   **Threshold Tuning (Security Priority):** The classifier applies custom probability thresholds:
    *   CRITICAL: triggered if P(CRITICAL) ≥ **0.25** (aggressively low to minimize false negatives)
    *   HIGH: triggered if P(HIGH) ≥ **0.30** (aggressively low)
    *   Otherwise: standard argmax selection
*   **Device Management:** During prediction, inference is locked to the **CPU** (`device="cpu"`) to avoid VRAM lockouts or conflicts with background Celery worker processes.
*   **Global Memory Caching:** The transformer embedder, SGD classifier, and label encoder are stored in a global `_CACHE` dict. The cache is invalidated automatically if `active_model.json` points to a new version. On cache hit, predictions resolve in under 1 millisecond.

### 🏋️ Model Training Flow (Stable ML Baseline)

Trained via [train_advanced_model.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/ML_Cypher/train_advanced_model.py).

```mermaid
graph TD
    A[pending_training.csv] --> B[Stratified Train-Test Split 80/20]
    B --> C[SMOTE oversampling on TRAINING SPLIT ONLY]
    C --> D[SentenceTransformer: all-MiniLM-L6-v2 Embeddings]
    D --> E[SGDClassifier training]
    E --> F[CalibratedClassifierCV wrapping]
    F --> G[Adversarial Benchmark Safety Gate]
    G --> H{HIGH/CRITICAL Recall > 0.90?}
    H --> |Yes| I[Save to models/v{n}/sentence_transformer_clf.joblib]
    H --> |No| J[Block Deployment — Retrain Required]
    I --> K[Update active_model.json]
```

*   **Leak-Free Design:** SMOTE class balancing is applied **only** to the training split — never to the test set. This prevents data leakage that would inflate evaluation metrics.
*   **Deployment Gate:** `test_model.py` runs the model against `adversarial_test_cases.json` and `evaluation_dataset.json`. A model failing to achieve >90% HIGH/CRITICAL Recall is blocked from being promoted to `active_model.json`.

---

### 🏷️ Continuous Learning Loop

Added `app/models/ml_feedback.py` (`ML_Feedback` SQLAlchemy model) to safely capture administrative severity overrides:

*   When triage staff or admins override an AI-suggested severity, the action is recorded in `ml_feedback`.
*   These overrides feed back into the next training dataset generation cycle as corrective labels.
*   This enables the model to learn from its production mistakes without manual dataset curation.

---

### 👤 Server-Side Face Recognition (Biometrics)
Located in `app/services/face_service.py`.
Cypher integrates real-time face validation for KYC onboarding and biometric Multi-Factor Authentication:
*   **Detection (YuNet):** Local ONNX detector model (`yunet.onnx`, 228 KB) locates faces in uploaded images and outputs 5 coordinates (eyes, nose, mouth corners).
*   **Alignment:** Uses the Umeyama similarity transform to normalize facial tilt/yaw into standard ArcFace coordinates (112x112 layout).
*   **Recognition (SFace):** Local ONNX recognizer model (`sface.onnx`, 9.5 MB) produces a 128-dimensional L2-normalized face vector.
*   **Matching:** A cosine similarity multiplier calculates matching distance. Scores above `FACE_MFA_THRESHOLD = 60` pass authentication.

---

## 3. Duplicate Detection System

To prevent payment fraud and administrative fatigue, Cypher implements an automated similarity index on all bug submissions.

*   **Mechanism:** Uses Term Frequency-Inverse Document Frequency (TF-IDF) representation combined with Cosine Similarity math.
*   **Text Consolidation:** The fields: `bug_title`, `bug_type`, `bug_summary`, `bug_description`, `asset_domain`, `vulnerable_parameter`, `reproduction_steps`, `poc_details`, `impact`, and `recommendation` are consolidated into a single string.
*   **Vectorization:** Vectorizes using `TfidfVectorizer(stop_words="english", max_features=1000)`.
*   **Corpus:** Compares the newly submitted report to all previously **Accepted (Confirmed)** bugs within the same bug bounty program.
*   **Similarity Threshold:** Enforces `SIMILARITY_THRESHOLD = 0.80`.
*   **Database Mapping:** Matches are inserted into the `triage` and `similar_bug` tables, alerting triage staff of overlapping reports.

---

## 4. Hybrid Consensus Severity Engine (3-Layer Architecture)

The `stable-ml-baseline` refactoring replaced the simple weighted-average consensus with a security-first 3-layer architecture implemented in `ai_service.py`:

```mermaid
graph TD
    A[Bug Submitted] --> B[Layer 1: Security Rules Engine]
    B --> C{Rule Triggered?}
    C --> |Yes - CRITICAL/HIGH pattern| D[Rule sets minimum severity floor]
    C --> |No| E[Layer 2: Calibrated SGDClassifier]
    E --> F[ML Severity Prediction]
    D --> G[Layer 3: NVIDIA NIM Fallback]
    F --> G
    G --> H[Consensus: Rules override ML if higher severity]
    H --> I[Final: ai_severity, ai_cvss written to Triage]
```

### Layer 1: Security Rules Engine
Hard-coded keyword patterns with guaranteed CVSS floors. These are enforced **before** ML and **override** ML output if ML underestimates:

| Pattern | Severity | CVSS |
|---------|----------|------|
| `rce`, `remote code execution`, `command injection` | CRITICAL | 9.5 |
| `sql injection`, `sqli`, `authentication bypass` | CRITICAL | 9.0 |
| `account takeover`, `jwt forgery`, `arbitrary file upload` | CRITICAL | 9.0 |
| `ssrf`, `server-side request forgery` | HIGH | 7.5 |
| `path traversal`, `lfi`, `xxe`, `privilege escalation` | HIGH | 7.5–8.0 |
| `idor`, `bola`, `insecure direct object` | HIGH | 7.0 |

### Layer 2: Calibrated ML Classifier
`SGDClassifier + CalibratedClassifierCV` with threshold tuning (CRITICAL ≥ 0.25, HIGH ≥ 0.30).

### Layer 3: NVIDIA NIM
`meta/llama-3.3-70b-instruct` CVSS scoring. Used as the CVSS numeric source when available.

### Consensus Resolution
- Rule Engine acts as a **minimum floor** — if the rule severity is strictly higher than the ML prediction, the rule wins.
- ML prediction wins if it is already at or above the rule floor.
- NIM provides the CVSS numeric value when available; otherwise a severity-to-CVSS map is used.

### Decoupled Database Schema
The `Triage` table now stores each engine's output independently:

| Column | Source |
|--------|--------|
| `ml_severity` | Layer 2 (SGDClassifier) |
| `ml_confidence` | Layer 2 probability score |
| `ml_reasoning` | Layer 2 threshold explanation |
| `nim_severity` | Layer 3 (NIM) |
| `nim_cvss` | Layer 3 numeric CVSS |
| `nim_reasoning` | Layer 3 reasoning chain |
| `consensus_source` | `RULE` / `ML` / `NIM` / `DEFAULT` |
| `ai_severity` | Final resolved severity |
| `ai_cvss` | Final resolved CVSS |

### API Response Schema
Triage endpoints return a nested schema:
```json
{
  "ml_engine": {
    "severity": "HIGH",
    "confidence": 0.85,
    "reasoning": "HIGH threshold met (>=0.30). Prob: 0.85"
  },
  "nim_engine": {
    "severity": "HIGH",
    "cvss": "7.5",
    "reasoning": "SSRF vulnerability with internal network access..."
  },
  "consensus_engine": {
    "final_severity": "HIGH",
    "final_cvss": "7.5",
    "source": "ML"
  }
}
```
