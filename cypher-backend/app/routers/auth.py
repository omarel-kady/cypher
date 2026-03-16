import logging
from datetime import datetime, timezone
from typing import Optional

logger = logging.getLogger(__name__)
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr, field_validator

from app.database import get_db
from app.models.user import User, UserType, Researcher, Staff, Admin, MFAMethod
from app.models.org import Organization, Organization_Member, Org_Invitation, InvitationStatus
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
from app.dependencies import get_current_user

router = APIRouter(prefix="/auth", tags=["Auth"])


# ─── Schemas ─────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    username: str
    user_type: UserType
    phone_number: Optional[str] = None
    # Org-related optional fields
    org_name: Optional[str] = None          # create new org
    invitation_code: Optional[str] = None   # join existing org
    # Researcher alias
    alias: Optional[str] = None
    # Terms of Service
    tos_accepted: bool = False

    @field_validator("password")
    def password_strength(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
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
    otp_code: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    reset_token: str
    new_password: str

    @field_validator("new_password")
    def password_strength(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class ConfirmMFARequest(BaseModel):
    otp_code: str


class VerifyEmailRequest(BaseModel):
    token: str


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _set_tokens(response: Response, user_id: str) -> dict:
    access_token = create_access_token({"sub": user_id})
    refresh_token = create_refresh_token({"sub": user_id})
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        samesite="lax",
        max_age=60 * 60 * 24 * 7,
    )
    return {"access_token": access_token, "token_type": "bearer"}


def _create_wallet(db: Session, user_id=None, org_id=None) -> None:
    # Ensure default currency exists
    usd = db.query(Currency).filter(Currency.currency_code == "USD").first()
    if not usd:
        usd = Currency(currency_code="USD", name="US Dollar", symbol="$")
        db.add(usd)
        db.flush()

    wallet = Wallet(
        wallet_id=generate_uuid_bin(),
        user_id=user_id,
        organization_id=org_id,
        current_balance=0.00,
        currency_code="USD",
        last_updated_at=datetime.now(timezone.utc),
        is_active=True,
    )
    db.add(wallet)
    db.flush()


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/register", status_code=201)
def register(
    body: RegisterRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    request: Request = None,
):
    # Check for duplicates
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(400, "Email already registered")
    if db.query(User).filter(User.username == body.username).first():
        raise HTTPException(400, "Username already taken")

    user = User(
        user_id=generate_uuid_bin(),
        email=body.email,
        password_hash=hash_password(body.password),
        full_name=body.full_name,
        username=body.username,
        phone_number=body.phone_number,
        user_type=body.user_type,
        is_active=True,   # Auto-activate (email sending not configured in local dev)
        is_verified=True, # Auto-verify  (email sending not configured in local dev)
        mfa_enabled=False,
    )
    db.add(user)
    db.flush()

    user_uuid = bin_to_uuid(user.user_id)

    # Create role-specific profile
    if body.user_type == UserType.RESEARCHER:
        researcher = Researcher(
            researcher_id=generate_uuid_bin(),
            user_id=user.user_id,
            alias=body.alias or body.username,
        )
        db.add(researcher)
        _create_wallet(db, user_id=user.user_id)

    elif body.user_type == UserType.ORG_MEMBER:
        if body.invitation_code:
            # Join org via invitation
            inv = (
                db.query(Org_Invitation)
                .filter(
                    Org_Invitation.invitation_code == body.invitation_code,
                    Org_Invitation.status == InvitationStatus.PENDING,
                )
                .first()
            )
            if not inv:
                raise HTTPException(400, "Invalid or expired invitation code")
            if inv.expires_at < datetime.now(timezone.utc):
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
        elif body.org_name:
            # Create new org
            org = Organization(
                organization_id=generate_uuid_bin(),
                owner_id=user.user_id,
                name=body.org_name,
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

    # Queue email verification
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

    return {"message": "Registration successful. Please verify your email.", "user_id": user_uuid}


def _trigger_email_task(task_name: str, **kwargs):
    from app.tasks.email_tasks import (
        send_verification_email, send_password_reset_email,
        send_selection_notification, send_report_status_notification,
    )
    tasks = {
        "send_verification_email": send_verification_email,
        "send_password_reset_email": send_password_reset_email,
        "send_selection_notification": send_selection_notification,
        "send_report_status_notification": send_report_status_notification,
    }
    if task_name in tasks:
        tasks[task_name].delay(**kwargs)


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
    if not user.is_active:
        raise HTTPException(403, "Please verify your email before logging in")

    user.last_login = datetime.now(timezone.utc)
    db.commit()

    user_uuid = bin_to_uuid(user.user_id)

    if user.mfa_enabled and (user.totp_secret or user.mfa_method in (MFAMethod.EMAIL, MFAMethod.SMS)):
        # Return a short-lived session token for MFA step
        session_token = create_access_token({"sub": user_uuid, "mfa_pending": True})
        return {
            "mfa_required": True,
            "session_token": session_token,
            "mfa_method": (user.mfa_method or MFAMethod.TOTP).value,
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

    method = user.mfa_method or MFAMethod.TOTP

    if method == MFAMethod.TOTP:
        if not user.totp_secret:
            raise HTTPException(401, "TOTP not configured")
        if not verify_totp(user.totp_secret, body.otp_code):
            raise HTTPException(401, "Invalid OTP code")
    elif method == MFAMethod.SMS:
        # Verify via Twilio Verify Service
        if not user.phone_number:
            raise HTTPException(401, "No phone number configured for SMS 2FA")
        from app.services.email_service import twilio_verify_check
        if not twilio_verify_check(user.phone_number, body.otp_code):
            raise HTTPException(401, "Invalid or expired SMS code")
    else:
        # EMAIL — check stored OTP
        from datetime import datetime as _dt
        if not user.email_otp_code or not user.email_otp_expires_at:
            raise HTTPException(401, "No OTP code pending — request a new code first")
        if _dt.now(user.email_otp_expires_at.tzinfo) > user.email_otp_expires_at:
            raise HTTPException(401, "OTP code has expired")
        if user.email_otp_code != body.otp_code:
            raise HTTPException(401, "Invalid OTP code")
        # Consume the code
        user.email_otp_code = None
        user.email_otp_expires_at = None
        db.commit()

    return _set_tokens(response, user_id)


@router.post("/refresh")
def refresh_token(response: Response, request: Request, db: Session = Depends(get_db)):
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(401, "No refresh token provided")
    try:
        payload = decode_token(refresh_token)
        if payload.get("type") != "refresh":
            raise HTTPException(401, "Invalid token type")
        user_id = payload.get("sub")
    except Exception:
        raise HTTPException(401, "Invalid or expired refresh token")

    user = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
    if not user or not user.is_active:
        raise HTTPException(401, "User not found or inactive")

    access_token = create_access_token({"sub": user_id})
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("refresh_token")
    return {"message": "Logged out successfully"}


@router.post("/forgot-password")
def forgot_password(
    body: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    user = get_user_by_email(db, body.email)
    if not user:
        # Don't reveal whether email exists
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


@router.post("/enable-mfa")
def enable_mfa(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.mfa_enabled:
        raise HTTPException(400, "MFA is already enabled")

    secret = generate_totp_secret()
    totp_uri = get_totp_uri(secret, current_user.username)

    # Store secret temporarily (not yet active until confirmed)
    current_user.totp_secret = secret
    db.commit()

    return {"totp_uri": totp_uri, "secret": secret}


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
    return {"message": "MFA enabled successfully"}


class SendMFACodeRequest(BaseModel):
    session_token: str


@router.post("/send-mfa-code")
def send_mfa_code(body: SendMFACodeRequest, db: Session = Depends(get_db)):
    """Send an OTP via email or SMS for EMAIL/SMS 2FA methods."""
    import random
    from datetime import datetime as _dt, timezone as _tz, timedelta as _td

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
        raise HTTPException(400, "Use an authenticator app for TOTP — no code to send")

    otp_code = str(random.randint(100000, 999999))
    user.email_otp_code = otp_code
    user.email_otp_expires_at = _dt.now(_tz.utc) + _td(minutes=10)
    db.commit()

    try:
        if method == MFAMethod.SMS:
            if not user.phone_number:
                raise HTTPException(400, "No phone number on your profile. Switch to Email 2FA in Settings.")
            from app.services.email_service import twilio_verify_send
            twilio_verify_send(user.phone_number)
        else:
            from app.tasks.email_tasks import send_mfa_code_email
            send_mfa_code_email.delay(email=user.email, otp_code=otp_code)
    except HTTPException:
        raise
    except RuntimeError as e:
        raise HTTPException(503, str(e))
    except Exception as e:
        logger.error(f"send_mfa_code error: {e}")
        raise HTTPException(503, "Could not send verification code. Please try again.")

    return {"message": f"Code sent via {method.value.lower()}"}


@router.post("/enable-mfa/email")
def enable_mfa_email(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Enable Email OTP as the MFA method (no TOTP confirmation step required)."""
    current_user.mfa_method = MFAMethod.EMAIL
    current_user.mfa_enabled = True
    db.commit()
    write_audit(db, action="MFA_METHOD_EMAIL", user_id=bin_to_uuid(current_user.user_id),
                target_entity="user", target_entity_id=bin_to_uuid(current_user.user_id))
    db.commit()
    return {"message": "Email OTP MFA enabled"}


@router.post("/enable-mfa/sms")
def enable_mfa_sms(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Enable SMS OTP as the MFA method."""
    if not current_user.phone_number:
        raise HTTPException(400, "A phone number must be set on your profile before enabling SMS MFA")
    current_user.mfa_method = MFAMethod.SMS
    current_user.mfa_enabled = True
    db.commit()
    write_audit(db, action="MFA_METHOD_SMS", user_id=bin_to_uuid(current_user.user_id),
                target_entity="user", target_entity_id=bin_to_uuid(current_user.user_id))
    db.commit()
    return {"message": "SMS OTP MFA enabled"}
