import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Boolean, Numeric, Enum
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class Organization(Base):
    __tablename__ = "organization"

    organization_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    owner_id = Column(BINARY(16), ForeignKey("user.user_id", ondelete="RESTRICT"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    website = Column(String(255), nullable=True)
    industry = Column(String(100), nullable=True)
    country = Column(String(100), nullable=True)
    reputation_score = Column(Numeric(10, 2), default=0.00)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)
    verified_status = Column(Enum("PENDING", "VERIFIED", "REJECTED"), default="PENDING")

    owner = relationship("User", back_populates="owned_organizations", foreign_keys=[owner_id])
    members = relationship("OrganizationMember", back_populates="organization")
    programs = relationship("Program", back_populates="organization")
    invoices = relationship("Invoice", back_populates="organization")
    wallet = relationship("Wallet", back_populates="organization", uselist=False, foreign_keys="Wallet.organization_id")

    def get_uuid(self) -> str:
        return str(uuid.UUID(bytes=self.organization_id))


class OrganizationMember(Base):
    __tablename__ = "organization_member"

    member_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    user_id = Column(BINARY(16), ForeignKey("user.user_id", ondelete="CASCADE"), nullable=False)
    organization_id = Column(BINARY(16), ForeignKey("organization.organization_id", ondelete="CASCADE"), nullable=False)
    joined_at = Column(DateTime, default=datetime.utcnow)
    is_active = Column(Boolean, default=True)

    user = relationship("User", back_populates="organization_memberships")
    organization = relationship("Organization", back_populates="members")
