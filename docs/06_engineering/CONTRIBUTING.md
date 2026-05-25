# CONTRIBUTING.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Engineering Guide
- **Tags:** `documentation`, `contributing`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-23


> Entry-point guide for contributors. Full naming, error-handling, and code-style rules are in [CONVENTIONS.md](CONVENTIONS.md).

---

## 1. Getting Started

Follow the setup steps in [README.md](README.md) (prerequisites, environment config, database migrations, and starting all services).

Once running:
- Backend API: http://localhost:8000
- Swagger UI: http://localhost:8000/docs
- Frontend: http://localhost:5173

---

## 2. Development Workflow

1. Branch from `main`
2. Make changes (see conventions below)
3. Run `cd cypher-frontend && npm run lint` before committing frontend changes
4. Commit using [Conventional Commits](https://www.conventionalcommits.org/) format:

```
<type>: <short imperative description>

[optional body]
```

| Type | When to use |
|---|---|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `enhancement:` | Improvement to existing feature |
| `refactor:` | Code restructuring without behavior change |
| `docs:` | Documentation only |
| `test:` | Tests only |
| `chore:` | Build, config, tooling |

**Examples:**
```
feat: add withdrawal cancellation endpoint
fix: correct NDA status transition on researcher decline
docs: update API.md with new testing endpoints
```

Subject line ≤ 72 characters. Use imperative mood ("add", not "adds").

---

## 3. Backend Conventions

The backend follows a strict **3-layer pattern**:

```
routers/{domain}.py     ← HTTP only: parse request, call service, return schema
services/{domain}.py    ← All business logic, DB writes, task enqueueing
models/{domain}.py      ← SQLAlchemy ORM model — no logic
```

Key rules:
- Business logic **must not** live in routers
- Routers **must not** call `session.commit()` — that belongs in services
- Every protected route uses `get_current_user` or `require_role()` from `dependencies.py`
- Sensitive mutations call `write_audit()` from `utils/audit.py`
- Heavy work (email, AI analysis, financial calculation) is always offloaded to Celery tasks — never block the request thread
- Return Pydantic schemas from all endpoints — never return SQLAlchemy model objects directly
- Convert UUIDs with `bin_to_uuid()` from `utils/uuid_helpers.py` when returning IDs to the frontend

See [CONVENTIONS.md](CONVENTIONS.md) for the full naming, error handling, and always/never rules.

---

## 4. Frontend Conventions

| Concern | Approach |
|---|---|
| Server state | TanStack Query (fetching, caching, invalidation) |
| Auth / UI state | Zustand (`authStore.js`, `uiStore.js`) |
| HTTP client | Single Axios instance in `src/api/axios.js` — never create a second instance |
| API functions | All in `src/api/index.js`, grouped by domain |
| Forms | React Hook Form + Zod (`zodResolver`) |
| Notifications | `react-toastify` for success/error feedback |
| Route protection | Wrap private routes with `<ProtectedRoute allowedRoles={[...]} />` |
| Error handling | Axios response interceptor in `axios.js` handles 401 globally — do not duplicate in individual API functions |

Page files live under `src/pages/` organized by role: `researcher/`, `org/`, `triage/`, `admin/`, `auth/`, `public/`, `shared/`.

---

## 5. Code Review Checklist

Before submitting a pull request, verify:

- [ ] Protected routes use `get_current_user` or `require_role()` — no unguarded sensitive endpoints
- [ ] Business logic is in the service layer, not the router
- [ ] All DB writes are followed by `session.commit()` in the service (not the router)
- [ ] Sensitive operations are logged to `audit_log` via `write_audit()`
- [ ] Pydantic response schemas are used — no raw ORM objects returned to the client
- [ ] UUIDs are converted with `bin_to_uuid()` before returning to the frontend
- [ ] Heavy operations (email, AI, financial) are offloaded to Celery tasks
- [ ] New `HTTPException` calls use the correct status code with a descriptive `detail` message
- [ ] No secrets or credentials are hardcoded — all go in `.env`

---

## 6. Related Documentation

| File | Contents |
|---|---|
| [CONVENTIONS.md](CONVENTIONS.md) | Full naming rules, error handling, commit format, always/never list |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System design, component breakdown, data flow |
| [DECISIONS.md](DECISIONS.md) | Architecture Decision Records (why things were built the way they were) |
| [API.md](API.md) | Full endpoint reference |
| [DATABASE.md](DATABASE.md) | Table schemas and state machines |
| [SECURITY.md](SECURITY.md) | Auth, encryption, audit logging, file upload security |
| [TESTING.md](TESTING.md) | How to run tests and add new ones |

---

*Last updated: 2026-05-23*
