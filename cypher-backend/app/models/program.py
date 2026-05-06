from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Boolean, Enum, DateTime, Date, Text, ForeignKey, DECIMAL, JSON, Integer
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
from app.models.org import InvitationStatus
from app.models.vpn import VPNMode
import enum


class ProgramStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"
    CLOSED = "CLOSED"
    ARCHIVED = "ARCHIVED"


class ProgramVisibility(str, enum.Enum):
    PUBLIC = "PUBLIC"
    PRIVATE = "PRIVATE"


class Program(Base):
    __tablename__ = "program"

    program_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    organization_id = Column(UUIDType, ForeignKey("organization.organization_id"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    program_type = Column(String(50), default="WEB", nullable=False)
    tags = Column(JSON, nullable=True)
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    status = Column(Enum(ProgramStatus), default=ProgramStatus.DRAFT, nullable=False)
    visibility = Column(Enum(ProgramVisibility), default=ProgramVisibility.PUBLIC, nullable=False)
    vpn_enabled = Column(Boolean, default=False, nullable=False)
    vpn_mode = Column(Enum(VPNMode), default=VPNMode.NONE, nullable=False)
    vpn_required_for_submission = Column(Boolean, default=False, nullable=False)
    vpn_monthly_cost = Column(DECIMAL(10, 2), nullable=True)
    vpn_session_limit = Column(Integer, nullable=True)
    vpn_notes = Column(Text, nullable=True)


class Program_Setting(Base):
    __tablename__ = "program_setting"

    setting_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    program_id = Column(UUIDType, ForeignKey("program.program_id"), nullable=False, unique=True)
    reward_range = Column(String(255), nullable=True)
    disclosure_policy = Column(Text, nullable=True)
    testing_limitation = Column(Text, nullable=True)
    allow_duplicates = Column(Boolean, default=False, nullable=False)
    allow_public_disclosure = Column(Boolean, default=False, nullable=False)
    safe_harbor = Column(Boolean, default=True, nullable=False)
    max_submissions_per_researcher = Column(Integer, nullable=True)
    sla_initial_response_days = Column(Integer, nullable=True)
    sla_resolution_days = Column(Integer, nullable=True)


class Program_Reward_Config(Base):
    __tablename__ = "program_reward_config"

    config_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    program_id = Column(UUIDType, ForeignKey("program.program_id"), nullable=False, unique=True)
    low_bounty_min = Column(DECIMAL(10, 2), default=0.00, nullable=False)
    low_bounty_max = Column(DECIMAL(10, 2), default=0.00, nullable=False)
    medium_bounty_min = Column(DECIMAL(10, 2), default=0.00, nullable=False)
    medium_bounty_max = Column(DECIMAL(10, 2), default=0.00, nullable=False)
    high_bounty_min = Column(DECIMAL(10, 2), default=0.00, nullable=False)
    high_bounty_max = Column(DECIMAL(10, 2), default=0.00, nullable=False)
    critical_bounty_min = Column(DECIMAL(10, 2), default=0.00, nullable=False)
    critical_bounty_max = Column(DECIMAL(10, 2), default=0.00, nullable=False)


class Scope(Base):
    __tablename__ = "scope"

    scope_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    program_id = Column(UUIDType, ForeignKey("program.program_id"), nullable=False)
    asset_identifier = Column(String(500), nullable=False)
    asset_type = Column(String(50), default="URL", nullable=False)
    instruction_notes = Column(Text, nullable=True)
    is_in_scope = Column(Boolean, default=True, nullable=False)


class ProgramInvitation(Base):
    __tablename__ = "program_invitation"

    invitation_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    program_id = Column(UUIDType, ForeignKey("program.program_id"), nullable=False)
    invited_researcher_id = Column(UUIDType, ForeignKey("researcher.researcher_id"), nullable=True)
    invited_email = Column(String(255), nullable=False)
    invitation_token = Column(String(64), unique=True, nullable=False)
    status = Column(Enum(InvitationStatus), default=InvitationStatus.PENDING, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
