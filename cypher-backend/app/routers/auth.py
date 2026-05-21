import logging
import random
from datetime import datetime, timezone, timedelta
from typing import Optional

logger = logging.getLogger(__name__)
from fastapi import APIRouter, Depends, HTTPException, Request, Response, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr, field_validator

from app.database import get_db
from app.models.user import User, UserType, Researcher, MFAMethod
from app.models.org import Organization, Organization_Member, Org_Invitation, InvitationStatus, OrgVerifiedStatus
from app.models.finance import Wallet
from app.models.withdrawal import Currency
from app.utils.security import (
    hash_password, verify_password,
    create_access_token, create_refresh_token, decode_token,
)
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.services.auth_service import (
    get_user_by_email, generate_email_verify_token,
    generate_password_reset_token, validate_token,
    generate_totp_secret, get_totp_uri, verify_totp,
)
from app.utils.audit import write_audit
from app.dependencies import get_current_user, get_optional_user
from app.utils.phone import normalize_phone, compare_phones
from app.database import get_redis_client
from app.constants.currency import DEFAULT_CURRENCY_CODE, DEFAULT_CURRENCY_NAME, DEFAULT_CURRENCY_SYMBOL
import uuid

router = APIRouter(prefix="/auth", tags=["Auth"])

# ── Constants ─────────────────────────────────────────────────────────────────
OTP_EXPIRE_MINUTES = 5       # OTPs expire after 5 minutes
MAX_OTP_ATTEMPTS = 5         # Max failed attempts before lockout
OTP_LOCKOUT_MINUTES = 15     # Lockout duration after max attempts


