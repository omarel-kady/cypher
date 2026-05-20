# CLAUDE.md

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `claude`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Commands

### Start all services (Windows — recommended)
```bash
npm run dev
# Launches Celery worker, FastAPI (port 8000), and Vite dev server (port 5173) concurrently
```

### Stop all services
```bash
npm run stop
```

### Backend only
```bash
cd cypher-backend
venv/Scripts/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Celery worker only
```bash
cd cypher-backend
venv/Scripts/activate
celery -A app.tasks.celery_app worker --loglevel=info --pool=solo
```

### Frontend only
```bash
cd cypher-frontend
npm run dev
```

### Database migrations
```bash
cd cypher-backend && venv/Scripts/activate
alembic upgrade head                          # apply all migrations
alembic revision --autogenerate -m "message"  # generate new migration from model changes
alembic downgrade -1                          # roll back one step
```

### Frontend lint
```bash
cd cypher-frontend && npm run lint
```

### Seed test data
```bash
cd cypher-backend && venv/Scripts/activate
python seed_egyptian_data.py
```

### API docs
- Swagger: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

---

## Architecture

### Two-Service Monorepo

```
cypher/
├── cypher-backend/   FastAPI + SQLAlchemy + Celery
└── cypher-frontend/  React 19 + Vite
```

The root `package.json` is only for the `concurrently` dev runner — it has no application code.

---

### Backend Layer Pattern

Every domain follows this strict three-layer pattern:

```
routers/{domain}.py     HTTP only — parse request, call service, return Pydantic schema
services/{domain}.py    All business logic — enforces rules, writes DB, enqueues tasks
models/{domain}.py      SQLAlchemy ORM model — no logic
```

Business logic **must not** live in routers. Routers **must not** call `session.commit()` — that belongs in services.

#### Key backend files
| File | Purpose |
|------|---------|
| `app/main.py` | App factory — registers all routers, CORS, static files, upload dirs |
| `app/config.py` | All env settings via `pydantic_settings.BaseSettings`; access as `settings.X` |
| `app/database.py` | `SessionLocal`, `Base`, `get_db` dependency |
| `app/dependencies.py` | `get_current_user`, `get_optional_user`, `require_role(*roles)` |
| `app/utils/audit.py` | `log_event()` — call for every sensitive mutation |
| `app/utils/uuid_helpers.py` | `UUIDType`, `uuid_to_bin()`, `bin_to_uuid()` — use at all API boundaries |
| `app/utils/security.py` | JWT encode/decode, bcrypt helpers |

#### Auth dependency usage
```python
# Require authenticated user (any role)
current_user: User = Depends(get_current_user)

# Require specific role(s)
current_user: User = require_role(UserType.ADMIN)
current_user: User = require_role(UserType.RESEARCHER, UserType.STAFF)

# Optional auth (public endpoints that behave differently when logged in)
current_user: Optional[User] = Depends(get_optional_user)
```

#### Celery tasks
Three task modules under `app/tasks/`:
- `email_tasks.py` — email delivery and notification fan-out
- `finance_tasks.py` — AI duplicate detection, CVSS scoring, reputation recalculation, withdrawal processing
- `kyc_tasks.py` — OCR extraction, face liveness match, cross-validation, KYC status update

Enqueue with `.delay()` or `.apply_async()`. Never block the request thread with heavy work.

#### UUID note
Despite DECISIONS.md referencing `BINARY(16)` (from a prior MySQL design), the PostgreSQL deployment uses **native `uuid` type** via `UUIDType` (a `TypeDecorator` wrapping `types.Uuid`). `uuid_to_bin()` is a pass-through on PostgreSQL. Always use `UUIDType` for PK/FK columns and call `bin_to_uuid()` when returning IDs in Pydantic schemas.

---

### Frontend Architecture

#### State management split
- **Zustand** (`store/authStore.js`, `store/uiStore.js`) — auth tokens/user, UI-only state
- **TanStack Query** — all server state (fetching, caching, invalidation)

#### authStore shape
```js
// state
{ user: null | { user_type, ...fields }, token: null | string }
// actions
setAuth(user, token)   // login
clearAuth()            // logout
isAuthenticated()      // → boolean
userType()             // → user?.user_type | null
```

#### uiStore shape
```js
// state
{ sidebarOpen: true, mobileSidebarOpen: false, activeModal: null, globalLoading: false }
// actions
toggleSidebar(), toggleMobileSidebar(), closeMobileSidebar()
openModal(name), closeModal()
setGlobalLoading(bool)
```

#### HTTP client
`src/api/axios.js` — single Axios instance with:
- Base URL from `VITE_API_URL` env var (falls back to `http://localhost:8000`)
- Request interceptor: attaches `Authorization: Bearer <token>` from Zustand
- Response interceptor: silent token refresh on 401 (queues concurrent requests during refresh), extracts `error.userMessage` from FastAPI `detail` for toasts

