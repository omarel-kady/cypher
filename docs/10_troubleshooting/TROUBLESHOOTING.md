# TROUBLESHOOTING.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Engineering Guide
- **Tags:** `documentation`, `troubleshooting`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


> Common issues and their fixes. Each section corresponds to a problem that has actually been encountered during development.

---

## 1. Admin User Can't Log In

**Symptoms:** `POST /auth/login` returns 401 or 500 for the admin account.

**Step 1 — Check if the admin user exists:**
```bash
cd cypher-backend && venv/Scripts/activate
python find_admin.py
# Prints all ADMIN-type user emails in the database
```

**Step 2 — Inspect the admin record:**
```bash
python debug_admin.py
# Prints user_id type, is_active, user_type, password_hash prefix
# If is_active=False or password_hash is wrong format, proceed to step 3
```

**Step 3 — Reset the admin password hash:**
```bash
python fix_admin_hash.py
# Re-hashes the password for admin@cypher.platform using bcrypt
# Prints "Verify OK: True" on success
```

If your admin email is different (e.g. `testadmin@gmail.com`), edit the email and password in `reset_admin_password.py` and run:
```bash
python reset_admin_password.py
```

**Step 4 — Test the login endpoint directly:**
```bash
python debug_login.py
# Posts to /auth/login and prints full status, response body, and headers
```

**Root cause:** Admin accounts created via seed scripts or direct DB insert sometimes end up with plaintext passwords or incorrect `is_active=False` state.

---

## 2. Alembic Migration Errors

### 2a. "Multiple heads" error

**Symptom:**
```
ERROR [alembic.util.exc] Multiple head revisions are present
```

**Fix:** A merge migration already exists at `db8a5fc7aefa_merge_heads.py`. Run:
```bash
alembic upgrade head
```
If that fails, specify the merge head explicitly:
```bash
alembic upgrade db8a5fc7aefa
```

---

### 2b. ENUM type already exists

**Symptom:**
```
sqlalchemy.exc.ProgrammingError: type "kycstatus" already exists
```

**Fix:** Drop the conflicting enum types and re-run migrations:
```bash
cd cypher-backend && venv/Scripts/activate
python fix_alembic_version.py
# Drops kycstatus and capturemethod ENUMs, then re-runs
alembic upgrade head
```

---

### 2c. Alembic version mismatch

**Symptom:** Alembic reports the DB is ahead of or behind what it expects, or `alembic current` shows an unexpected revision.

**Fix:** Force the `alembic_version` table to a known-good revision:
```bash
python sync_alembic.py
# Forces version to b8b205da78a7 (escrow changes migration)
# Then re-apply from there:
alembic upgrade head
```

> Only use this if you understand which migrations have actually been applied to your database.

---

### 2d. Missing ENUM value (`PENDING_ESCROW`)

**Symptom:**
```
sqlalchemy.exc.DataError: invalid input value for enum programresearcherstatus: "PENDING_ESCROW"
```

**Fix:** The `PENDING_ESCROW` value was added in a migration. If your DB predates it, patch the enum directly:
```bash
python patch_db.py
# Runs: ALTER TYPE programresearcherstatus ADD VALUE IF NOT EXISTS 'PENDING_ESCROW'
```

---

## 3. Database Connection Failures

**Symptom:** FastAPI or Celery fails to start with a `psycopg2.OperationalError` or `connection refused`.

**Check 1 — Is PostgreSQL running?**
```bash
python wait_for_db.py
# Retries the connection every 2 seconds, up to 30 times
# Prints "Database is up!" on success or exits with code 1 on timeout
```

**Check 2 — Is `DATABASE_URL` correct?**

Verify `cypher-backend/.env`:
```env
DATABASE_URL=postgresql+psycopg2://user:password@host:5432/dbname
```
Common mistakes: wrong password, wrong port, `localhost` vs `127.0.0.1`, database name typo.

**Check 3 — XAMPP / local PostgreSQL:**

If using XAMPP, ensure the PostgreSQL module is started in the XAMPP control panel. Default port is 5432.

