# AI & Machine Learning Infrastructure

## Document Metadata
- **Type:** Architectural Reference & Documentation
- **Tags:** `ai`, `machine-learning`, `nvidia-nim`, `bert`, `tf-idf`, `triage`
- **Relationships:** Complements `nvidia_nim_service.py`, `ai_service.py`, and `advanced_severity_classifier.py`.
- **Related Links:** [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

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

### 🏷️ Local Severity Classifier
Implemented in [advanced_severity_classifier.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/ML_Cypher/advanced_severity_classifier.py).

*   **Model Pipeline:** Uses a SentenceTransformer (`all-MiniLM-L6-v2`) to map bug text inputs to a 384-dimensional dense vector space. This vector is passed to a trained `MLPClassifier` (Multi-Layer Perceptron) with hidden layers of `(512, 256)` and a ReLU activation function.
*   **Device Management:** During prediction, inference is locked to the **CPU** (device="cpu") to avoid VRAM lockouts or conflicts with the background Celery worker processes.
*   **Global Memory Caching:** The transformer embedder, MLP classifier, and label encoder are stored in a global `_CACHE` dict. On subsequent requests, predictions are resolved under 1 millisecond.

### 🏋️ Model Training Flow
Trained via [train_advanced_model.py](file:///d:/Study/UNI/semester%208/grad%202/cypher/cypher-backend/ML_Cypher/train_advanced_model.py).

```mermaid
graph TD
    A[pending_training.csv] --> B{Embeddings Cache Stale?}
    B -->|Yes| C[Re-encode texts via SentenceTransformer]
    B -->|No| D[Load cached embeddings.npy]
    C --> E[Save embeddings.npy]
    D --> F[LabelEncoder fit_transform]
    E --> F
    F --> G[RandomOverSampler class balancing]
    G --> H[Train MLPClassifier 512, 256]
    H --> I[Save model + encoder to sentence_transformer_clf.joblib]
```

*   **Embeddings Cache:** SentenceTransformer encodings are cached to `embeddings.npy`. If the training CSV is modified, the script compares timestamps and automatically invalidates the cache.
*   **Imbalanced Datasets:** If the `imbalanced-learn` package is installed, the training script applies a `RandomOverSampler` to balance class frequencies before training.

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

## 4. Consensus Severity Engine

The system resolves conflicts between keyword matching, local NLP classifiers, and NVIDIA NIM analysis using a hierarchy of authority:

```mermaid
graph TD
    A[Triage TriageRecord] --> B{NIM CVSS Available?}
    B -->|Yes| C[Use NIM CVSS score]
    B -->|No| D{Fallback Keyword Map Match?}
    D -->|Yes| E[Use Keyword Map CVSS score]
    D -->|No| F[Default CVSS score 4.0]
    C --> G[Reconcile CVSS into Severity Tier]
    E --> G
    F --> G
    G --> H{Final Severity Tier}
```

### Severity Tier Mappings
*   **CVSS >= 9.0:** `CRITICAL`
*   **CVSS >= 7.0:** `HIGH`
*   **CVSS >= 4.0:** `MEDIUM`
*   **CVSS >= 0.1:** `LOW`
*   **Otherwise:** Fall back to NIM severity -> local BERT prediction -> keyword map fallback.
*   **Keyword Map Fallbacks (Regex):** Pre-mapped vulnerabilities (e.g. "RCE" maps to Critical 9.0; "SQLi" to High 8.0; "XSS" to Medium 6.0; "Open Redirect" to Low 4.0).
