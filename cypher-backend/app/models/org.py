from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Boolean, Enum, DateTime, Integer, Text, ForeignKey, DECIMAL
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class OrgVerifiedStatus(str, enum.Enum):
    PENDING = "PENDING"
    SUBMITTED = "SUBMITTED"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"


class InvitationStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    EXPIRED = "EXPIRED"
    REVOKED = "REVOKED"


class Organization(Base):
    __tablename__ = "organization"

    organization_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    owner_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    website = Column(String(500), nullable=True)
    industry = Column(String(255), nullable=True)
    country = Column(String(100), nullable=True)
    reputation_score = Column(DECIMAL(3, 2), default=0.00, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    deleted_at = Column(DateTime, nullable=True)
    verified_status = Column(Enum(OrgVerifiedStatus), default=OrgVerifiedStatus.PENDING, nullable=False)
    # KYC fields
    registration_number = Column(String(255), nullable=True)  # stored encrypted
    registered_address = Column(String(500), nullable=True)
    legal_representative_name = Column(String(255), nullable=True)
    
    # Onboarding details
    legal_company_name = Column(String(255), nullable=True)
    billing_contact_email = Column(String(255), nullable=True)
    tax_id = Column(String(100), nullable=True)
    logo_url = Column(String(500), nullable=True)
    onboarding_completed = Column(Boolean, default=False, nullable=False)


class OrganizationDocument(Base):
    __tablename__ = "organization_document"

    document_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    organization_id = Column(UUIDType, ForeignKey("organization.organization_id"), nullable=False)
    file_path = Column(String(500), nullable=False)
    document_type = Column(String(50), nullable=False)
    uploaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    verified_status = Column(Enum(OrgVerifiedStatus), default=OrgVerifiedStatus.PENDING, nullable=False)
    admin_feedback = Column(Text, nullable=True)


class Organization_Member(Base):
    __tablename__ = "organization_member"

    member_id = Column(Integer, primary_key=True, autoincrement=True)
    organization_id = Column(UUIDType, ForeignKey("organization.organization_id"), nullable=False)
    user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False)
    joined_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    is_owner = Column(Boolean, default=False, nullable=False)


class Org_Invitation(Base):
    __tablename__ = "org_invitation"

    invitation_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    organization_id = Column(UUIDType, ForeignKey("organization.organization_id"), nullable=False)
    recipient_email = Column(String(255), nullable=True)
    hex_code = Column(String(64), unique=True, nullable=True)
    token = Column(String(64), unique=True, nullable=True)
    role_assigned = Column(String(50), default="MEMBER", nullable=False)
    status = Column(Enum(InvitationStatus), default=InvitationStatus.PENDING, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    created_by = Column(UUIDType, ForeignKey("user.user_id"), nullable=True)


    last_updated = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
