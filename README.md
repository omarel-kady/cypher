# Cypher Platform — Quick Start

## Prerequisites
- Python 3.11+
- MySQL 8.0+
- Node.js 18+

---om

## Backend Setup

```bash
cd cypher-backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate     # Windows
# source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env
# Edit .env with your MySQL connection, API keys, etc.

# Import the database schema (first time only)
mysql -u root -p cypher_platform < ..\database\cypher_platform.sql

# Seed default roles (optional helper)
python -c "from database import *; import asyncio; asyncio.run(async_session_factory()())"

# Start the API server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

API docs: **http://localhost:8000/docs**

---

## Frontend Setup

```bash
cd cypher-frontend

# Install dependencies (already done if scaffolded)
npm install

# Configure environment
copy .env.example .env
# Set VITE_API_URL=http://localhost:8000

# Start dev server
npm run dev
```

Frontend: **http://localhost:5173**

---

## Environment Variables (.env)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | `mysql+aiomysql://user:pass@localhost/cypher_platform` |
| `SECRET_KEY` | Random 32+ char string for JWT signing |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Default: 30 |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Default: 7 |
| `OPENAI_API_KEY` | GPT-4o-mini key (or leave blank for simulation) |
| `STRIPE_SECRET_KEY` | Stripe secret (or leave blank for simulation) |
| `STRIPE_WEBHOOK_SECRET` | From Stripe dashboard |
| `FRONTEND_URL` | `http://localhost:5173` |

---

## Key API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Register user |
| POST | `/auth/login` | Login → JWT tokens |
| POST | `/auth/2fa/enable` | Enable TOTP 2FA |
| GET | `/programs` | List public programs |
| POST | `/programs` | Create program (Org/Admin) |
| POST | `/reports` | Submit vulnerability report + AI triage |
| GET | `/reports` | List reports (role-filtered) |
| PATCH | `/reports/{id}/triage` | Triage report (Triage/Admin) |
| POST | `/payments/deposit` | Stripe deposit (Org) |
| POST | `/payments/award-bounty` | Award bounty to researcher |
| GET | `/withdrawals/balance` | Get wallet balance |
| POST | `/withdrawals` | Request withdrawal |
| GET | `/admin/stats` | Dashboard stats (Admin) |
| WS | `/ws/{user_id}?token=...` | Real-time notifications |

---

## AI Triage

When `OPENAI_API_KEY` is set, reports are automatically analyzed by **GPT-4o-mini** for:
- Severity (NONE/LOW/MEDIUM/HIGH/CRITICAL)  
- CVSS score (0.0–10.0)
- Duplicate detection
- Technical summary notes

When the API key is not configured, the system falls back to a **deterministic simulation** based on bug type keywords.

---

## WebSocket Events

Connect: `ws://localhost:8000/ws/{your_user_id}?token={access_token}`

| Event Type | Trigger |
|------------|---------|
| `CONNECTED` | On connect |
| `REPORT_SUBMITTED` | When your report is submitted with AI analysis |
| `BOUNTY_AWARDED` | When you receive a bounty payout |
