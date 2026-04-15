# SECURITY.md — Cypher Bug Bounty Platform

> Security implementation reference. Describes how authentication, authorization, encryption, and audit controls are implemented in this codebase.

---

## 1. Authentication

### JWT Tokens
**Algorithm:** HS256 (`settings.ALGORITHM`)  
**Secret:** `settings.SECRET_KEY` — must be overridden in `.env` with a 64+ character random string.  
**Implementation:** `app/utils/security.py`

| Token type | Expiry | Payload |
|---|---|---|
| Access token | 30 min (`ACCESS_TOKEN_EXPIRE_MINUTES`) | `{sub: user_id, exp: timestamp, type: "access"}` |
| Refresh token | 7 days (`REFRESH_TOKEN_EXPIRE_DAYS`) | `{sub: user_id, exp: timestamp, type: "refresh"}` |
| Email verify | 24 hours | `{sub: user_id, exp: timestamp, type: "email_verify"}` |
| Password reset | 1 hour | `{sub: user_id, exp: timestamp, type: "password_reset"}` |
| MFA session | 5 min | `{sub: user_id, mfa_pending: true, exp: timestamp}` |

**Functions:**
- `create_access_token(data, expires_delta?)` → signed JWT string
- `create_refresh_token(data)` → signed JWT string
- `decode_token(token)` → payload dict or raises 401

**Refresh token cookie** (set on login, cleared on logout):
```python
response.set_cookie(
    key="refresh_token",
    value=refresh_token,
    httponly=True,        # prevents JS access (XSS protection)
    samesite="lax",       # CSRF protection
    max_age=60 * 60 * 24 * 7,
)
```

---

## 2. Password Security

**Library:** `passlib` with bcrypt  
**Rounds:** 12 (`CryptContext(schemes=["bcrypt"], bcrypt__rounds=12)`)  
**Functions:** `hash_password(plain)`, `verify_password(plain, hashed)` in `app/utils/security.py`

Passwords are never stored in plaintext. `verify_password` uses constant-time comparison to prevent timing attacks.

---

## 3. Multi-Factor Authentication

Four supported methods — user-selectable via `user.mfa_method`:

| Method | Delivery | Library |
|---|---|---|
| `TOTP` | Authenticator app (Google Auth, Authy) | `pyotp` |
| `EMAIL` | OTP to registered email | Internal email service |
| `SMS` | Phone number verification via Firebase phone auth | `firebase-admin` |
| `WHATSAPP` | Phone number verification via Firebase phone auth | `firebase-admin` |

**OTP expiry:** 5 minutes for EMAIL (`OTP_EXPIRE_MINUTES = 5`); Firebase phone tokens have their own TTL.

**Phone verification requirement:** A user's phone number must be verified (`user.phone_verified = true`) before SMS or WhatsApp MFA can be enabled. The verification flow uses Firebase: the client initiates verification via the Firebase SDK, then submits the resulting ID token to `POST /auth/phone-verify/check` to mark the phone as verified server-side.

**Firebase phone auth flow (SMS/WhatsApp MFA login):**
1. `POST /auth/send-mfa-code` — returns `{"message": "firebase", "phone_number": "..."}` for phone methods
2. Client completes phone verification via Firebase SDK and receives a Firebase ID token
3. `POST /auth/login/2fa` — submits `{firebase_token}` — backend validates via `firebase_service.verify_firebase_phone_token()` and issues access+refresh tokens

**Implementation:** `app/services/firebase_service.py`  
**Config key:** `FIREBASE_SERVICE_ACCOUNT_JSON` — JSON string of the Firebase service account credentials

**Lockout logic** (`app/routers/auth.py`):
- `MAX_OTP_ATTEMPTS = 5` — failed verifications before lockout
- `OTP_LOCKOUT_MINUTES = 15` — cooldown duration
- After 5 failures: `user.mfa_otp_locked_until` is set; subsequent attempts receive HTTP 429
- Successful verification calls `_reset_otp_attempts()` which clears the counter and lockout timestamp

**Login flow with MFA:**
1. `POST /auth/login` — validates password, returns `session_token` (`mfa_pending: true`)
2. `POST /auth/login/2fa` — validates OTP against session token; on success returns access + refresh tokens

