# SECURITY.md — Cypher Bug Bounty Platform

## Document Metadata
- **Type:** Architecture & System
- **Tags:** `documentation`, `security`, `cypher`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](README.md), [CONTEXT](CONTEXT.md), [ARCHITECTURE](ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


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

Five supported methods — user-selectable via `user.mfa_method`:

| Method | Delivery | Library |
|---|---|---|
| `TOTP` | Authenticator app (Google Auth, Authy) | `pyotp` |
| `EMAIL` | OTP to registered email | Internal email service |
| `SMS` | Phone number verification via Firebase phone auth | `firebase-admin` |
| `WHATSAPP` | Enum value present; enabling via API is disabled (returns HTTP 400 — use SMS instead) | — |
| `FACE_ID` | Biometric face comparison against stored KYC selfie | `onnxruntime` (YuNet + SFace) |

**OTP expiry:** 5 minutes for EMAIL (`OTP_EXPIRE_MINUTES = 5`); Firebase phone tokens have their own TTL.

**Phone verification requirement:** A user's phone number must be verified (`user.phone_verified = true`) before SMS MFA can be enabled. See [Firebase Phone Verification](#firebase-phone-verification) below.

**Login flow with MFA:**
1. `POST /auth/login` — validates password, returns `session_token` (`mfa_pending: true`)
2. `POST /auth/login/2fa` — validates credential against session token; on success returns access + refresh tokens

**Lockout logic** (`app/routers/auth.py`):
- `MAX_OTP_ATTEMPTS = 5` — failed verifications before lockout
- `OTP_LOCKOUT_MINUTES = 15` — cooldown duration
- After 5 failures: `user.mfa_otp_locked_until` is set; subsequent attempts receive HTTP 429
- Successful verification calls `_reset_otp_attempts()` which clears the counter and lockout timestamp

### Firebase Phone Auth (SMS MFA login)

Used during login for users whose `mfa_method` is `SMS` or `WHATSAPP`.

1. `POST /auth/send-mfa-code` — returns `{"message": "firebase", "phone_number": "..."}` for phone methods
2. Client completes phone verification via Firebase SDK and receives a Firebase ID token
3. `POST /auth/login/2fa` — submits `{firebase_token}` — backend validates via `firebase_service.verify_firebase_phone_token()` and issues access + refresh tokens

**Implementation:** `app/services/firebase_service.py`  
**Config key:** `FIREBASE_SERVICE_ACCOUNT_JSON` — JSON string of the Firebase service account credentials. If not set, Firebase verification is skipped and the function returns `None` (phone MFA will always fail gracefully in that state).

### Firebase Phone Verification

Before SMS MFA can be enabled, the user's phone number must be confirmed as reachable. This is a two-step flow distinct from the MFA login flow above:

1. `POST /auth/phone-verify/send` — requires a valid access token. Checks that the user has a phone number on their profile and returns `{"method": "firebase", "phone_number": "..."}`. The client then initiates the Firebase Phone Auth challenge (sends the OTP SMS) entirely client-side via the Firebase SDK.
2. `POST /auth/phone-verify/check` — requires a valid access token. Body: `{firebase_token: "<Firebase ID token>"}`. The backend calls `firebase_service.verify_firebase_phone_token()` to extract the phone number from the token, then `compare_phones()` to confirm it matches `user.phone_number`. On success, sets `user.phone_verified = True` and writes a `PHONE_VERIFIED` audit event.

After verification, the user may call `POST /auth/enable-mfa/sms` to activate SMS 2FA.

**Implementation:** `app/routers/auth.py` (`phone_verify_send`, `phone_verify_check`)  
**Service:** `app/services/firebase_service.py` (`verify_firebase_phone_token`)

### Face ID MFA

Face ID is a biometric second factor available exclusively to researchers with an approved KYC submission.

**Enabling Face ID:**

`POST /auth/enable-mfa/face` — requires a valid access token. Checks:
1. `user.is_verified = True` (email verified)
2. An approved `KYCVerificationReport` record exists for the user with a non-null `selfie_path`

On success: sets `user.mfa_method = FACE_ID`, `user.mfa_enabled = True`, and writes a `MFA_METHOD_FACE_ID` audit event. The stored KYC selfie becomes the permanent reference image for all future Face ID logins.

**Login with Face ID:**

1. `POST /auth/login` — returns `session_token` (`mfa_pending: true`) and `mfa_method: "FACE_ID"`
2. (Optional) `GET /auth/face-mfa/selfie?session_token=<token>` — returns the user's stored KYC selfie as a base64 string (`{selfie_b64: "..."}`). Protected by the MFA session token. Intended for client-side display to guide the user into frame; the actual comparison is always server-side.
3. `POST /auth/login/2fa` — body: `{session_token, face_image: "<base64 JPEG>"}`. The backend:
   - Decodes the base64 image into a temporary file
   - Calls `face_service.compare_faces(kyc_selfie_path, tmp_path)` → returns a score 0–100
   - Deletes the temporary file immediately after comparison
   - Rejects with HTTP 401 if `score < FACE_MFA_THRESHOLD` (60.0)

**Face recognition engine** (`app/services/face_service.py`):
- **Detector:** YuNet (anchor-free, `yunet.onnx` — 228 KB, OpenCV Zoo)
- **Recognizer:** SFace INT8 (`sface.onnx` — 9.5 MB, OpenCV Zoo)
- **Runtime:** `onnxruntime` (CPU only, 2 threads)
- **Alignment:** Umeyama similarity transform to canonical 112×112 ArcFace layout using 5 facial landmarks
- **Score:** Cosine similarity of L2-normalised 128-d embeddings, scaled to 0–100

| Score range | Interpretation |
|---|---|
| 65–98 | Same person (typical match) |
| 0–45 | Different person |
| 60 | MFA acceptance threshold (`FACE_MFA_THRESHOLD` in `auth.py`) |

**Threshold note:** `FACE_MFA_THRESHOLD = 60.0` (hardcoded in `app/routers/auth.py`) is intentionally lower than `KYC_FACE_MATCH_THRESHOLD = 85.0` (`config.py`) — KYC requires a stricter match during identity onboarding; MFA allows for natural variation in live selfies captured at login time.

**Model files:** `app/services/face_models/yunet.onnx`, `app/services/face_models/sface.onnx` — must be present for Face ID to function. If models are missing, `compare_faces()` raises `RuntimeError` and the endpoint returns HTTP 503.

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
| Auth | `USER_REGISTERED`, `PASSWORD_RESET`, `PASSWORD_CHANGED`, `MFA_ENABLED`, `MFA_DISABLED`, `MFA_METHOD_EMAIL/SMS/WHATSAPP/FACE_ID`, `PHONE_VERIFY_SENT`, `PHONE_VERIFIED` |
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
**Face match threshold:** `KYC_FACE_MATCH_THRESHOLD = 85.0` (minimum confidence to pass automated check; configurable via `.env`)  
**Storage:** Images stored under `uploads/kyc/{user_id}/` — not publicly accessible without a direct URL  
**Pipeline:** OCR + face match run asynchronously via Celery; result moves to `PENDING_ADMIN_REVIEW` for human review before approval  
**Toggle:** `KYC_ENABLE_REAL_OCR = false` by default — set to `true` to use EasyOCR extraction in production.

Note: the KYC face match threshold (85.0) is intentionally stricter than the Face ID MFA threshold (60.0). See [Face ID MFA](#face-id-mfa) for the distinction.

---

## 10. VPN Session Security

VPN access supports two modes:
- **Org-managed**: encrypted credential upload/reveal/download via `/vpn/credentials*`
- **Cypher-managed**: generated credentials and optional wg-easy peer config

Session monitoring infrastructure is in place:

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

*Last updated: 2026-05-09*