All API functions live in `src/api/index.js`. **Never create a second Axios instance.**

#### API naming convention
Functions are grouped into namespace objects (`authApi`, `usersApi`, `orgsApi`, `programsApi`, `reportsApi`, `applicationsApi`, `walletApi`, `notificationsApi`, `vpnApi`, `triageApi`, `adminApi`, `kycApi`, `documentsApi`, `disputesApi`, `supportApi`). Each exposes plain async functions that call the Axios instance and return the raw response.

#### Routing / role protection
`App.jsx` defines all routes. Wrap private routes with `<ProtectedRoute allowedRoles={[...]} />`.

Pages are organized by role:
```
pages/researcher/   pages/org/   pages/triage/   pages/admin/
pages/auth/         pages/public/                pages/shared/
```

#### Route map (key paths)
| Prefix | Layout | Roles |
|--------|--------|-------|
| `/researcher/*` | ResearcherLayout | RESEARCHER |
| `/org/*` | OrgLayout | ORG_MEMBER |
| `/triage/*` | TriageLayout | STAFF, ADMIN |
| `/admin/*` | AdminLayout | ADMIN |
| `/programs`, `/programs/:id` | role-aware wrapper | RESEARCHER, ORG_MEMBER, ADMIN |
| `/`, `/explore`, `/about`, `/faq` | PublicLayout (or standalone) | public |

#### Forms
React Hook Form + Zod — define a Zod schema, pass it to `zodResolver`, use `register`/`handleSubmit`/`formState.errors`. Toasts via `react-toastify` for success/error feedback.

---

## Frontend Design System

This section is critical. All UI work must follow these patterns — never invent new ones.

### Design tokens (CSS custom properties)

Defined in `src/index.css`. Always use these variables instead of hard-coded colors:

| Variable | Dark | Light | Use |
|----------|------|-------|-----|
| `--bg` | `#08090a` | `#F4F6FB` | Page background |
| `--panel` | `#0f1011` | `#FFFFFF` | Sidebar, header |
| `--surface` | `#191a1b` | `#FFFFFF` | Card backgrounds |
| `--surface-2` | `#28282c` | `#F0F2F9` | Nested surfaces, inputs |
| `--border` | `rgba(255,255,255,0.08)` | `rgba(94,106,210,0.12)` | Card/input borders |
| `--border-subtle` | `rgba(255,255,255,0.05)` | `rgba(94,106,210,0.07)` | Dividers |
| `--accent` | `#5e6ad2` | `#5e6ad2` | Primary accent (indigo) |
| `--accent-light` | `#7170ff` | `#4c59c0` | Accent lighter |
| `--accent-hover` | `#828fff` | `#3d4abd` | Accent hover state |
| `--text` | `#f7f8f8` | `#0F1221` | Primary text |
| `--text-2` | `#d0d6e0` | `#34395E` | Secondary text |
| `--text-3` | `#8a8f98` | `#646E96` | Muted / placeholder |
| `--text-4` | `#62666d` | `#9BA4C5` | Disabled / hint |

**Landing page accent colors** (used only on the public landing):
- Cyan: `#00F0FF` / `#00C8E0`
- Indigo: `#4F46E5` / `#6366f1`
- Violet: `#7C3AED`

### Utility classes

Always use these — never reinvent:

```
.btn              Base button (padding, focus ring)
.btn-primary      background: #5e6ad2, hover: #6b78e5
.btn-secondary    background: var(--surface-2), border: var(--border)
.btn-danger       bg-red-700 hover:bg-red-600
.btn-ghost        background: var(--surface), border: var(--border)

.input            background: var(--surface), border: 1px solid var(--border), rounded-md
                  Use for ALL text/number/select inputs — never raw <input> with ad-hoc classes

.card             background: var(--surface), border: 1px solid var(--border), rounded-lg
```

#### Typography rules
- Labels / section headers: `text-xs font-medium uppercase tracking-wider text-gray-500`
- Body / descriptions: `text-sm text-gray-400`
- Values / headings: `text-sm font-semibold` or `text-base font-bold`
- Page titles: `text-2xl sm:text-3xl font-bold` (NOT `font-black`, NOT `text-5xl`)
- Placeholder text: normal sentence case (`"Search programs..."` NOT `"SEARCH PROGRAMS..."`)
- **Never** use `font-black`, `text-[9px]`, `leading-none`, or `tracking-[0.2em]` in dashboard pages

