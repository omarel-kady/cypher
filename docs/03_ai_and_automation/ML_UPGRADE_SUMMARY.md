# ML Architecture & Severity Engine Upgrade

## Document Metadata
- **Type:** Technical Upgrade Summary
- **Tags:** `ml`, `sgd-classifier`, `calibrated-classifier`, `stable-ml-baseline`, `severity-engine`, `smote`, `rule-engine`
- **Related Links:** [AI_ML.md](AI_ML.md), [SEVERITY_PREDICTION.md](SEVERITY_PREDICTION.md), [METRICS_REPORT.md](METRICS_REPORT.md), [AI_PIPELINES.md](AI_PIPELINES.md)
- **Last Updated:** 2026-06-14

---

This document outlines the end-to-end refactoring and architectural improvements implemented in the `stable-ml-baseline` branch for the Cypher Severity Prediction Engine.

---

## 1. Machine Learning Infrastructure

The foundational AI pipeline was rebuilt to prevent data leakage, enforce reproducibility, and guarantee deployment safety.

- **Reproducibility**: Initialized a versioned local model registry (`ML_Cypher/models/v1/`) governed by an `active_model.json` state lock to freeze the environment and decouple candidate models from production deployment.
- **Leak-Free Training**: Completely overhauled the training pipeline (`train_advanced_model.py`) to prevent data leakage by strictly applying SMOTE oversampling *only* to the training set after a stratified train-test split.
- **Calibrated Classifier**: Transitioned from a brittle MLP classifier to an `SGDClassifier` wrapped in `CalibratedClassifierCV` for realistic confidence intervals and probability calibration.
- **Benchmark Safety Gate**: Implemented a deployment gating system (`test_model.py`) based on an adversarial benchmark suite (`adversarial_test_cases.json`, `evaluation_dataset.json`). The system blocks any model candidate failing to achieve >90% HIGH/CRITICAL Recall.

---

## 2. Rule Engine & Consensus Architecture

Raw ML predictions are no longer trusted blindly.

- **Hybrid Layered Architecture**: `ai_service.py` was rebuilt using a multi-layer consensus model:
  1. **Layer 1**: Rule Engine (Hard-coded CVSS bounds for known severe vulnerabilities like RCE or SQLi).
  2. **Layer 2**: Calibrated ML Classifier.
  3. **Layer 3**: NVIDIA NIM Fallback.
  4. **Consensus**: Rule Engine strictly overrides ML outputs for catastrophic vulnerabilities, ensuring ML hallucinations cannot downgrade a critical threat.
- **Continuous Learning Loop**: Added the `ML_Feedback` SQLAlchemy model (`app/models/ml_feedback.py`) to safely capture administrative overrides and feed them back into future dataset generation cycles.

---

## 3. UI State Isolation & Decoupling

The legacy architecture grouped all AI outputs into a single flattened string, causing "state collapse" on the frontend where triggering one engine would wipe the other.

- **Database Normalization**: Updated the `Triage` model with independent columns (`ml_severity`, `nim_severity`, `ml_confidence`, `consensus_source`) and migrated the database using Alembic.
- **API Restructure**: Endpoints in `triage.py` now return a decoupled, nested JSON schema (`ml_engine`, `nim_engine`, `consensus_engine`).
- **Idempotent Re-analysis**: Fixed `ai_service.py` to preserve the persistent database state of non-running engines during partial re-triggers (e.g. running just ML maintains the existing NIM prediction).
- **Frontend Refactor**: Migrated `TriageReportDetail.jsx`, `TriageDetailDrawer.jsx`, `BountyDrawer.jsx`, and `ReportReview.jsx` to map to the new nested objects, eliminating brittle regex parsers and fully resolving cross-contamination across UI components.
