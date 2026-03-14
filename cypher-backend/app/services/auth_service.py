import secrets
import pyotp
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.utils.security import (
    create_email_verification_token,
    create_password_reset_token,
    decode_token,
)
from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid
from app.models.user import User


def generate_invitation_code() -> str:
    """Generate a 32-char hex invitation code."""
    return secrets.token_hex(16)


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()


def get_user_by_id(db: Session, user_id: str) -> User | None:
    return db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()


def generate_email_verify_token(user_id: str) -> str:
    return create_email_verification_token(user_id)


def generate_password_reset_token(user_id: str) -> str:
    return create_password_reset_token(user_id)


def validate_token(token: str, expected_type: str) -> str | None:
    """Validate a token and return user_id (sub) if valid, None otherwise."""
    try:
        payload = decode_token(token)
        if payload.get("type") != expected_type:
            return None
        return payload.get("sub")
    except Exception:
        return None


def generate_totp_secret() -> str:
    return pyotp.random_base32()


def get_totp_uri(secret: str, username: str) -> str:
    totp = pyotp.TOTP(secret)
    return totp.provisioning_uri(name=username, issuer_name="Cypher Platform")


def verify_totp(secret: str, otp_code: str) -> bool:
    totp = pyotp.TOTP(secret)
    return totp.verify(otp_code, valid_window=1)