### Card pattern (glassmorphic dashboard cards)
```jsx
// Standard card — use this everywhere
<div className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6">
  ...
</div>

// Hoverable card (program cards, stat boxes)
<div className="group bg-[#0b0d14] border border-white/10 rounded-[24px] p-6
                transition-all duration-300 hover:border-indigo-500/40
                hover:shadow-2xl hover:-translate-y-1">
  ...
</div>
```
- Border radius on dashboard cards: **`rounded-[24px]`** (not `rounded-2xl`, not `rounded-[28px]`)
- Never use fully opaque backgrounds on cards — use `bg-[#0b0d14]` or `bg-black/40`

### Dashboard layout classes
```
.dash-root              flex min-h-screen bg: var(--bg)
.dash-sidebar           240px wide, var(--panel) background
.dash-sidebar--collapsed 64px wide
.dash-nav-link          text-[11px] font-semibold uppercase tracking-[0.02em]
.dash-nav-active        color: #fff, bg: rgba(94,106,210,0.15)
.dash-header            56px height, var(--panel)
.dash-page              p-4 md:p-7
```

### Badge classes

Map status/severity with these — never create custom badges:

**Severity:** `.badge-critical` `.badge-high` `.badge-medium` `.badge-low` `.badge-none`

**Status:** `.badge-published` `.badge-active` `.badge-draft` `.badge-pending` `.badge-closed`
`.badge-rejected` `.badge-resolved` `.badge-disputed` `.badge-needs-info` `.badge-submitted`
`.badge-in-review` `.badge-accepted` `.badge-selected` `.badge-completed` `.badge-suspended`
`.badge-banned` `.badge-withdrawn` `.badge-paid` `.badge-sent` `.badge-cancelled`
`.badge-overdue` `.badge-held` `.badge-confirmed` `.badge-fixed` `.badge-wont-fix`
`.badge-duplicate` `.badge-new`

Use `<StatusBadge status={...} />` or `<SeverityBadge severity={...} />` from `src/components/common`.

---

## Reusable Components

### `src/components/common` exports
```
PageHeader      props: { title, subtitle, actions }
EmptyState      props: { icon, title, description, action }
StatusBadge     props: { status }   — maps to .badge-* classes
SeverityBadge   props: { severity } — maps to .badge-* classes
LoadingSpinner  props: { size }     — sm | md (default) | lg
StatCard        props: { title, value, icon, trend, color }
                color: 'indigo' | 'green' | 'red' | 'yellow' | 'blue'
```

### `src/components/PremiumUI` exports
```
PremiumShimmer   props: { className }
                 Use for loading skeletons — className sets dimensions, e.g. "h-60 rounded-[24px]"

PremiumStatBox   props: { title, value, icon, color, trend?, onClick? }
                 Hover: y: -5, scale: 1.01 — already animated

PremiumCard      props: { children, className?, title?, icon?, actions? }
                 Hover glow on border (rgba(94,106,210,0.1))

PremiumDropdown  props: { options, value, onChange, placeholder?, icon?, className? }
                 options: Array<{ value, label }>
```

---

## Animation System

All animation work must use the shared presets in `src/utils/motionVariants.js`. Never inline custom `initial`/`animate`/`exit` objects that duplicate these.

### Available exports
```js
// Page-level (used in layouts — already applied globally)
pageVariants      // { initial, animate, exit } — duration 0.22s

// Scroll-reveal (use with whileInView + viewport={viewportOnce})
fadeUp            // opacity 0→1, y 20→0, 0.38s
fadeIn            // opacity 0→1, 0.32s
slideLeft         // opacity + x: -24→0, 0.4s
slideRight        // opacity + x: 24→0, 0.4s
scaleIn           // opacity + scale 0.95→1, 0.3s

// Stagger wrappers (wrap a list — children use staggerItem)
staggerContainer      // staggerChildren: 0.06, delayChildren: 0.05
staggerContainerFast  // staggerChildren: 0.04

// Stagger child (use inside staggerContainer)
staggerItem       // opacity + y 16→0, 0.35s

// Helpers
withDelay(variant, delay)  // clone variant with added delay
viewportOnce      // { once: true, margin: '-60px' }
viewportLazy      // { once: true, margin: '-120px' }
```

### Page transitions
**Already wired globally** in both `DashboardLayout.jsx` (MainLayout) and `PublicLayout.jsx` via `AnimatePresence` keyed on `location.pathname`. Every page gets a fade+slide-up on enter/exit automatically — no per-page setup needed.

### Scroll-reveal pattern
```jsx
import { motion } from 'framer-motion'
import { fadeUp, staggerContainer, staggerItem, viewportOnce } from '../../../utils/motionVariants'

// Single element
<motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={viewportOnce}>
  ...
</motion.div>

// Card grid with stagger
<motion.div className="grid ..." variants={staggerContainer} initial="hidden" whileInView="visible" viewport={viewportOnce}>
  {items.map(item => (
    <motion.div key={item.id} variants={staggerItem}>
      <Card {...item} />
    </motion.div>
  ))}
</motion.div>
```

