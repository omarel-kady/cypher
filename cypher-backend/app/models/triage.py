from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Boolean, Enum, DateTime, Float, Text, ForeignKey, JSON
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class TriageDecision(str, enum.Enum):
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    DUPLICATE = "DUPLICATE"
    NEEDS_INFO = "NEEDS_INFO"


class TriageReviewStatus(str, enum.Enum):
    PENDING = "PENDING"
    COMPLETED = "COMPLETED"


class AISeverity(str, enum.Enum):
    NONE = "NONE"
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class Triage(Base):
    __tablename__ = "triage"

    triage_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    bug_id = Column(UUIDType, ForeignKey("bug.bug_id"), nullable=False, unique=True)
    triage_team_id = Column(UUIDType, ForeignKey("triage_team.triage_team_id"), nullable=True)
    ai_similarity = Column(Float, nullable=True)
    ai_cvss = Column(String(10), nullable=True)
    ai_severity = Column(Enum(AISeverity), nullable=True)
    ai_summary = Column(Text, nullable=True)
    triage_comment = Column(Text, nullable=True)
    triage_decision = Column(Enum(TriageDecision), nullable=True)
    similar_bug_ids = Column(JSON, nullable=True)
    review_status = Column(Enum(TriageReviewStatus), default=TriageReviewStatus.PENDING, nullable=False)
    reviewed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class Triage_Team(Base):
    __tablename__ = "triage_team"

    triage_team_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    team_name = Column(String(255), nullable=False)


class Internal_Team(Base):
    __tablename__ = "internal_team"

    internal_team_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    team_name = Column(String(255), nullable=False)
    department = Column(String(255), nullable=True)


class Similar_Bug(Base):
    __tablename__ = "similar_bug"

    id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    triage_id = Column(UUIDType, ForeignKey("triage.triage_id"), nullable=False)
    similar_bug_id = Column(UUIDType, ForeignKey("bug.bug_id"), nullable=False)
    similarity_score = Column(Float, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
