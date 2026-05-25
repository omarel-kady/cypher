# DECISIONS.md — Cypher Architecture Decision Records

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `decisions`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-23


---

## UUID Primary Keys
Date: early 2025
Decision: All primary keys use the `UUIDType` TypeDecorator from `uuid_helpers.py`, backed by PostgreSQL's native `uuid` column type.
Reason: Native UUIDs are efficient on PostgreSQL (stored as 16 bytes internally), produce human-readable values in DB tools, and eliminate the binary-blob conversion complexity of `BINARY(16)`. `uuid_to_bin()` and `bin_to_uuid()` are pass-throughs on PostgreSQL, preserving the same API surface for future portability.
Trade-offs: Developers must still call `bin_to_uuid()` when returning IDs to the frontend and use `UUIDType` for all PK/FK columns — skipping these causes subtle bugs. Note: earlier design documents referenced `BINARY(16)` (from a prior MySQL design); the live PostgreSQL schema uses native `uuid`.

---

## SQLAlchemy (2.0) Over Raw SQL
Date: early 2025
Decision: All database interaction goes through SQLAlchemy 2.0 ORM. Raw SQL is not used in application code.
Reason: Type-safe queries reduce runtime errors, ORM relationships simplify join logic, Alembic integration provides a structured migration workflow, and declarative models serve as documentation of the schema.
Trade-offs: ORM introduces overhead on complex queries; some advanced PostgreSQL features require workarounds or `text()` calls. Developers must understand SQLAlchemy session lifecycle to avoid N+1 query issues.

---

## FastAPI Over Django or Flask
Date: early 2025
Decision: FastAPI chosen as the backend framework.
Reason: Async-first design matches the workload (many I/O-bound operations); native Pydantic v2 integration eliminates a validation layer; automatic OpenAPI/Swagger docs at `/docs` reduce documentation overhead; dependency injection system is clean and testable.
Trade-offs: Smaller ecosystem than Django; no built-in admin panel (we built our own); less "batteries included" — auth, email, and file handling required separate libraries.

---

## JWT HS256 with Short-Lived Access Tokens
Date: early 2025
Decision: Stateless JWT authentication using HS256 algorithm. Access tokens expire in 30 minutes; refresh tokens expire in 7 days.
Reason: Stateless tokens eliminate DB lookups on every request; short access token lifetime limits damage from token theft; refresh tokens provide session continuity without long-lived access risk.
Trade-offs: Cannot revoke individual access tokens before expiry (only refresh tokens can be revoked). Token blacklisting would require adding Redis-based state, which partially negates the stateless benefit.

---

## Multi-Method MFA (TOTP + Email + SMS + Face ID)
Date: early 2025
Decision: Support four MFA methods: TOTP (authenticator apps), email OTP, SMS OTP (Firebase Phone Auth), and Face ID.
Reason: Different user populations have different device access; researchers may be in regions where SMS is more reliable than authenticator apps; offering multiple methods increases adoption rate over requiring a single method.
Trade-offs: More code paths to maintain; Firebase and email provider dependencies for non-TOTP methods; if those services are unavailable, affected MFA methods fail. All non-TOTP methods require external service credentials to be configured.

---

## TF-IDF Duplicate Detection Over External ML API
Date: early 2025
Decision: Duplicate bug detection uses scikit-learn TF-IDF vectorization with cosine similarity, running locally on the Celery worker.
Reason: No per-request API cost; no data sent to third parties (important for security-sensitive vulnerability content); low latency on small-to-medium corpus sizes; sufficient accuracy for the use case (80% similarity threshold).
Trade-offs: Accuracy is lower than embedding-based models (e.g., OpenAI embeddings). TF-IDF degrades as corpus grows past tens of thousands of reports. CVSS scoring is keyword-based, not contextual. Upgrading to a proper ML model will require a migration plan.

---

## Celery + Redis for Async Tasks
Date: early 2025
Decision: All heavy background operations (email delivery, AI analysis, reputation recalculation, withdrawal processing) run as Celery tasks with Redis as broker and result backend.
Reason: Keeps API response times fast by offloading work; provides built-in retry logic for transient failures (email provider or infrastructure downtime); enables task monitoring; scales horizontally by adding more Celery workers.
Trade-offs: Adds operational complexity (Redis + Celery worker process must be running); task failures are silent unless monitored; eventual consistency for reputation scores (lag between review and score update).

---

## 10% Platform Fee with Double-Entry Ledger
Date: early 2025
Decision: Platform charges 10% of every bounty payout as a fee. All financial movements are recorded as double-entry ledger entries; no mutable balance column.
Reason: 10% is a standard marketplace fee. Double-entry ledger provides a tamper-evident, auditable financial record — balance can always be reconstructed from ledger history. Prevents accidental balance corruption from partial writes.
Trade-offs: Balance queries require aggregation (SUM of ledger entries) rather than a simple column read. Complex payout math must be implemented carefully to ensure ledger stays balanced.

---

## Local Filesystem for File Storage
Date: early 2025
Decision: Uploaded files (KYC documents, NDAs, report attachments) are stored on the local server filesystem under `uploads/`.
Reason: Zero infrastructure cost during development; no cloud storage configuration needed to get started; simplifies initial build.
Trade-offs: Does not scale horizontally (files are node-local); no redundancy or backup; production deployment would need to migrate to object storage (S3, GCS, etc.). This decision is explicitly flagged as a short-term choice.

---

## Hybrid VPN Access Model
Date: 2026
Decision: Support both org-managed and cypher-managed VPN flows. Org-managed programs use encrypted credential upload/reveal/download (`/vpn/credentials*`), while cypher-managed programs use generated access data with optional wg-easy peer configuration.
Reason: Different organizations require different operational models, and the platform needs to support both externally managed tunnels and platform-assisted provisioning.
Trade-offs: More operational complexity, more endpoint surface area, and stricter security requirements (encryption key management, MFA-gated reveal/download, reveal rate limiting).