---

## 4. Redis / Celery Not Starting

**Symptom:** `npm run dev` starts but Celery worker exits immediately, or tasks never run (emails not sent, KYC not processed).

**Check 1 — Is Redis running?**
```bash
redis-cli ping
# Should return: PONG
```

**Check 2 — `REDIS_URL` in `.env`:**
```env
REDIS_URL=redis://127.0.0.1:6379/0
```

**Check 3 — Start Celery manually to see full error output:**
```bash
cd cypher-backend && venv/Scripts/activate
celery -A app.tasks.celery_app worker --loglevel=info --pool=solo
```

**Note:** `--pool=solo` is required on Windows. The `npm run dev` script already includes this flag.

---

## 5. KYC Pipeline Not Processing

**Symptom:** KYC submission returns 202 but status stays `PROCESSING` indefinitely.

**Cause:** The Celery worker is not running, so the `process_kyc_report` task never executes.

**Fix:** Ensure the Celery worker is running (see section 4 above).

**Check KYC submission manually:**
```bash
python test_kyc_submit.py
# Tests POST /kyc/verify with dummy base64 images
# Requires: a researcher user in the DB + API running on :8000
```

**Reset all users to unverified** (for testing the KYC flow from scratch):
```bash
python reset_verification.py
# Sets is_verified=False for ALL users — use with caution
```

**Restore all users to verified** (undo the above):
```bash
python restore.py
# Sets is_verified=True for ALL users
```

---

## 6. User Can't Log In (Not Admin)

**Symptom:** A non-admin user's login returns 401 even with correct credentials.

**Common causes:**
1. `is_active = False` — email not verified after registration
2. `is_verified = False` — email verification not completed

**Fix — Manually activate a user by email:**
```bash
python verify_user.py
# Edit the target email in the script, then run it
# Sets is_active=True and is_verified=True for that user
```

**Check the database state:**
```bash
python check_db.py
# Prints Program_Researcher, Application, and Invoice records for inspection
```

---

## 7. `python-magic` Import Error on Windows

**Symptom:**
```
ImportError: failed to find libmagic. Check your installation
```

**Fix:** `python-magic-bin` (Windows) and `python-magic` (Linux/Mac) are both in `requirements.txt` with platform guards. If the error still appears:
```bash
pip install python-magic-bin
```

---

## 8. Port Already In Use

**Symptom:** FastAPI fails to start: `[Errno 98] Address already in use` on port 8000.

**Fix:**
```bash
npm run stop
# or manually:
taskkill /F /IM python.exe /T
```

Then restart with `npm run dev`.

---

## 9. Frontend API Calls Failing (CORS)

**Symptom:** Browser console shows `CORS error` or `Network Error` on API calls.

**Check 1 — Is the backend running?** Visit http://localhost:8000/health.

**Check 2 — `VITE_API_URL` in `cypher-frontend/.env.local`:**
```env
VITE_API_URL=http://localhost:8000
```
This file is optional — if absent, the frontend defaults to `http://localhost:8000`. Create it if you're running the backend on a different port.

**Check 3 — `FRONTEND_URL` in `cypher-backend/.env`:**
```env
FRONTEND_URL=http://localhost:5173
```
Must match the actual Vite dev server origin.

---

## 10. Inspect Database State

Several scripts help inspect current DB state without writing a query manually:

| Script | What it shows |
|---|---|
| `check_db.py` | All `Program_Researcher`, `Application`, and `Invoice` records |
| `find_admin.py` | Email addresses of all ADMIN-type users |
| `debug_admin.py` | Full admin user record details (type, active, hash prefix) |
| `verify_user.py` | Lists all users if target email not found |


---

## 11. Celery Worker fails with `No module named 'ML_Cypher'`

**Symptom:**
Celery worker logs show:
```
[CELERY] [2026-05-23 20:58:38,785: ERROR/MainProcess] [AI] Local BERT classifier failed: No module named 'ML_Cypher'
```

