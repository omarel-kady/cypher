# cypher-frontend

## Document Metadata
- **Type:** Documentation
- **Tags:** `documentation`, `readme`, `cypher`, `frontend`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [Root README](../README.md), [API](../API.md), [ARCHITECTURE](../ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


React 19 + Vite single-page application for the Cypher Bug Bounty Platform.

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | React 19.2, Vite |
| **Routing** | React Router 6 |
| **Styling** | Tailwind CSS, Headless UI |
| **Icons** | Lucide React |
| **State (auth/UI)** | Zustand |
| **State (server)** | TanStack Query v5 |
| **Forms** | React Hook Form + Zod |
| **HTTP** | Axios (with JWT interceptor) |
| **Charts** | Recharts |
| **Notifications** | react-toastify |
| **3D / Animation** | Three.js, @react-three/fiber, @react-three/drei, Framer Motion, GSAP |
| **Face detection** | @vladmandic/face-api |
| **Phone auth** | Firebase |
| **Date utilities** | date-fns |

## Project Structure

```
src/
├── App.jsx                  # Client-side router, all route definitions
├── api/
│   ├── axios.js             # Axios instance with JWT attach + 401 refresh
│   └── index.js             # Per-domain API functions (auth, programs, reports…)
├── components/
│   ├── kyc/                 # KYC wizard components (CameraCapture, FaceDetectionOverlay, KYCWizard, steps)
│   ├── three/               # 3D globe (CyberGlobeCanvas, CyberEarth, DataParticles, SceneCamera)
│   ├── landing/             # Landing page sections (Hero, Stats, HowItWorks, Features, Testimonials)
│   ├── PremiumUI/           # Shared premium components (PremiumCard, PremiumStatBox, PremiumShimmer, PremiumDropdown)
│   └── ...                  # Shared UI components (NavBar, ProtectedRoute, StatusBadge, SeverityBadge, etc.)
├── layouts/                 # Role-specific dashboard shell layouts
├── pages/
│   ├── auth/                # Login, Register, MFA, ForgotPassword, ResetPassword, VerifyEmail
│   ├── public/              # Home, About, FAQ, Privacy, Terms, Explore
│   ├── researcher/          # Dashboard, Programs, Applications, Reports, Wallet, VPN, Reviews, Leaderboard
│   ├── org/                 # Dashboard, Programs, Applications, Reports, Payments, Team, Profile
│   ├── triage/              # Dashboard, Queue, Report review, Team Load, Performance, AI Logs
│   ├── admin/               # Dashboard, Command Center, Users, Documents, Disputes, VPN, Management
│   └── shared/              # Settings, Leaderboard, Reviews & Disputes, Notifications
├── store/
│   ├── authStore.js         # Zustand: current user, tokens, login/logout
│   ├── uiStore.js           # Zustand: sidebar state, modals
│   └── themeStore.js        # Zustand: dark/light/system theme (persisted to localStorage)
└── utils/
    ├── imageCompression.js  # Client-side image resize before KYC upload
    └── motionVariants.js    # Shared Framer Motion animation presets
```

## State Management

### authStore (`store/authStore.js`)
```js
// state
{ user: null | { user_type, ...fields }, token: null | string }
// actions
setAuth(user, token)   // login
clearAuth()            // logout
isAuthenticated()      // → boolean
userType()             // → user?.user_type | null
```

### uiStore (`store/uiStore.js`)
```js
// state
{ sidebarOpen: true, mobileSidebarOpen: false, activeModal: null, globalLoading: false }
// actions
toggleSidebar(), toggleMobileSidebar(), closeMobileSidebar()
openModal(name), closeModal()
setGlobalLoading(bool)
```

### themeStore (`store/themeStore.js`)
Persists to `localStorage` under the key `cypher-theme`.
```js
// state
{ theme: 'dark' | 'light' | 'system' }   // default: 'dark'
// actions
setTheme(theme)        // update stored theme
resolvedTheme()        // → 'dark' | 'light'  (resolves 'system' via matchMedia)
```
`App.jsx` applies the resolved theme as a `.light` class on `<html>` and listens for system preference changes when `theme === 'system'`.

## Route Summary

| Prefix | Roles | Key Pages |
|---|---|---|
| `/` `/about` `/faq` | Public | Landing, info |
| `/explore` `/explore/researcher` `/explore/organization` | Public | Program discovery, role info |
| `/privacy` `/terms` | Public | Privacy Policy, Terms of Service |
| `/login` `/register` `/mfa` `/verify-email` | Auth | Authentication flows |
| `/forgot-password` `/reset-password` | Auth | Password recovery |
| `/researcher/dashboard` | RESEARCHER | Dashboard |
| `/researcher/applications` | RESEARCHER | My applications |
| `/researcher/applications/:id/nda` | RESEARCHER | Dedicated NDA review and signing page |
| `/researcher/reports` `/researcher/reports/new` `/researcher/reports/:id` | RESEARCHER | Report list, submit, detail |
| `/researcher/wallet` | RESEARCHER | Wallet & withdrawals |
| `/researcher/vpn` | RESEARCHER | VPN testing environment (5-phase flow) |
| `/researcher/reviews` | RESEARCHER | Reviews & disputes |
| `/researcher/leaderboard` | RESEARCHER | Researcher leaderboard & scoring |
| `/researcher/notifications` | RESEARCHER | In-app notifications |
| `/researcher/settings` | RESEARCHER | Profile & KYC |
| `/org/dashboard` | ORG_MEMBER | Dashboard |
| `/org/programs` `/org/programs/create` `/org/programs/:id/edit` | ORG_MEMBER | Program management |
| `/org/applications` `/org/reports` | ORG_MEMBER | Researcher review |
| `/org/wallet` `/org/payments` `/org/payments/escrow/:invoiceId` | ORG_MEMBER | Financial |
| `/org/team` `/org/profile` `/org/documents` | ORG_MEMBER | Org management |
| `/org/reviews` `/org/notifications` `/org/settings` | ORG_MEMBER | Shared pages |
| `/programs` `/programs/:id` | RESEARCHER, ORG_MEMBER, ADMIN | Role-aware program discovery |
| `/triage/dashboard` | STAFF, ADMIN | Triage overview |
| `/triage/queue` `/triage/reports/:id` | STAFF, ADMIN | Triage queue & decisions |
| `/triage/team` | STAFF, ADMIN | Team load |
| `/triage/performance` | STAFF, ADMIN | My performance metrics |
| `/triage/ai-logs` | STAFF, ADMIN | AI triage decision logs |
| `/triage/notifications` `/triage/settings` | STAFF, ADMIN | Shared pages |
| `/admin/dashboard` | ADMIN | Admin overview |
| `/admin/command-center` | ADMIN | Platform command center |
| `/admin/users` `/admin/organizations` | ADMIN | User & org management |
| `/admin/documents` `/admin/disputes` | ADMIN | KYC review, dispute resolution |
| `/admin/reports` `/admin/finance` | ADMIN | Reports & financials |
| `/admin/audit-logs` `/admin/support` | ADMIN | Audit & support |
| `/admin/management` | ADMIN | Admin user management |
| `/admin/vpn` | ADMIN | VPN session monitoring |
| `/admin/notifications` `/admin/my-notifications` `/admin/settings` | ADMIN | Shared pages |
| `/shared/leaderboard` | Authenticated | Cross-role leaderboard |

## Auth Flow

1. Login → `POST /auth/login` → receives `access_token` + `refresh_token` (or a session token if MFA is enabled).
2. If MFA method is `SMS` or `WHATSAPP`: `POST /auth/send-mfa-code` returns `{"message": "firebase", "phone_number": "..."}` — client completes phone verification via Firebase SDK and obtains a Firebase ID token.
3. `POST /auth/login/2fa` — submits `{otp_code}` for TOTP/Email, `{firebase_token}` for phone-based MFA, or a face descriptor payload for Face ID MFA.
4. Tokens stored in Zustand (`authStore`) and `localStorage`.
5. `axios.js` attaches `Authorization: Bearer <token>` on every request.
6. On 401, the interceptor calls `POST /auth/refresh` and retries the original request.
7. On refresh failure, user is logged out and redirected to `/login`.

### Supported MFA Methods
1. **TOTP** — authenticator app (Google Authenticator, Authy, etc.)
2. **Email OTP** — one-time code sent to registered email
3. **SMS** — Firebase phone auth challenge
4. **WhatsApp** — Firebase phone auth challenge (WhatsApp delivery)
5. **Face ID** — in-browser biometric match via `@vladmandic/face-api` (no server-side model)

## Phone Verification

Phone number verification is required before enabling SMS or WhatsApp MFA. The flow uses Firebase:
1. `POST /auth/phone-verify/send` — returns `{"method": "firebase", "phone_number": "..."}`.
2. Client completes the Firebase phone auth challenge and receives a Firebase ID token.
3. `POST /auth/phone-verify/check` with `{firebase_token}` — marks `phone_verified = true` on the server.

## KYC Wizard

Researchers submit identity verification via a multi-step wizard at `/settings` (or `/researcher/settings`):
1. **ID Front** — upload or capture via `CameraCapture` component
2. **ID Back** — upload or capture via `CameraCapture` component
3. **Live Selfie** — in-browser camera capture with `FaceDetectionOverlay` for liveness guidance
4. Images are compressed client-side (`imageCompression.js`) and sent as base64 to `POST /kyc/verify`.
5. Processing is async (Celery); status is polled via `GET /kyc/me/status`.

## VPN Testing Environment

The researcher VPN page (`/researcher/vpn`) implements a 5-phase interactive flow:
1. **Setup** — display generated credentials (IP, TOTP seed, config file download)
2. **MFA** — confirm TOTP code before activating the session
3. **Compliance** — device compliance checklist (OS, firewall, client version)
4. **Session** — active session dashboard with real-time metrics
5. **Monitoring** — session history, anomaly flags, connection log

Backend supports hybrid VPN access: org-managed credential upload (`/vpn/credentials`) and cypher-managed provisioning (`/vpn/provision`) with optional wg-easy peer config integration.

## Development

```bash
npm install
npm run dev       # Vite dev server at http://localhost:5173
npm run build     # Production build
npm run lint      # ESLint
```

The backend API is expected at `http://localhost:8000`. Update `VITE_API_URL` in `.env.local` to override.

## Deployment

A `vercel.json` is included that rewrites all routes to `index.html` for client-side routing support on Vercel:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

Set `VITE_API_URL` in Vercel project environment variables to point at the backend.

---

*Last updated: 2026-05-18*
