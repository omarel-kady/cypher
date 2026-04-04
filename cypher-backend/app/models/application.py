from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Boolean, Enum, DateTime, Text, ForeignKey
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class ApplicationStatus(str, enum.Enum):
    PENDING = "PENDING"
    SELECTED = "SELECTED"       # Org picked this researcher; awaiting researcher's decision
    ACCEPTED = "ACCEPTED"       # Researcher said yes; awaiting NDA signature
    REJECTED = "REJECTED"
    WITHDRAWN = "WITHDRAWN"


class ProgramResearcherStatus(str, enum.Enum):
    PENDING = "PENDING"
    PENDING_ESCROW = "PENDING_ESCROW"
    ACTIVE = "ACTIVE"
    COMPLETED = "COMPLETED"
    SUSPENDED = "SUSPENDED"


class NDAStatus(str, enum.Enum):
    NOT_SENT = "NOT_SENT"
    SENT = "SENT"
    SIGNED = "SIGNED"
    DECLINED = "DECLINED"


class Application(Base):
    __tablename__ = "application"

    application_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    program_id = Column(UUIDType, ForeignKey("program.program_id"), nullable=False)
    researcher_id = Column(UUIDType, ForeignKey("researcher.researcher_id"), nullable=False)
    status = Column(Enum(ApplicationStatus), default=ApplicationStatus.PENDING, nullable=False)
    cover_letter = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    reviewed_at = Column(DateTime, nullable=True)
    reviewed_by_user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=True)
    notes = Column(Text, nullable=True)


class Program_Researcher(Base):
    __tablename__ = "program_researcher"

    program_researcher_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    program_id = Column(UUIDType, ForeignKey("program.program_id"), nullable=False)
    researcher_id = Column(UUIDType, ForeignKey("researcher.researcher_id"), nullable=False)
    joined_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    status = Column(Enum(ProgramResearcherStatus), default=ProgramResearcherStatus.PENDING, nullable=False)
    nda_status = Column(Enum(NDAStatus), default=NDAStatus.NOT_SENT, nullable=False)
    nda_file_path = Column(String(500), nullable=True)
    nda_signed_at = Column(DateTime, nullable=True)
    vpn_username = Column(String(255), nullable=True)
    assigned_ip_address = Column(String(45), nullable=True)
    vpn_password = Column(String(255), nullable=True)
    testing_totp_secret = Column(String(64), nullable=True)
    mfa_confirmed = Column(Boolean, default=False, nullable=False)
    identity_revealed = Column(Boolean, default=False, nullable=False)
    signer_ip = Column(String(45), nullable=True)
    document_hash = Column(String(128), nullable=True)