**Cause:**
Python CLI executable run scripts on Windows (like `celery` inside `venv\Scripts`) do not automatically include the current working directory (`cypher-backend`) in `sys.path` like normal `python` runs do.

**Fix:**
Ensure the backend root directory is explicitly appended to `sys.path` at the entry points of Celery and task scripts. This is already implemented in `app/tasks/celery_app.py`, `app/services/ai_service.py`, and `app/tasks/finance_tasks.py`. If you introduce a new entry point that triggers tasks, add the following path bootstrap code at the very top:
```python
import os
import sys
backend_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if backend_root not in sys.path:
    sys.path.insert(0, backend_root)
```

---

## 12. Frontend Modal & Dropdown UX Quirks

This section covers common layout, scroll, and stacking issues encountered with modals and custom dropdowns on dashboard views.

### 12a. Background Page Remains Scrollable Behind Modals
**Symptom:** When a modal is open, the user can still scroll the background page.

**Fix:** Use a React `useEffect` to toggle `overflow: hidden` on `document.body` based on the modal's open state:
```javascript
useEffect(() => {
    if (showModal) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
    }
    return () => {
        document.body.style.overflow = '';
    };
}, [showModal]);
```

### 12b. Modal Card Aligned to Viewport Bottom instead of Center
**Symptom:** A modal with `fixed inset-0 flex items-center justify-center` is pushed to the bottom of the screen (often cut off by the OS taskbar).

**Root Cause:** The modal is rendered nested inside an animated container (like a Framer Motion page wrapper or `.reveal-up` animated card) that uses a CSS `transform` or `filter`. Under CSS specifications, any element with a `transform` or `filter` on it acts as a containing block for all its `position: fixed` descendants, restricting the modal to the boundary/height of that nested page container.

**Fix:** Render the modal directly under the `<body>` element using a React Portal. This bypasses the parent transform stacking context:
```jsx
import { createPortal } from 'react-dom';

// Inside your render return:
{showModal && createPortal(
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
        <div className="bg-[#111214] border border-white/10 rounded-2xl p-5 max-w-sm w-full shadow-2xl relative">
            {/* Modal Card content */}
        </div>
    </div>,
    document.body
)}
```

### 12c. Basic/OS-Dependent Dropdown Design
**Symptom:** Native HTML `<select>` elements look plain, inconsistent across platforms, and cannot be custom styled (e.g. glassmorphism, indicators, or sub-labels).

**Fix:** Upgrade native selects to custom dropdowns using controlled state and absolute positioning:
1. Create a button representing the dropdown trigger showing the selected option.
2. Render an absolutely positioned options list (`absolute z-50 left-0 right-0`) when open.
3. Manage list toggling via React state and close on outside click.
4. Animate transitions using Framer Motion (`AnimatePresence` + `motion.div`).

### 12d. Custom Dropdown Cut Off / Clipped by Modal Container
**Symptom:** The custom absolute dropdown menu options (such as the bottom items) are invisible or clipped by the card borders.

**Root Cause:** The parent modal card container has `overflow-hidden` applied (e.g., to contain radial glows or round corners). Because absolute elements are clipped by any ancestor containing block with `overflow: hidden`, the dropdown menu list gets cut off when it extends beyond the modal card's border.

**Fix:** Remove the `overflow-hidden` class from the modal card container. Since the dropdown is absolutely positioned, it will float cleanly on top of the modal borders and bottom button controls.
```diff
- <div className="bg-[#111214] border border-white/10 rounded-2xl p-5 max-w-sm w-full shadow-2xl relative overflow-hidden">
+ <div className="bg-[#111214] border border-white/10 rounded-2xl p-5 max-w-sm w-full shadow-2xl relative">
```

---

## Related

- [DEPLOYMENT.md](DEPLOYMENT.md) — full setup guide and env variable reference
- [TESTING.md](TESTING.md) — manual test scripts
- [DATABASE.md](DATABASE.md) — table schemas and state machines

---

*Last updated: 2026-05-24 — updated by AI assistant.*