---

## 3D Landing Page Architecture

The home page (`pages/public/Home.jsx`) uses a persistent 3D globe. This architecture has a critical constraint — **do not break it**.

### File map
```
src/components/three/
  cameraTarget.js       Plain JS module — shared mutable state between GSAP and R3F
  CyberGlobeCanvas.jsx  Fill-parent R3F <Canvas> — no internal position:fixed
  CyberEarth.jsx        Wireframe globe, data nodes, energy shield
  DataParticles.jsx     Background particle field (desktop only)
  SceneCamera.jsx       useFrame camera lerp — reads globalCameraTarget each frame

src/components/landing/
  HeroSection.jsx
  StatsSection.jsx
  HowItWorksSection.jsx
  FeaturesSection.jsx
  TestimonialsSection.jsx
```

### The fixed-canvas rule (CRITICAL)
`position: fixed` breaks when a parent element has a CSS `transform` applied (e.g. from Framer Motion `y` animations). Therefore:

- `Home.jsx` does **NOT** use `PublicLayout` — it is a completely standalone page with its own nav and footer
- `CyberGlobeCanvas` is rendered inside a raw `<div className="fixed inset-0" style={{ zIndex: 0 }}>` that is a **direct child of the page root** — never inside any `motion.div` or transformed container
- The canvas fills its parent (no internal `position:fixed`) — the parent owns the fixed positioning

```jsx
// Home.jsx — correct structure
<div className="w-full bg-[#0B0F19]">
  {/* ① Fixed canvas — never inside a transformed parent */}
  <div className="fixed inset-0" style={{ zIndex: 0, pointerEvents: 'none' }}>
    <CyberGlobeCanvas />
  </div>

  {/* ② Navbar — fixed, z-50 */}
  <LandingNav />

  {/* ③ Scrollable content — z-10 */}
  <div className="relative w-full" style={{ zIndex: 10 }}>
    <HeroSection />
    ...sections...
  </div>

  {/* ④ Footer */}
  <LandingFooter />
</div>
```

### GSAP camera animation
GSAP ScrollTrigger writes to `globalCameraTarget` (plain module-level object). `SceneCamera.jsx` reads it inside `useFrame` and lerps the camera position each frame. No React state, no re-renders, no stale closures.

```js
// cameraTarget.js
export const globalCameraTarget = { x: 0, y: 1.2, z: 9 }
export const GLOBE_CENTER = [0, -4, 0]  // globe sits at world y = -4
```

Globe wireframe opacities are intentionally low (`0.08` cyan, `0.04` indigo) — keep them subtle so they don't compete with text.

---

### Database

PostgreSQL with Alembic migrations. Two migration scripts exist:
- `a351b1c66924_init_postgresql.py` — full initial schema
- `b2f4a8c91e37_kyc_pipeline_schema.py` — KYC tables + user `kyc_status` column

**Every schema change** requires a new Alembic migration — never ALTER TABLE manually.

The `double-entry ledger` pattern: wallet balance is never stored directly; it is always `SUM(CREDIT) - SUM(DEBIT)` across `ledger_entry` rows for that wallet.

---

### KYC Pipeline

Researcher identity verification flow:
1. Frontend KYC wizard (`src/components/kyc/`) captures ID front, ID back, and live selfie.
2. Images are compressed (`src/utils/imageCompression.js`) and POSTed as base64 to `POST /kyc/verify`.
3. Router creates a `kyc_verification_report` record in `PROCESSING` state, then enqueues `kyc_tasks.process_kyc_report`.
4. Celery task calls `ocr_service.py` (EasyOCR; toggled by `KYC_ENABLE_REAL_OCR` setting) and `face_service.py` (face match confidence), then `kyc_service.validate_kyc_data()` for cross-validation against the user's profile.
5. Report moves to `PENDING_ADMIN_REVIEW`. Admin approves/rejects via the Documents page (`pages/admin/Documents.jsx`), and status is read from the latest `kyc_verification_report`.

Rate-limited: `KYC_MAX_SUBMISSIONS_PER_DAY` (default 3) per user per UTC day.

---

### Environment Variables

All settings live in `cypher-backend/.env`. Required keys:

```
DATABASE_URL=postgresql+psycopg2://...
SECRET_KEY=<64-char random string>
REDIS_URL=redis://127.0.0.1:6379/0
FRONTEND_URL=http://localhost:5173
```

Optional (graceful fallback to console logging if absent): `MAIL_*`, `RESEND_API_KEY`.

The frontend reads `VITE_API_URL` from `cypher-frontend/.env.local` (optional; defaults to `http://localhost:8000`).
