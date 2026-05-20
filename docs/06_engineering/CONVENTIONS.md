# CONVENTIONS.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Engineering Guide
- **Tags:** `documentation`, `conventions`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


## 1. Folder and File Naming

### Backend (`cypher-backend/`)
- Folders: `snake_case` — `app/models/`, `app/routers/`, `app/services/`, `app/tasks/`, `app/utils/`
- Python files: `snake_case` — `auth_service.py`, `email_tasks.py`, `uuid_helpers.py`
- Model files: named by domain (one domain per file) — `user.py`, `program.py`, `finance.py`
- Router files: plural resource name — `reports.py`, `programs.py`, `organizations.py`
- Service files: `{domain}_service.py` — `auth_service.py`, `email_service.py`, `ai_service.py`

### Frontend (`cypher-frontend/src/`)
- Folders: `camelCase` for grouping, `snake_case` never used
- Page components: `PascalCase.jsx` — `ProgramList.jsx`, `ReportDetail.jsx`
- Non-page components: `PascalCase.jsx` — `ProtectedRoute.jsx`, `NavBar.jsx`
- API files: `camelCase.js` — `axios.js`; grouped by domain under `api/`
- Store files: `camelCase` + `Store` suffix — `authStore.js`, `uiStore.js`

---

## 2. Function and Variable Naming

### Python (Backend)
- Functions and methods: `snake_case` — `get_current_user()`, `create_program()`, `send_verification_email()`
- Variables: `snake_case` — `user_id`, `program_status`, `bounty_amount`
- Constants: `UPPER_SNAKE_CASE` — `ACCESS_TOKEN_EXPIRE_MINUTES`, `PLATFORM_FEE_PERCENT`
- Classes (models/schemas): `PascalCase` — `VulnerabilityReport`, `ProgramRewardConfig`
- Pydantic schemas: suffix with request/response intent — `ProgramCreate`, `ProgramResponse`, `ProgramUpdate`

### JavaScript/JSX (Frontend)
- Variables and functions: `camelCase` — `fetchPrograms()`, `currentUser`, `isLoading`
- React components: `PascalCase` — `ProgramList`, `SubmitReport`
- React Query hooks: `use` prefix — `usePrograms()`, `useReportDetail()`
- Zustand stores: `use` prefix — `useAuthStore()`, `useUiStore()`
- Event handlers: `handle` prefix — `handleSubmit()`, `handleCancel()`

---

## 3. API Endpoint Naming (REST)

- Use plural nouns for resources: `/programs`, `/reports`, `/organizations`
- Nest sub-resources under their parent: `/programs/{program_id}/scope`, `/reports/{report_id}/comments`
- Use HTTP verbs to express action (not verbs in URLs):
  - `GET /programs` — list
  - `POST /programs` — create
  - `GET /programs/{id}` — get one
  - `PATCH /programs/{id}` — partial update
  - `DELETE /programs/{id}` — delete
- For non-CRUD actions, append a verb noun: `/applications/{id}/select`, `/applications/{id}/accept`, `/reports/{id}/submit`
- Status changes get their own endpoint: `PATCH /programs/{id}/status`
- No trailing slashes
- Versioning: not currently applied (all routes are unversioned)

---

## 4. Error Handling

### Backend
- Use FastAPI `HTTPException` with appropriate status codes — never return 200 for errors
- Common codes: `400` (bad input), `401` (unauthenticated), `403` (forbidden), `404` (not found), `409` (conflict/duplicate), `422` (validation error from Pydantic)
- Include a descriptive `detail` string in every `HTTPException`
- Catch external service errors (Firebase, Resend, SMTP) and log them; do not propagate raw exception messages to clients
- Celery task failures: tasks should have retry logic for transient errors; log failures to the task logger

### Frontend
- Use Zod schemas on all form inputs — validate before submission
- Use TanStack Query's `onError` callbacks to surface API errors
- Use `react-toastify` for user-facing error and success notifications
- Axios interceptor in `axios.js` handles 401 (token refresh) and 403 (redirect to login) globally — do not duplicate this logic in individual API functions

---

## 5. Commit Message Format

Follow Conventional Commits:

```
<type>: <short imperative description>

[optional body]
```

Types in use:
- `feat:` — new feature
- `fix:` — bug fix
- `enhancement:` — improvement to existing feature
- `refactor:` — code restructuring without behavior change
- `docs:` — documentation only
- `test:` — tests only
- `chore:` — build, config, tooling

Examples:
```
feat: add 3-way handshake when applying to program
fix: correct NDA status transition on decline
enhancement: improve triage queue filtering
```

- Subject line ≤ 72 characters
- Use imperative mood ("add", not "adds" or "added")
- Reference issue numbers in body if applicable

---

## 6. Code Review Checklist

- [ ] Does the route use `get_current_user` dependency? No unprotected sensitive endpoints.
- [ ] Is business logic in the service layer, not the router?
- [ ] Are all DB writes followed by `session.commit()`? No uncommitted writes left in flight.
- [ ] Are sensitive operations logged to `audit_log`?
- [ ] Are Pydantic response schemas used — no raw ORM objects returned to the client?
- [ ] Are UUIDs converted with `bin_to_uuid()` before returning to the frontend?
- [ ] Are heavy operations (email, AI, financial) offloaded to Celery tasks?
- [ ] Are new `HTTPException` calls using the correct status codes with descriptive `detail` messages?

---

## 7. Always / Never

### Always
- Use `get_current_user` dependency for every protected route
- Offload email, SMS, AI analysis, and financial calculations to Celery tasks
- Log sensitive mutations (auth events, admin actions, financial transactions) via `audit.py` helpers
- Convert binary UUIDs using `uuid_helpers.py` at API boundaries
- Validate all file uploads for type and size before writing to disk
- Return Pydantic schemas from all endpoints — never return SQLAlchemy model objects directly
- Use `PATCH` for partial updates (not `PUT`)

### Never
- Never hardcode secrets, API keys, or credentials in source code — all secrets go in `.env`
- Never bypass the `get_current_user` auth dependency for routes that should be protected
- Never skip `audit_log` entries for admin actions, financial transactions, or auth events
- Never edit DB tables directly with ALTER TABLE in production — always use an Alembic migration
- Never store plaintext passwords, plaintext OTP codes, or unencrypted account credentials
- Never commit `.env` files — they are git-ignored and must stay local
- Never call `session.commit()` inside a router — commit in the service layer after all writes succeed
