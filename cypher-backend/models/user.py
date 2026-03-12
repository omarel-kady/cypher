import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, Integer, DateTime, Enum, text
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


def new_uuid_bin():
    return uuid.uuid4().bytes


class User(Base):
    __tablename__ = "user"

    user_id = Column(BINARY(16), primary_key=True, default=new_uuid_bin)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    username = Column(String(100), unique=True, nullable=False)
    phone_number = Column(String(50), nullable=True)
    mfa_enabled = Column(Boolean, default=False)
    mfa_secret = Column(String(64), nullable=True)
    notification_preference = Column(
        Enum("EMAIL", "SMS", "NONE"), default="EMAIL"
    )
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    abuse_score = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login = Column(DateTime, nullable=True)
    deleted_at = Column(DateTime, nullable=True)

    # relationships
    researcher_profile = relationship("Researcher", back_populates="user", uselist=False)
    owned_organizations = relationship("Organization", back_populates="owner", foreign_keys="Organization.owner_id")
    organization_memberships = relationship("OrganizationMember", back_populates="user")
    user_roles = relationship("UserRole", back_populates="user")
    audit_logs = relationship("AuditLog", back_populates="user", foreign_keys="AuditLog.user_id")
    disputes_created = relationship("Dispute", back_populates="created_by", foreign_keys="Dispute.created_by_user_id")
    verification_documents = relationship("VerificationDocument", back_populates="user", foreign_keys="VerificationDocument.user_id")
    wallet = relationship("Wallet", back_populates="user", uselist=False, foreign_keys="Wallet.user_id")

    def get_uuid(self) -> str:
        return str(uuid.UUID(bytes=self.user_id))
