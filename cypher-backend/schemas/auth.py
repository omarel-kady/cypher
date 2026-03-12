"""
Pydantic v2 schemas for Authentication.
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str = Field(min_length=2)
    username: str = Field(min_length=3, max_length=50)
    phone_number: Optional[str] = None
    role: Optional[str] = "Researcher"  # "Researcher" | "Organization"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    totp_code: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user_id: str
    full_name: str
    username: str
    mfa_enabled: bool


class RefreshRequest(BaseModel):
    refresh_token: str


class Enable2FAResponse(BaseModel):
    secret: str
    qr_code: str
    uri: str


class Verify2FARequest(BaseModel):
    secret: str
    code: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class PasswordResetRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8)