---

## 4. Role-Based Access Control

**Implementation:** `app/dependencies.py`

```python
# Require any authenticated user
current_user: User = Depends(get_current_user)

# Require specific role(s)
current_user: User = require_role(UserType.ADMIN)
current_user: User = require_role(UserType.RESEARCHER, UserType.STAFF)

# Optional auth (public endpoints)
current_user: Optional[User] = Depends(get_optional_user)
```

`get_current_user` validates the JWT, checks `user.is_active = True` and `user.deleted_at = None`, and raises HTTP 401 if any check fails.

**Two-layer RBAC:**
1. `user.user_type` — broad role: `RESEARCHER`, `ORG_MEMBER`, `STAFF`, `ADMIN`
2. Sub-role columns: `staff.staff_type` (TRIAGE/SUPPORT/MODERATOR), `admin.admin_level` (SUPER_ADMIN/ADMIN/MODERATOR)

Route-level guards check `user_type`; business logic checks sub-roles for fine-grained control.

---

## 5. Audit Logging

**Function:** `write_audit()` in `app/utils/audit.py`  
**Table:** `audit_log` (append-only; never modified after insert)

```python
write_audit(
    db, action, user_id=None, target_entity=None, target_entity_id=None,
    old_payload=None, new_payload=None, ip_address=None, user_agent=None
)
```

**Audited action types (26+):**

| Category | Actions |
|---|---|
| Auth | `USER_REGISTERED`, `PASSWORD_RESET`, `PASSWORD_CHANGED`, `MFA_ENABLED`, `MFA_DISABLED`, `MFA_METHOD_EMAIL/SMS/WHATSAPP`, `PHONE_VERIFY_SENT`, `PHONE_VERIFIED` |
| Organization | `ORG_CREATED`, `ORG_ONBOARDING_COMPLETED`, `ORG_DOC_SUBMITTED` |
| Program | `PROGRAM_CREATED`, `PROGRAM_UPDATED`, `PROGRAM_STATUS_CHANGED` |
| Application | `APPLICATION_SUBMITTED`, `APPLICATION_SELECTED`, `APPLICATION_ACCEPTED_BY_RESEARCHER`, `SELECTION_CANCELLED`, `RESEARCHER_DIRECTLY_INVITED` |
| Reports | `REPORT_SUBMITTED`, `ORG_ACCEPT_REPORT`, `ORG_REJECT_REPORT` |
| Finance | `WITHDRAWAL_REQUESTED`, `ESCROW_FUNDS_HELD`, `ESCROW_CANCELLED_BY_ORG`, `DOWN_PAYMENT_CREATED`, `FINAL_PAYMENT_COMPLETED` |
| Other | `NDA_SIGNED`, `DISPUTE_RESOLVED`, `PROFILE_UPDATED`, `TRIAGE_*` |

Each log row captures: `user_id`, `action`, `target_entity`, `target_entity_id`, `old_payload` (JSON), `new_payload` (JSON), `ip_address`, `user_agent`, `timestamp`.

---

## 6. Sensitive Fields

The following fields are marked for AES-256 encryption using the `cryptography` library. **Encryption is not yet implemented in application code** — it is planned before production deployment.

| Model | Field | Sensitivity |
|---|---|---|
| `Withdrawal` | `account_details` | Bank account / mobile wallet credentials |
| `Vulnerability_Report` | `account_details` | Test account credentials submitted with bug report |
| `Researcher` | `id_number` | National ID / passport number |
| `Organization` | `registration_number` | Business registration number |

Until encryption is implemented, these fields must not be exposed in API responses and should be treated as restricted in any database access.

---

## 7. File Upload Security

**Max size:** 10 MB (`MAX_UPLOAD_SIZE_MB`); 5 MB for profile pictures  
**Storage:** Files are renamed with UUIDs before writing to prevent path traversal attacks  
**MIME validation:** Whitelist enforced per endpoint via `python-magic`

