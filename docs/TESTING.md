# TESTING.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Engineering Guide
- **Tags:** `documentation`, `testing`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> Testing strategy, how to run tests, and guidance for adding new tests.

---

## 1. Overview

**Test runner:** pytest >= 8.0.0  
**Async support:** pytest-asyncio >= 0.23.0  
**API testing:** FastAPI `TestClient` (wraps httpx)

There is currently no `conftest.py`, `pytest.ini`, or shared fixture infrastructure. Tests are standalone scripts that create and clean up their own test data. Three focused test scripts exist alongside several utility scripts for manual verification.

---

## 2. Running Tests

All commands assume you are in `cypher-backend/` with the virtualenv active:

```bash
cd cypher-backend
venv/Scripts/activate      # Windows
# source venv/bin/activate  # macOS/Linux
```

```bash
# Bounty calculation logic
python smoke_test.py

# KYC submission endpoint (POST /kyc/verify)
python test_kyc_submit.py

# NDA signing workflow (POST /applications/{id}/sign-nda)
python test_sign_nda.py
```

Each script exits with a printed result or raises on failure. No pytest runner is needed — they are self-contained.

---

## 3. Test Files

### `smoke_test.py`
**What it tests:** Bounty tier midpoint calculation and down-payment invoice generation.

| Scenario | Expected |
|---|---|
| Full tier config (low/medium/high/critical all set) | Midpoints calculated correctly for each severity |
| Cascading bottom tier (low/medium disabled, high enabled) | Selects next-available lowest tier as base |
| Down-payment invoice | Invoice created at correct 20% of total bounty |

**Approach:** Calls service functions directly with a live DB session. Rolls back all test data after each assertion.

---

### `test_kyc_submit.py`
**What it tests:** `POST /kyc/verify` end-to-end.

**Approach:** Uses FastAPI `TestClient`; queries the database for an existing researcher user; mocks the `get_current_user` dependency via `app.dependency_overrides`; submits dummy base64-encoded images for `id_front`, `id_back`, and `selfie`.

**Output:** Prints response status and body. Writes exception traceback to `err2.txt` on failure.

**Prerequisites:** A researcher user must exist in the database (`verify_user.py` can activate one).

---

### `test_sign_nda.py`
**What it tests:** `POST /applications/{application_id}/sign-nda` full researcher onboarding flow.

**Approach:**
1. Creates a temporary `User` (RESEARCHER type)
2. Creates a `Researcher` profile
3. Creates a `Program` and `Program_Researcher` record (status=ACCEPTED)
4. Creates an `Application` (status=ACCEPTED)
5. Mocks `get_current_user` to return the test user
6. Calls the endpoint and asserts `application.status` transitions correctly
7. Rolls back all created records on teardown

---

## 4. Utility Scripts

These scripts are not tests — they are one-off helpers for manual verification and database inspection.

| Script | Purpose | How to run |
|---|---|---|
| `check_db.py` | Print all `Program_Researcher`, `Application`, and `Invoice` records | `python check_db.py` |
| `verify_user.py` | Set `is_active=True`, `is_verified=True` for a user by email | Edit target email in file, then `python verify_user.py` |
| `seed_egyptian_data.py` | Populate database with realistic Egyptian test data (users, orgs, programs, reports) | `python seed_egyptian_data.py` |
| `debug_admin.py` / `debug_login.py` | Debug admin account and login issues | `python debug_admin.py` |
| `reset_admin_password.py` | Reset the admin user's password | `python reset_admin_password.py` |

---

## 5. Coverage Gaps

The following areas have **no automated test coverage** today:

- Auth endpoints (register, login, MFA, password reset, token refresh)
- Program lifecycle (create, publish, close)
- Application workflow (apply, select, accept)
- Report submission and triage pipeline
- Financial system (escrow, invoices, payouts, withdrawals)
- Reviews and disputes
- Admin actions
- No CI/CD pipeline (GitHub Actions, etc.) is configured

---

## 6. Adding New Tests

### Pattern: endpoint test with mocked auth

```python
from fastapi.testclient import TestClient
from app.main import app
from app.dependencies import get_current_user

def test_my_endpoint(db_session):
    # 1. Create test data
    user = User(...)
    db_session.add(user)
    db_session.flush()

    # 2. Mock auth dependency
    app.dependency_overrides[get_current_user] = lambda: user

    # 3. Call endpoint
    client = TestClient(app)
    response = client.post("/some/endpoint", json={...})
    assert response.status_code == 200

    # 4. Always rollback
    db_session.rollback()
    app.dependency_overrides.clear()
```

### Rules
- Use `app.dependency_overrides[get_current_user] = lambda: user` to inject a test user
- Always call `db.rollback()` (or wrap in a transaction) to clean up test data
- Use `db.flush()` (not `commit()`) when you need an ID but want the transaction to remain open for rollback
- Test files that hit the DB need a live PostgreSQL connection — ensure `DATABASE_URL` is set in `.env`

---

## Related

- [ARCHITECTURE.md](ARCHITECTURE.md) — service layer patterns used in tests
- [DATABASE.md](DATABASE.md) — table schemas for constructing test fixtures

---

*Last updated: 2026-04-15 — auto-generated by md-sync.*
