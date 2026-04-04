# cypher-frontend

React 19 + Vite single-page application for the Cypher Bug Bounty Platform.

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | React 19, Vite |
| **Routing** | React Router 6 |
| **Styling** | Tailwind CSS, Headless UI |
| **Icons** | Lucide React |
| **State (auth/UI)** | Zustand |
| **State (server)** | TanStack Query v5 |
| **Forms** | React Hook Form + Zod |
| **HTTP** | Axios (with JWT interceptor) |
| **Charts** | Recharts |
| **Notifications** | react-toastify |

## Project Structure

```
src/
├── App.jsx                  # Client-side router, all route definitions
├── api/
│   ├── axiosClient.js       # Axios instance with JWT attach + 401 refresh
│   └── index.js             # Per-domain API functions (auth, programs, reports…)
├── components/
│   ├── kyc/                 # KYC wizard components (CameraCapture, KYCWizard, steps)
│   └── ...                  # Shared UI components (NavBar, ProtectedRoute, etc.)
├── layouts/                 # Role-specific dashboard shell layouts
├── pages/
│   ├── auth/                # Login, Register, MFA, ForgotPassword, ResetPassword
│   ├── public/              # Home, About, FAQ
│   ├── researcher/          # Dashboard, Programs, Applications, Reports, Wallet, Reviews
│   ├── org/                 # Dashboard, Programs, Applications, Reports, Payments
│   ├── triage/              # Queue, Report review
│   ├── admin/               # Dashboard, Documents, Disputes
│   └── shared/              # Settings (KYC submission lives here)
├── store/
│   ├── authStore.js         # Zustand: current user, tokens, login/logout
│   └── uiStore.js           # Zustand: sidebar state, modals
└── utils/
    └── imageCompression.js  # Client-side image resize before KYC upload
```

## Route Summary

| Prefix | Roles | Key Pages |
|---|---|---|
| `/` `/about` `/faq` | Public | Landing, info |
| `/login` `/register` `/mfa` | Auth | Authentication flows |
| `/researcher/*` | RESEARCHER | Dashboard, programs, reports, wallet, reviews |
| `/org/*` | ORG_MEMBER | Dashboard, programs, applications, payments |
| `/triage/*` | STAFF | Triage queue, report decisions |
| `/admin/*` | ADMIN | User management, KYC docs, disputes |
| `/settings` | All authenticated | Profile, KYC identity submission |

## Auth Flow

1. Login → `POST /auth/token` → receives `access_token` + `refresh_token`.
2. Tokens stored in Zustand (`authStore`) and `localStorage`.
3. `axiosClient.js` attaches `Authorization: Bearer <token>` on every request.
4. On 401, the interceptor calls `POST /auth/token/refresh` and retries the original request.
5. On refresh failure, user is logged out and redirected to `/login`.

## KYC Wizard

Researchers submit identity verification via a multi-step wizard at `/settings`:
1. **ID Front** — upload or capture via camera
2. **ID Back** — upload or capture via camera
3. **Live Selfie** — in-browser camera capture with liveness prompt
4. Images are compressed client-side (`imageCompression.js`) and sent as base64 to `POST /kyc/submit`.
5. Processing is async (Celery); status is polled via `GET /kyc/status`.

## Development

```bash
npm install
npm run dev       # Vite dev server at http://localhost:5173
npm run build     # Production build
npm run lint      # ESLint
```

The backend API is expected at `http://localhost:8000`. Update `VITE_API_URL` in `.env.local` to override.