| Endpoint | Allowed MIME types |
|---|---|
| `/users/me/documents` | `image/jpeg`, `image/png`, `application/pdf` |
| `/users/me/profile-picture` | `image/jpeg`, `image/png`, `image/webp` |
| `/users/me/certifications/upload` | `image/jpeg`, `image/png`, `image/webp`, `application/pdf` |
| `/reports/{id}/attachments` | `image/png`, `image/jpeg`, `image/gif`, `application/pdf` |
| `/organizations/{id}/verify-documents` | `application/pdf`, `image/jpeg`, `image/png`, `image/webp` |

**Upload subdirectories:**
```
uploads/
  documents/        ← org KYC docs, signed NDAs
  attachments/      ← report screenshots and proof-of-concept files
  profile_pics/     ← researcher/org profile pictures
  certificates/     ← researcher certification files
  kyc/              ← researcher identity images (id_front, id_back, selfie)
  org_docs/         ← organization verification documents
```

---

## 8. CORS

**Configuration:** `app/main.py`

```python
allow_origins=[
    settings.FRONTEND_URL,           # set via FRONTEND_URL env var
    settings.FRONTEND_URL.rstrip("/"),
    "https://www.cypherplatfrom.me", # production frontend
    "https://cypherplatfrom.me",     # production frontend (apex)
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]
allow_credentials=True
allow_methods=["*"]
allow_headers=["*"]
```

The production domain `cypherplatfrom.me` is hardcoded. `FRONTEND_URL` on Railway should be set to `https://cypherplatfrom.me`. The `localhost` origins are only reachable from a local network and do not present a meaningful CORS security risk in production.

---

## 9. KYC Security

**Rate limiting:** `KYC_MAX_SUBMISSIONS_PER_DAY = 3` per user per UTC day  
**Face match threshold:** `KYC_FACE_MATCH_THRESHOLD = 85.0` (minimum confidence to pass automated check)  
**Storage:** Images stored under `uploads/kyc/{user_id}/` — not publicly accessible without a direct URL  
**Pipeline:** OCR + face match run asynchronously via Celery; result moves to `PENDING_ADMIN_REVIEW` for human review before approval  
**Toggle:** `KYC_ENABLE_REAL_OCR = false` by default — set to `true` to use EasyOCR instead of mock data

---

## 10. VPN Session Security

VPN credentials are currently **mock-generated** by `vpn_service.py`. Session monitoring infrastructure is in place:

**Session logging** (`vpn_session_log` table):
- Tracks `source_ip`, `assigned_vpn_ip`, `connected_at`, `disconnected_at`, `bytes_transferred`
- `anomaly_flags` (JSON) — list of triggered anomaly rules
- `mfa_verified` — MFA confirmation required before session is trusted
- `compliance_status` — Allow / Quarantine / Block from device posture check

**Device compliance** (`vpn_device_compliance` table):
- Posture checks: antivirus up-to-date, OS patched, disk encryption, firewall active
- `failed_checks` (JSON), `remediation` (Allow/Quarantine/Block)

**Anomaly thresholds** (`config.py`):
| Setting | Default | Meaning |
|---|---|---|
| `VPN_BUSINESS_HOURS_START` | `8` | 08:00 UTC — outside-hours flag |
| `VPN_BUSINESS_HOURS_END` | `20` | 20:00 UTC |
| `VPN_HIGH_TRANSFER_BYTES` | `1_073_741_824` | 1 GB — high-transfer anomaly flag |

---

## 11. Security Checklist

When adding features, verify:

- [ ] Protected routes use `get_current_user` or `require_role()` — no unguarded sensitive endpoints
- [ ] Business logic is in the service layer — routers do not make auth decisions
- [ ] Sensitive mutations are audit-logged via `write_audit()`
- [ ] File uploads validate MIME type and size before writing to disk
- [ ] No secrets, API keys, or credentials are hardcoded — all go in `.env`
- [ ] Plaintext passwords, OTP codes, and account credentials are never stored unencrypted
- [ ] `.env` is git-ignored and never committed
- [ ] JWT token type is validated (`type == "access"`) before trusting a token

---

## Related

- [ARCHITECTURE.md](ARCHITECTURE.md) — auth flow and system design
- [CONVENTIONS.md](CONVENTIONS.md) — always/never rules for developers
- [DATABASE.md](DATABASE.md) — audit_log and sensitive field schemas

---

*Last updated: 2026-04-15 — auto-generated by md-sync.*
