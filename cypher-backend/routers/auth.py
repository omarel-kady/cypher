"""
Authentication router: register, verify email, login, refresh, 2FA.
"""
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request, Body
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from database import get_db
from models.user import User
from models.wallet import Wallet
from models.role import Role, UserRole
from services.auth_utils import (
    hash_password, verify_password,
    create_access_token, create_refresh_token, decode_token,
    generate_totp_secret, get_totp_uri, generate_qr_code, verify_totp_code,
)
from middleware.deps import get_current_user, write_audit_log
from schemas.auth import (
    RegisterRequest, LoginRequest, TokenResponse,
    Enable2FAResponse, Verify2FARequest,
    RefreshRequest, PasswordResetRequest, ForgotPasswordRequest,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", status_code=201)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    # Check duplicates
    existing = await db.execute(select(User).where(
        (User.email == body.email) | (User.username == body.username)
    ))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Email or username already registered")

    user = User(
        email=body.email,
        password_hash=hash_password(body.password),
        full_name=body.full_name,
        username=body.username,
        phone_number=body.phone_number,
        is_verified=True,  # In production, send email verification link
    )
    db.add(user)
    await db.flush()

    # Assign Researcher role by default
    role_res = await db.execute(select(Role).where(Role.name == "Researcher"))
    researcher_role = role_res.scalar_one_or_none()
    if researcher_role:
        db.add(UserRole(user_id=user.user_id, role_id=researcher_role.role_id))

    # Create wallet
    db.add(Wallet(user_id=user.user_id))
    await write_audit_log(db, None, "USER_REGISTERED", "user", user.user_id)
    return {"message": "Registration successful", "user_id": str(uuid.UUID(bytes=user.user_id))}


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, request: Request, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == body.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Invalid credentials")
    if not user.is_active:
        raise HTTPException(403, "Account deactivated")

    # 2FA check
    if user.mfa_enabled:
        if not body.totp_code:
            raise HTTPException(200, "2FA_REQUIRED")
        if not user.mfa_secret or not verify_totp_code(user.mfa_secret, body.totp_code):
            raise HTTPException(401, "Invalid 2FA code")

    uid_str = str(uuid.UUID(bytes=user.user_id))
    access_token = create_access_token({"sub": uid_str})
    refresh_token = create_refresh_token({"sub": uid_str})

    user.last_login = datetime.utcnow()
    await write_audit_log(db, user, "USER_LOGIN", "user", user.user_id,
                          ip_address=request.client.host if request.client else None)
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user_id=uid_str,
        full_name=user.full_name,
        username=user.username,
        mfa_enabled=user.mfa_enabled,
    )


@router.post("/refresh", response_model=TokenResponse)
async def refresh(body: RefreshRequest, db: AsyncSession = Depends(get_db)):
    try:
        payload = decode_token(body.refresh_token)
        if payload.get("type") != "refresh":
            raise ValueError
        uid_bytes = uuid.UUID(payload["sub"]).bytes
    except Exception:
        raise HTTPException(401, "Invalid refresh token")

    result = await db.execute(select(User).where(User.user_id == uid_bytes))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(401, "User not found")

    uid_str = payload["sub"]
    return TokenResponse(
        access_token=create_access_token({"sub": uid_str}),
        refresh_token=create_refresh_token({"sub": uid_str}),
        token_type="bearer",
        user_id=uid_str,
        full_name=user.full_name,
        username=user.username,
        mfa_enabled=user.mfa_enabled,
    )


@router.post("/2fa/enable", response_model=Enable2FAResponse)
async def enable_2fa(current_user: User = Depends(get_current_user)):
    secret = generate_totp_secret()
    uri = get_totp_uri(secret, current_user.email)
    qr = generate_qr_code(uri)
    # Secret is returned so the frontend can call verify endpoint
    return Enable2FAResponse(secret=secret, qr_code=qr, uri=uri)


@router.post("/2fa/verify")
async def verify_2fa(
    body: Verify2FARequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not verify_totp_code(body.secret, body.code):
        raise HTTPException(400, "Invalid TOTP code")
    current_user.mfa_enabled = True
    current_user.mfa_secret = body.secret
    await write_audit_log(db, current_user, "2FA_ENABLED", "user", current_user.user_id)
    return {"message": "2FA enabled successfully"}


@router.post("/2fa/disable")
async def disable_2fa(
    body: Verify2FARequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.mfa_secret or not verify_totp_code(current_user.mfa_secret, body.code):
        raise HTTPException(400, "Invalid TOTP code")
    current_user.mfa_enabled = False
    current_user.mfa_secret = None
    return {"message": "2FA disabled"}


@router.get("/me")
async def me(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    from middleware.deps import get_user_roles
    roles = await get_user_roles(current_user, db)
    return {
        "user_id": current_user.get_uuid(),
        "email": current_user.email,
        "full_name": current_user.full_name,
        "username": current_user.username,
        "is_verified": current_user.is_verified,
        "mfa_enabled": current_user.mfa_enabled,
        "roles": roles,
        "created_at": current_user.created_at,
    }
