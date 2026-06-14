# Documentation Map & Directory Guide

## Document Metadata
- **Type:** Documentation Navigation Guide
- **Tags:** `docs-map`, `onboarding`, `directory`, `reference`
- **Relationships:** Indexes all files inside the `docs/` folder and root `README.md`.
- **Related Links:** [README](../README.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-06-14

---

## 🗺️ Navigation Map

This document serves as the master index and directory guide for the Cypher platform documentation. It explains what each markdown file does, identifies which files are new, and highlights the **most valuable and frequently changing (variable) files** so any developer, researcher, or administrator can immediately understand the platform layout.

---

## 🌟 Most Valuable & Variable (Dynamic) Files
If you are new to the codebase or need to check active developments, focus on these files first. They represent the core logic and the parts of the system that change most frequently:

1.  **[docs/ROADMAP.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ROADMAP.md) (Highly Variable):** Tracks the implementation status of platform phases, current features, and future goals. This is updated with every release milestone.
2.  **[docs/ARCHITECTURE.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ARCHITECTURE.md) (Core Reference):** The master blueprint of the monorepo. It details code layers, state directories, dynamic loading flows, and library dependencies.
3.  **[docs/REPUTATION.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/REPUTATION.md) (Core Algorithms - *NEW*):** Contains the mathematical reputation equations, point systems, and streaks. Any change to reward rules requires updating this file.
3.  **[docs/03_ai_and_automation/AI_ML.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/03_ai_and_automation/AI_ML.md) (Core AI Logic):** The hybrid consensus severity engine: 3-layer architecture (Rule Engine → Calibrated SGDClassifier → NVIDIA NIM), NIM model orchestration, confidence system, and continuous learning loop.
4.  **[docs/01_core_system/API.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/01_core_system/API.md) (Highly Variable):** The complete listing of REST routes, JWT authorization guards, and error responses. Updated when endpoints are added or modified.
5.  **[docs/03_ai_and_automation/ML_UPGRADE_SUMMARY.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/03_ai_and_automation/ML_UPGRADE_SUMMARY.md) (*NEW* — Highly Variable):** Documents the stable-ml-baseline architectural overhaul: SGDClassifier, SMOTE, versioned registry, deployment safety gate, and UI state decoupling.
6.  **[docs/03_ai_and_automation/METRICS_REPORT.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/03_ai_and_automation/METRICS_REPORT.md) (*NEW*):** v1 and v2 model evaluation results. v1 is active in production with perfect HIGH/CRITICAL Recall (1.0000).

---

## 📂 Documentation Directory Breakdown

### 1. Core System Guides (Platform Internals)
These documents explain the operational and algorithmic mechanics of Cypher:

*   **[docs/ARCHITECTURE.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ARCHITECTURE.md):** 
    *   *Purpose:* High-level system blocks, folder layouts, and external service links.
    *   *Read this if:* You are setting up the codebase structure or adding new packages.
*   **[docs/UML.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/UML.md):** 
    *   *Purpose:* Visual diagrams including Entity-Relationship (ERD), Component layout, Use Cases, Activity pipelines, Communication maps, and Sequence diagrams.
    *   *Read this if:* You need a visual understanding of the data flows and database mappings.
*   **[docs/VPN.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/VPN.md):** 
    *   *Purpose:* VPN configuration details, WireGuard subnets, 5-phase connection security gates, and machine compliance checklist rules.
    *   *Read this if:* You are working on targeting networks or auditing secure connection logs.
*   **[docs/03_ai_and_automation/AI_ML.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/03_ai_and_automation/AI_ML.md):** 
    *   *Purpose:* The hybrid 3-layer consensus engine (Rule Engine → Calibrated SGDClassifier → NVIDIA NIM), CVSS scoring, confidence system, face recognition, and duplicate TF-IDF detection.
    *   *Read this if:* You are modifying the AI pipeline, adding new vulnerability patterns to the Rule Engine, adjusting classification thresholds, or debugging biometric logins.
*   **[docs/03_ai_and_automation/ML_UPGRADE_SUMMARY.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/03_ai_and_automation/ML_UPGRADE_SUMMARY.md) (*NEW*):** 
    *   *Purpose:* Summary of the stable-ml-baseline upgrade: SGDClassifier + CalibratedClassifierCV, SMOTE, versioned model registry, UI state decoupling, and continuous learning loop.
    *   *Read this if:* You need to understand what changed between the old MLP architecture and the current calibrated classifier system.
*   **[docs/03_ai_and_automation/METRICS_REPORT.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/03_ai_and_automation/METRICS_REPORT.md) (*NEW*):** 
    *   *Purpose:* Evaluation metrics for v1 and v2 models against the official benchmark and adversarial test suite.
    *   *Read this if:* You need to validate model performance, understand deployment gate results, or prepare for a model version upgrade.
*   **[docs/REPUTATION.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/REPUTATION.md) (*NEW*):** 
    *   *Purpose:* Gamification rules, researcher point formulas, multiplier modifiers, and company maturity star indexes.
    *   *Read this if:* You are modifying leaderboard scores, streak rules, or penalty points.
*   **[docs/DATABASE.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/DATABASE.md):** 
    *   *Purpose:* Relational database table schemas, state machines (for reports, program visibility, and transactions), and double-entry ledger designs.
    *   *Read this if:* You are creating Alembic migrations or mutating columns.
*   **[docs/API.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/API.md):** 
    *   *Purpose:* Complete REST API controller endpoints and Pydantic validator models.
    *   *Read this if:* You are integrating frontend routes with backend controllers.

---

### 2. Role-Based Manuals (User Journeys)
These manuals explain the platform workflows from the perspective of each specific user type:

*   **[docs/RESEARCHER.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/RESEARCHER.md) (*NEW*):** 
    *   *Purpose:* Guides on how researchers submit documents, pass face liveness KYC, apply to programs, download WireGuard files, submit bugs, and request payouts.
*   **[docs/ORGANIZATION.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ORGANIZATION.md) (*NEW*):** 
    *   *Purpose:* Instructions for companies to complete KYB vision scans, configure program rewards, fund escrow wallets, accept submissions, and trigger final payouts.
*   **[docs/TRIAGE.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/TRIAGE.md) (*NEW*):** 
    *   *Purpose:* Manual for triage staff to balance queues, inspect duplicate warning banners, select triage actions, and utilize AI remediations.
*   **[docs/ADMIN.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ADMIN.md) (*NEW*):** 
    *   *Purpose:* Manual for administrators to verify profiles, block accounts, trace audit logs, confirm payouts, and toggle NIM switches via the command center.

---

### 3. Developer References & Platform Conventions
Operational and contribution guidelines for team developers:

*   **[docs/SECURITY.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/SECURITY.md):** Security architectures, JWT algorithms, MFA methods, RBAC configurations, and field encryptions.
*   **[docs/TESTING.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/TESTING.md):** Instructions for running unit tests, integration assertions, and browser tests.
*   **[docs/DEPLOYMENT.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/DEPLOYMENT.md):** Environment files, migrations, port routing, and cloud deployment checklist rules.
*   **[docs/CONTRIBUTING.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/CONTRIBUTING.md):** Branch workflow patterns, code check rules, and commit message formats.
*   **[docs/TROUBLESHOOTING.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/TROUBLESHOOTING.md):** Fixes for database locks, seed data failures, Celery worker hangs, and CORS errors.
*   **[docs/GLOSSARY.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/GLOSSARY.md):** Dictionary explaining domain jargon (e.g. 3-way handshake, escrow down-payment, triage consensus, double-entry ledger).
*   **[docs/DECISIONS.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/DECISIONS.md):** Architecture Decision Records (ADRs) tracking design changes.
*   **[docs/CONVENTIONS.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/CONVENTIONS.md):** Coding styles, directory naming conventions, and file rule setups.
*   **[docs/CONTEXT.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/CONTEXT.md):** Scope definitions, target parameters, and initial project assumptions.
*   **[docs/ROADMAP.md](file:///d:/Study/UNI/semester%208/grad%202/cypher/docs/ROADMAP.md):** Milestone checklists and feature planning stages.