# ─── Schemas ─────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    username: str
    user_type: UserType
    phone_number: Optional[str] = None
    org_name: Optional[str] = None
    invitation_code: Optional[str] = None   # hex code for joining an org
    invitation_token: Optional[str] = None  # magic link token from email
    tos_accepted: bool = False

    @field_validator("password")
    def password_strength(cls, v):
        if len(v) < 10:
            raise ValueError("Password must be at least 10 characters")
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(c.islower() for c in v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one number")
        return v

    @field_validator("username")
    def username_validation(cls, v):
        v = v.strip()
        if len(v) < 3:
            raise ValueError("Codename must be at least 3 characters")
        return v

    @field_validator("full_name")
    def name_validation(cls, v):
        if len(v.strip()) < 1:
            raise ValueError("Full identity name is required")
        return v

    @field_validator("tos_accepted")
    def must_accept_tos(cls, v):
        if not v:
            raise ValueError("You must accept the Terms of Service to register")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class MFALoginRequest(BaseModel):
    session_token: str
    otp_code: Optional[str] = None
    firebase_token: Optional[str] = None
    face_image: Optional[str] = None   # base64-encoded JPEG frame for server-side comparison


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    reset_token: str
    new_password: str

    @field_validator("new_password")
    def password_strength(cls, v):
        if len(v) < 10:
            raise ValueError("Password must be at least 10 characters")
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(c.islower() for c in v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one number")
        return v


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

    @field_validator("new_password")
    def password_strength(cls, v):
        if len(v) < 10:
            raise ValueError("Password must be at least 10 characters")
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(c.islower() for c in v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one number")
        return v


class ConfirmMFARequest(BaseModel):
    otp_code: str


class VerifyEmailRequest(BaseModel):
    token: str


class ResendVerificationRequest(BaseModel):
    email: EmailStr


class SendMFACodeRequest(BaseModel):
    session_token: str


class PhoneVerifyCheckRequest(BaseModel):
    firebase_token: str


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _set_tokens(response: Response, user_id: str) -> dict:
    session_id = str(uuid.uuid4())
    access_token = create_access_token({"sub": user_id, "session_id": session_id})
    refresh_token = create_refresh_token({"sub": user_id, "session_id": session_id})
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        samesite="lax",
        max_age=60 * 60 * 24 * 7,
    )
    try:
        redis_client = get_redis_client()
        redis_client.set(f"user:session:{user_id}", session_id, ex=60 * 60 * 24 * 7)
        redis_client.set(f"user:online:{user_id}", session_id, ex=60)
    except Exception as e:
        logger.error(f"Redis session error: {e}")
        
    return {"access_token": access_token, "token_type": "bearer", "session_id": session_id}


def _create_wallet(db: Session, user_id=None, org_id=None) -> None:
    currency = db.query(Currency).filter(Currency.currency_code == DEFAULT_CURRENCY_CODE).first()
    if not currency:
        currency = Currency(
            currency_code=DEFAULT_CURRENCY_CODE,
            name=DEFAULT_CURRENCY_NAME,
            symbol=DEFAULT_CURRENCY_SYMBOL,
        )
        db.add(currency)
        db.flush()

    wallet = Wallet(
        wallet_id=generate_uuid_bin(),
        user_id=user_id,
        organization_id=org_id,
        current_balance=0.00,
        currency_code=DEFAULT_CURRENCY_CODE,
        last_updated_at=datetime.now(timezone.utc),
        is_active=True,
    )
    db.add(wallet)
    db.flush()


def _check_otp_lockout(user: User) -> None:
    """Raise 429 if the user is currently locked out from OTP attempts."""
    if user.mfa_otp_locked_until:
        locked_until = user.mfa_otp_locked_until
        if locked_until.tzinfo is None:
            locked_until = locked_until.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) < locked_until:
            wait = int((locked_until - datetime.now(timezone.utc)).total_seconds() / 60) + 1
            raise HTTPException(429, f"Too many failed attempts. Try again in {wait} minute(s).")


def _record_failed_otp(user: User, db: Session) -> None:
    """Increment failed OTP attempt counter; lock account if limit reached."""
    user.mfa_otp_attempts = (user.mfa_otp_attempts or 0) + 1
    if user.mfa_otp_attempts >= MAX_OTP_ATTEMPTS:
        user.mfa_otp_locked_until = datetime.now(timezone.utc) + timedelta(minutes=OTP_LOCKOUT_MINUTES)
        user.mfa_otp_attempts = 0
        db.commit()
        raise HTTPException(429, f"Too many failed attempts. Account locked for {OTP_LOCKOUT_MINUTES} minutes.")
    db.commit()


def _reset_otp_attempts(user: User, db: Session) -> None:
    """Reset attempt counter after a successful verification."""
    user.mfa_otp_attempts = 0
    user.mfa_otp_locked_until = None
    db.commit()


def _generate_otp() -> str:
    return str(random.randint(100000, 999999))


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/register", status_code=201)
def register(
    body: RegisterRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(400, "Email already registered")
    if db.query(User).filter(User.username == body.username).first():
        raise HTTPException(400, "Username already taken")
    if body.phone_number:
        normalized_phone = normalize_phone(body.phone_number)
        if normalized_phone:
            if db.query(User).filter(User.phone_number == normalized_phone).first():
                raise HTTPException(400, "Phone number already registered")

    user = User(
        user_id=generate_uuid_bin(),
        email=body.email,
        password_hash=hash_password(body.password),
        full_name=body.full_name,
        username=body.username,
        phone_number=normalize_phone(body.phone_number) if body.phone_number else None,
        user_type=body.user_type,
        is_active=False,    # Must verify email before logging in
        is_verified=False,
        mfa_enabled=False,
    )
    db.add(user)
    db.flush()

    user_uuid = bin_to_uuid(user.user_id)

    if body.user_type == UserType.RESEARCHER:
        researcher = Researcher(
            researcher_id=generate_uuid_bin(),
            user_id=user.user_id,
        )
        db.add(researcher)
        _create_wallet(db, user_id=user.user_id)

    elif body.user_type == UserType.ORG_MEMBER:
        # --- Path 1: email magic link token ---
        if body.invitation_token:
            inv = (
                db.query(Org_Invitation)
                .filter(
                    Org_Invitation.token == body.invitation_token,
                    Org_Invitation.status == InvitationStatus.PENDING,
                )
                .first()
            )
            if not inv:
                raise HTTPException(400, "Invalid or expired invitation link")
            # Normalise timezone before comparison
            expires_at = inv.expires_at
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at < datetime.now(timezone.utc):
                inv.status = InvitationStatus.EXPIRED
                db.commit()
                raise HTTPException(400, "Invitation link has expired")
            # email on record must match what user registered with
            if inv.recipient_email and inv.recipient_email.lower() != body.email.lower():
                raise HTTPException(400, "This invitation link is for a different email address")
            member = Organization_Member(
                organization_id=inv.organization_id,
                user_id=user.user_id,
                is_owner=False,
                is_active=True,
            )
            db.add(member)
            inv.status = InvitationStatus.ACCEPTED

        # --- Path 2: shared hex code ---
        elif body.invitation_code:
            # Normalize to uppercase so UI CSS transform doesn't break matching
            code_lookup = body.invitation_code.strip().upper()
            inv = (
                db.query(Org_Invitation)
                .filter(
                    Org_Invitation.hex_code == code_lookup,
                    Org_Invitation.status == InvitationStatus.PENDING,
                )
                .first()
            )
            if not inv:
                raise HTTPException(400, "Invalid or expired invitation code")
            # Normalise timezone before comparison
            expires_at = inv.expires_at
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at < datetime.now(timezone.utc):
                inv.status = InvitationStatus.EXPIRED
                db.commit()
                raise HTTPException(400, "Invitation has expired")
            member = Organization_Member(
                organization_id=inv.organization_id,
                user_id=user.user_id,
                is_owner=False,
                is_active=True,
            )
            db.add(member)
            inv.status = InvitationStatus.ACCEPTED

        # --- Path 3: brand-new org ---
        elif body.org_name:
            org = Organization(
                organization_id=generate_uuid_bin(),
                owner_id=user.user_id,
                name=body.org_name,
                onboarding_completed=False,
                verified_status=OrgVerifiedStatus.PENDING,
            )
            db.add(org)
            db.flush()
            member = Organization_Member(
                organization_id=org.organization_id,
                user_id=user.user_id,
                is_owner=True,
                is_active=True,
            )
            db.add(member)
            _create_wallet(db, org_id=org.organization_id)

    db.commit()
    db.refresh(user)

    token = generate_email_verify_token(user_uuid)
    background_tasks.add_task(
        _trigger_email_task, "send_verification_email",
        user_id=user_uuid, email=body.email, token=token,
    )

    write_audit(db, action="USER_REGISTERED", user_id=user_uuid,
                target_entity="user", target_entity_id=user_uuid,
                new_payload={"email": body.email, "user_type": body.user_type,
                             "tos_accepted": True, "tos_version": "1.0"})
    db.commit()

    return {"message": "Registration successful. Please check your email to verify your account.", "user_id": user_uuid}


def _trigger_email_task(task_name: str, **kwargs):
    from app.tasks.email_tasks import (
        send_verification_email, send_password_reset_email,
        send_selection_notification, send_report_status_notification,
        send_mfa_code_email,
    )
    tasks = {
        "send_verification_email": send_verification_email,
        "send_password_reset_email": send_password_reset_email,
        "send_selection_notification": send_selection_notification,
        "send_report_status_notification": send_report_status_notification,
        "send_mfa_code_email": send_mfa_code_email,
    }
    if task_name in tasks:
        tasks[task_name].delay(**kwargs)


@router.post("/resend-verification")
def resend_verification(
    body: ResendVerificationRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Resend the email verification link. Safe — always returns 200 to prevent enumeration."""
    user = get_user_by_email(db, body.email)
    if user and not user.is_verified:
        user_uuid = bin_to_uuid(user.user_id)
        token = generate_email_verify_token(user_uuid)
        background_tasks.add_task(
            _trigger_email_task, "send_verification_email",
            user_id=user_uuid, email=body.email, token=token,
        )
    return {"message": "If that email is registered and unverified, a new verification link has been sent."}


@router.post("/verify-email")
def verify_email(body: VerifyEmailRequest, db: Session = Depends(get_db)):
    user_id = validate_token(body.token, "email_verify")
    if not user_id:
        raise HTTPException(400, "Invalid or expired verification token")

    user = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
    if not user:
        raise HTTPException(404, "User not found")

    user.is_active = True
    user.is_verified = True
    db.commit()
    return {"message": "Email verified successfully. You can now log in."}


@router.post("/login")
def login(body: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user = get_user_by_email(db, body.email)
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password")
    if user.deleted_at is not None:
        raise HTTPException(403, "Account has been deactivated")
    if not user.is_verified:
        raise HTTPException(403, "Please verify your email before logging in. Check your inbox for the verification link.")
    if not user.is_active:
        raise HTTPException(403, "Account is inactive. Please contact support.")

    user.last_login = datetime.now(timezone.utc)
    db.commit()

    user_uuid = bin_to_uuid(user.user_id)

    if user.mfa_enabled and (user.totp_secret or user.mfa_method in (MFAMethod.EMAIL, MFAMethod.SMS, MFAMethod.FACE_ID)):
        session_token = create_access_token({"sub": user_uuid, "mfa_pending": True})
        return {
            "mfa_required": True,
            "session_token": session_token,
            "mfa_method": (user.mfa_method or MFAMethod.TOTP).value,
            "phone_number": user.phone_number if user.mfa_method == MFAMethod.SMS else None,
        }

    return _set_tokens(response, user_uuid)


@router.post("/login/2fa")
def login_2fa(body: MFALoginRequest, response: Response, db: Session = Depends(get_db)):
    try:
        payload = decode_token(body.session_token)
        if not payload.get("mfa_pending"):
            raise HTTPException(401, "Invalid session token")
        user_id = payload.get("sub")
    except Exception:
        raise HTTPException(401, "Invalid session token")

    user = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
    if not user or not user.mfa_enabled:
        raise HTTPException(401, "MFA not configured")

    _check_otp_lockout(user)

    method = user.mfa_method or MFAMethod.TOTP

    if method == MFAMethod.TOTP:
        if not user.totp_secret:
            raise HTTPException(401, "TOTP not configured")
        if not verify_totp(user.totp_secret, body.otp_code):
            _record_failed_otp(user, db)
            raise HTTPException(401, "Invalid OTP code")

    elif method == MFAMethod.SMS:
        if not body.firebase_token:
            raise HTTPException(401, "Firebase phone token required")
        from app.services.firebase_service import verify_firebase_phone_token
        verified_phone = verify_firebase_phone_token(body.firebase_token)
        if not verified_phone or not compare_phones(verified_phone, user.phone_number):
            _record_failed_otp(user, db)
            raise HTTPException(401, "Invalid or expired phone verification")

    elif method == MFAMethod.FACE_ID:
        if not body.face_image:
            _record_failed_otp(user, db)
            raise HTTPException(401, "Face image required for Face ID verification")

        from app.models.kyc import KYCVerificationReport, KYCStatus
        from app.services.face_service import compare_faces
        import base64 as _b64, os as _os, tempfile as _tmp

        kyc_report = (
            db.query(KYCVerificationReport)
            .filter(
                KYCVerificationReport.user_id == user.user_id,
                KYCVerificationReport.overall_status == KYCStatus.APPROVED,
                KYCVerificationReport.selfie_path.isnot(None),
            )
            .order_by(KYCVerificationReport.submitted_at.desc())
            .first()
        )
        if not kyc_report or not kyc_report.selfie_path:
            raise HTTPException(500, "No reference selfie on file — please re-submit KYC")

        try:
            img_bytes = _b64.b64decode(body.face_image)
        except Exception:
            raise HTTPException(400, "Invalid face image data")

        tmp_fd, tmp_path = _tmp.mkstemp(suffix='.jpg')
        try:
            _os.write(tmp_fd, img_bytes)
            _os.close(tmp_fd)
            try:
                score = compare_faces(kyc_report.selfie_path, tmp_path)
            except RuntimeError as exc:
                raise HTTPException(503, f"Face recognition service unavailable: {exc}")
            except Exception as exc:
                raise HTTPException(500, f"Face comparison failed: {exc}")
        finally:
            try:
                _os.unlink(tmp_path)
            except Exception:
                pass

        FACE_MFA_THRESHOLD = 60.0
        if score < FACE_MFA_THRESHOLD:
            _record_failed_otp(user, db)
            raise HTTPException(401, "Face not recognized. Please try again or use a different login method.")

    else:  # EMAIL
        if not user.email_otp_code or not user.email_otp_expires_at:
            raise HTTPException(401, "No OTP code pending — request a new code first")
        exp = user.email_otp_expires_at
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > exp:
            raise HTTPException(401, "OTP code has expired")
        if user.email_otp_code != body.otp_code:
            _record_failed_otp(user, db)
            raise HTTPException(401, "Invalid OTP code")
        user.email_otp_code = None
        user.email_otp_expires_at = None
        db.commit()

    _reset_otp_attempts(user, db)
    return _set_tokens(response, user_id)


@router.post("/refresh")
def refresh_token(request: Request, db: Session = Depends(get_db)):
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(401, "No refresh token provided")
    try:
        payload = decode_token(refresh_token)
        if payload.get("type") != "refresh":
            raise HTTPException(401, "Invalid token type")
        user_id = payload.get("sub")
        session_id = payload.get("session_id")
        
        if session_id:
            try:
                redis_client = get_redis_client()
                stored_session = redis_client.get(f"user:session:{user_id}")
                if stored_session and stored_session != session_id:
                    raise HTTPException(401, "Session expired")
            except Exception:
                pass
                
    except Exception:
        raise HTTPException(401, "Invalid or expired refresh token")

    user = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
    if not user or not user.is_active:
        raise HTTPException(401, "User not found or inactive")

    access_token = create_access_token({"sub": user_id, "session_id": session_id})
    return {"access_token": access_token, "token_type": "bearer", "session_id": session_id}


@router.post("/logout")
def logout(response: Response, current_user: Optional[User] = Depends(get_optional_user)):
    response.delete_cookie("refresh_token")
    if current_user:
        try:
            redis_client = get_redis_client()
            user_id = bin_to_uuid(current_user.user_id)
            redis_client.delete(f"user:online:{user_id}")
            redis_client.delete(f"user:session:{user_id}")
        except Exception as e:
            logger.error(f"Redis logout error: {e}")
    return {"message": "Logged out successfully"}


@router.post("/heartbeat")
def heartbeat(current_user: User = Depends(get_current_user)):
    try:
        redis_client = get_redis_client()
        user_id = bin_to_uuid(current_user.user_id)
        session_id = redis_client.get(f"user:session:{user_id}")
        if session_id:
            redis_client.set(f"user:session:{user_id}", session_id, ex=60 * 60 * 24 * 7)
            redis_client.set(f"user:online:{user_id}", session_id, ex=60)
    except Exception as e:
        logger.error(f"Redis heartbeat error: {e}")
    return {"status": "ok"}


@router.post("/session-end")
def session_end(current_user: Optional[User] = Depends(get_optional_user)):
    """Tab-close cleanup: clears session and online status but keeps refresh_token cookie intact."""
    if current_user:
        try:
            redis_client = get_redis_client()
            user_id = bin_to_uuid(current_user.user_id)
            redis_client.delete(f"user:session:{user_id}")
            redis_client.delete(f"user:online:{user_id}")
        except Exception as e:
            logger.error(f"Redis session-end error: {e}")
    return {"message": "Session ended"}


@router.post("/forgot-password")
def forgot_password(
    body: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    user = get_user_by_email(db, body.email)
    if not user:
        return {"message": "If that email exists, a reset link has been sent."}

    user_uuid = bin_to_uuid(user.user_id)
    token = generate_password_reset_token(user_uuid)
    background_tasks.add_task(
        _trigger_email_task, "send_password_reset_email",
        email=body.email, token=token,
    )
    return {"message": "If that email exists, a reset link has been sent."}


@router.post("/reset-password")
def reset_password(body: ResetPasswordRequest, db: Session = Depends(get_db)):
    user_id = validate_token(body.reset_token, "password_reset")
    if not user_id:
        raise HTTPException(400, "Invalid or expired reset token")

    user = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
    if not user:
        raise HTTPException(404, "User not found")

    user.password_hash = hash_password(body.new_password)
    user.updated_at = datetime.now(timezone.utc)
    db.commit()

    write_audit(db, action="PASSWORD_RESET", user_id=user_id,
                target_entity="user", target_entity_id=user_id)
    db.commit()
    return {"message": "Password updated successfully"}


@router.post("/change-password")
def change_password(
    body: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Change password — requires the current password to be provided and verified."""
    if not verify_password(body.current_password, current_user.password_hash):
        raise HTTPException(400, "Current password is incorrect")

    current_user.password_hash = hash_password(body.new_password)
    current_user.updated_at = datetime.now(timezone.utc)
    db.commit()

    user_uuid = bin_to_uuid(current_user.user_id)
    write_audit(db, action="PASSWORD_CHANGED", user_id=user_uuid,
                target_entity="user", target_entity_id=user_uuid)
    db.commit()
    return {"message": "Password changed successfully"}


# ─── MFA Endpoints ────────────────────────────────────────────────────────────

@router.post("/enable-mfa")
def enable_mfa(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.mfa_enabled:
        raise HTTPException(400, "MFA is already enabled")

    secret = generate_totp_secret()
    totp_uri = get_totp_uri(secret, current_user.username)
    current_user.totp_secret = secret
    db.commit()

    try:
        import qrcode, io, base64 as _b64
        img = qrcode.make(totp_uri)
        buf = io.BytesIO()
        img.save(buf)
        qr_b64 = _b64.b64encode(buf.getvalue()).decode()
    except Exception:
        qr_b64 = None

    return {"totp_uri": totp_uri, "secret": secret, "qr_code_base64": qr_b64}


@router.post("/confirm-mfa")
def confirm_mfa(
    body: ConfirmMFARequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.totp_secret:
        raise HTTPException(400, "Run /auth/enable-mfa first to get a TOTP secret")
    if not verify_totp(current_user.totp_secret, body.otp_code):
        raise HTTPException(400, "Invalid OTP code")

    current_user.mfa_enabled = True
    current_user.mfa_method = MFAMethod.TOTP
    db.commit()

    write_audit(db, action="MFA_ENABLED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="user", target_entity_id=bin_to_uuid(current_user.user_id))
    db.commit()
    return {"message": "Authenticator app 2FA enabled successfully"}


@router.post("/enable-mfa/email")
def enable_mfa_email(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    current_user.mfa_method = MFAMethod.EMAIL
    current_user.mfa_enabled = True
    db.commit()
    write_audit(db, action="MFA_METHOD_EMAIL", user_id=bin_to_uuid(current_user.user_id),
                target_entity="user", target_entity_id=bin_to_uuid(current_user.user_id))
    db.commit()
    return {"message": "Email OTP 2FA enabled"}


@router.post("/enable-mfa/sms")
def enable_mfa_sms(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.phone_number:
        raise HTTPException(400, "Add a phone number to your profile before enabling SMS 2FA.")
    if not current_user.phone_verified:
        raise HTTPException(400, "Verify your phone number before enabling SMS 2FA.")
    current_user.mfa_method = MFAMethod.SMS
    current_user.mfa_enabled = True
    db.commit()
    write_audit(db, action="MFA_METHOD_SMS", user_id=bin_to_uuid(current_user.user_id),
                target_entity="user", target_entity_id=bin_to_uuid(current_user.user_id))
    db.commit()
    return {"message": "SMS OTP 2FA enabled"}


@router.post("/disable-mfa")
def disable_mfa(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Disable two-factor authentication entirely."""
    if not current_user.mfa_enabled:
        raise HTTPException(400, "MFA is not currently enabled")

    current_user.mfa_enabled = False
    current_user.mfa_method = None
    current_user.totp_secret = None
    current_user.email_otp_code = None
    current_user.email_otp_expires_at = None
    db.commit()

    write_audit(db, action="MFA_DISABLED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="user", target_entity_id=bin_to_uuid(current_user.user_id))
    db.commit()
    return {"message": "Two-factor authentication disabled"}


@router.post("/send-mfa-code")
def send_mfa_code(
    body: SendMFACodeRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Send an OTP via email for email MFA, or return Firebase metadata for SMS MFA."""
    try:
        payload = decode_token(body.session_token)
        if not payload.get("mfa_pending"):
            raise HTTPException(401, "Invalid session token")
        user_id = payload.get("sub")
    except Exception:
        raise HTTPException(401, "Invalid session token")

    user = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
    if not user:
        raise HTTPException(404, "User not found")

    method = user.mfa_method or MFAMethod.TOTP
    if method == MFAMethod.TOTP:
        raise HTTPException(400, "Use your authenticator app for TOTP — no code to send")

    if method == MFAMethod.SMS:
        # Phone OTP is sent client-side via Firebase Phone Auth — nothing to do here
        return {"message": "firebase", "phone_number": user.phone_number}

    else:  # EMAIL
        otp_code = _generate_otp()
        user.email_otp_code = otp_code
        user.email_otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=OTP_EXPIRE_MINUTES)
        db.commit()
        try:
            background_tasks.add_task(
                _trigger_email_task, "send_mfa_code_email",
                email=user.email, otp_code=otp_code
            )
        except Exception as e:
            logger.error(f"send_mfa_code email error: {e}")
            raise HTTPException(503, "Could not send verification code. Please try again.")
        return {"message": "Code sent via email"}


# ─── Phone Verification ───────────────────────────────────────────────────────

@router.post("/phone-verify/send")
def phone_verify_send(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Phone verification is handled client-side via Firebase Phone Auth."""
    if not current_user.phone_number:
        raise HTTPException(400, "No phone number on your profile. Add one in Settings first.")
    return {"method": "firebase", "phone_number": current_user.phone_number}


@router.post("/phone-verify/check")
def phone_verify_check(
    body: PhoneVerifyCheckRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Verify phone via Firebase ID token and mark phone_verified = True."""
    if not current_user.phone_number:
        raise HTTPException(400, "No phone number on your profile.")

    from app.services.firebase_service import verify_firebase_phone_token
    verified_phone = verify_firebase_phone_token(body.firebase_token)
    if not verified_phone or not compare_phones(verified_phone, current_user.phone_number):
        raise HTTPException(400, "Invalid or expired phone verification")

    current_user.phone_verified = True
    db.commit()

    write_audit(db, action="PHONE_VERIFIED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="user", target_entity_id=bin_to_uuid(current_user.user_id))
    db.commit()
    return {"message": "Phone number verified successfully"}


# ─── Face ID MFA Endpoints ────────────────────────────────────────────────────

@router.post("/enable-mfa/face")
def enable_mfa_face(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Enable Face ID 2FA. Requires an approved KYC selfie on file.
    The stored KYC selfie is used as the reference image for all future logins.
    """
    from app.models.kyc import KYCVerificationReport, KYCStatus

    if not current_user.is_verified:
        raise HTTPException(
            400,
            "Identity verification (KYC) must be approved before enabling Face ID 2FA. "
            "Complete your KYC verification in Settings first.",
        )

    # Confirm an approved KYC report with a selfie exists
    kyc_report = (
        db.query(KYCVerificationReport)
        .filter(
            KYCVerificationReport.user_id == current_user.user_id,
            KYCVerificationReport.overall_status == KYCStatus.APPROVED,
            KYCVerificationReport.selfie_path.isnot(None),
        )
        .order_by(KYCVerificationReport.submitted_at.desc())
        .first()
    )
    if not kyc_report:
        raise HTTPException(
            400,
            "No approved KYC selfie found. Complete identity verification first.",
        )

    current_user.mfa_method = MFAMethod.FACE_ID
    current_user.mfa_enabled = True
    db.commit()

    write_audit(
        db,
        action="MFA_METHOD_FACE_ID",
        user_id=bin_to_uuid(current_user.user_id),
        target_entity="user",
        target_entity_id=bin_to_uuid(current_user.user_id),
    )
    db.commit()
    return {"message": "Face ID 2FA enabled successfully"}


@router.get("/face-mfa/selfie")
def get_face_mfa_selfie(
    session_token: str,
    db: Session = Depends(get_db),
):
    """
    Return the user's KYC selfie as base64 for in-browser face comparison.
    Protected by the MFA session token (issued during login for users with FACE_ID method).
    Only callable while a valid mfa_pending session token exists.
    """
    try:
        payload = decode_token(session_token)
        if not payload.get("mfa_pending"):
            raise HTTPException(401, "Invalid session token")
        user_id = payload.get("sub")
    except Exception:
        raise HTTPException(401, "Invalid or expired session token")

    user = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
    if not user or user.mfa_method != MFAMethod.FACE_ID:
        raise HTTPException(403, "Face ID not configured for this account")

    from app.models.kyc import KYCVerificationReport, KYCStatus
    import base64, os

    kyc_report = (
        db.query(KYCVerificationReport)
        .filter(
            KYCVerificationReport.user_id == user.user_id,
            KYCVerificationReport.overall_status == KYCStatus.APPROVED,
            KYCVerificationReport.selfie_path.isnot(None),
        )
        .order_by(KYCVerificationReport.submitted_at.desc())
        .first()
    )
    if not kyc_report or not kyc_report.selfie_path:
        raise HTTPException(404, "KYC selfie not found")

    try:
        with open(kyc_report.selfie_path, "rb") as f:
            b64 = base64.b64encode(f.read()).decode()
        return {"selfie_b64": b64}
    except FileNotFoundError:
        raise HTTPException(404, "Selfie file not found on server")

