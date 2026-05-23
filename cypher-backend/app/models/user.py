from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Boolean, Enum, DateTime, Integer, Text, ForeignKey, Date, JSON
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class UserType(str, enum.Enum):
    RESEARCHER = "RESEARCHER"
    ORG_MEMBER = "ORG_MEMBER"
    STAFF = "STAFF"
    ADMIN = "ADMIN"


class MFAMethod(str, enum.Enum):
    TOTP = "TOTP"
    EMAIL = "EMAIL"
    SMS = "SMS"
    FACE_ID = "FACE_ID"


class NotificationPref(str, enum.Enum):
    EMAIL = "EMAIL"
    SMS = "SMS"
    BOTH = "BOTH"
    NONE = "NONE"


class StaffType(str, enum.Enum):
    TRIAGE = "TRIAGE"
    SUPPORT = "SUPPORT"
    MODERATOR = "MODERATOR"


class TriageRole(str, enum.Enum):
    LEADER = "LEADER"
    MEMBER = "MEMBER"


class TriagePermission(str, enum.Enum):
    READ_ONLY = "READ_ONLY"
    WRITE = "WRITE"
    FULL_CONTROL = "FULL_CONTROL"


class AdminLevel(str, enum.Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    ADMIN = "ADMIN"
    MODERATOR = "MODERATOR"


class User(Base):
    __tablename__ = "user"

    user_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    username = Column(String(100), unique=True, nullable=False, index=True)
    phone_number = Column(String(50), unique=True, nullable=True)
    mfa_enabled = Column(Boolean, default=False, nullable=False)
    mfa_method = Column(Enum(MFAMethod), default=MFAMethod.TOTP, nullable=True)
    totp_secret = Column(String(64), nullable=True)  # encrypted TOTP secret
    email_otp_code = Column(String(10), nullable=True)
    email_otp_expires_at = Column(DateTime, nullable=True)
    phone_otp_code = Column(String(10), nullable=True)
    phone_otp_expires_at = Column(DateTime, nullable=True)
    phone_verified = Column(Boolean, default=None, nullable=True)
    mfa_otp_attempts = Column(Integer, default=0, nullable=False)
    mfa_otp_locked_until = Column(DateTime, nullable=True)
    notification_preference = Column(
        Enum(NotificationPref), default=NotificationPref.EMAIL, nullable=False
    )
    is_active = Column(Boolean, default=False, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    abuse_score = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    last_login = Column(DateTime, nullable=True)
    deleted_at = Column(DateTime, nullable=True)
    user_type = Column(Enum(UserType), nullable=False)

    # B2: Suspension support
    suspended_until = Column(DateTime, nullable=True)


class Researcher(Base):
    __tablename__ = "researcher"

    researcher_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False, unique=True)
    bio = Column(Text, nullable=True)
    country = Column(String(100), nullable=True)
    profile_pic_url = Column(String(500), nullable=True)
    expertise_area = Column(String(500), nullable=True)
    hacking_activity_frequency = Column(String(50), nullable=True)
    experience_level = Column(String(50), nullable=True)
    opportunity_types = Column(JSON, nullable=True)
    skills_json = Column(JSON, nullable=True)
    skills_bio = Column(Text, nullable=True)
    technology_skills = Column(JSON, nullable=True)
    asset_types = Column(JSON, nullable=True)
    vulnerability_types = Column(JSON, nullable=True)
    certifications = Column(JSON, nullable=True)
    reputation_score = Column(Integer, default=0, nullable=False)
    total_earnings = Column(String(20), default="0.00", nullable=False)  # stored as string for DECIMAL
    # KYC fields
    date_of_birth = Column(Date, nullable=True)
    nationality = Column(String(100), nullable=True)
    kyc_address = Column(String(500), nullable=True)
    kyc_city = Column(String(100), nullable=True)
    id_number = Column(String(255), nullable=True)  # stored encrypted
    gender = Column(String(10), nullable=True)  # MALE / FEMALE
    full_name_on_id = Column(String(500), nullable=True)  # name as printed on ID
    full_name_arabic = Column(String(500), nullable=True)  # Arabic name from ID
    
    # Onboarding
    onboarding_completed = Column(Boolean, default=False, nullable=False)
    open_to_collaboration = Column(Boolean, nullable=True)

    # B2/B6: Public profile and hall-of-fame opt-in
    profile_is_public = Column(Boolean, default=False, nullable=False)
    hall_of_fame_opt_in = Column(Boolean, default=True, nullable=False)


class Staff(Base):
    __tablename__ = "staff"

    staff_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False, unique=True)
    staff_type = Column(Enum(StaffType), nullable=False)
    
    # Hierarchy & Assignment
    team_id = Column(UUIDType, ForeignKey("triage_team.triage_team_id"), nullable=True)
    role = Column(Enum(TriageRole), default=TriageRole.MEMBER, nullable=True)
    permission_level = Column(Enum(TriagePermission), default=TriagePermission.READ_ONLY, nullable=True)
    
    hire_date = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    current_load = Column(Integer, default=0, nullable=False)
    total_reviewed = Column(Integer, default=0, nullable=False)


class Admin(Base):
    __tablename__ = "admin"

    admin_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False, unique=True)
    admin_level = Column(Enum(AdminLevel), nullable=False)
