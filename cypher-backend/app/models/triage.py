from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Boolean, Enum, DateTime, Float, Text, ForeignKey, JSON
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class EditPermissionStatus(str, enum.Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class AIVerificationStatus(str, enum.Enum):
    PENDING_ADMIN_APPROVAL = "PENDING_ADMIN_APPROVAL"
    APPROVED = "APPROVED"
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    REJECTED = "REJECTED"


class AIVerificationResult(str, enum.Enum):
    VERIFIED = "VERIFIED"
    FAILED = "FAILED"
    ERROR = "ERROR"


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
    
    # Isolated Engine States
    ml_severity = Column(String(50), nullable=True)
    ml_confidence = Column(Float, nullable=True)
    ml_reasoning = Column(Text, nullable=True)
    
    nim_severity = Column(String(50), nullable=True)
    nim_cvss = Column(String(10), nullable=True)
    nim_reasoning = Column(Text, nullable=True)
    
    consensus_source = Column(String(50), nullable=True)
    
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
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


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


class EditPermissionRequest(Base):
    __tablename__ = "edit_permission_request"

    request_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    report_id = Column(UUIDType, ForeignKey("vulnerability_report.report_id"), nullable=False)
    researcher_id = Column(UUIDType, ForeignKey("researcher.researcher_id"), nullable=False)
    status = Column(Enum(EditPermissionStatus), default=EditPermissionStatus.PENDING, nullable=False)
    reason = Column(Text, nullable=False)
    admin_note = Column(Text, nullable=True)
    reviewed_by = Column(UUIDType, ForeignKey("user.user_id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    reviewed_at = Column(DateTime, nullable=True)


class CypherAIVerification(Base):
    __tablename__ = "cypher_ai_verification"

    verification_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    bug_id = Column(UUIDType, ForeignKey("bug.bug_id"), nullable=False)
    requested_by_staff_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False)
    approved_by_admin_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=True)
    status = Column(Enum(AIVerificationStatus), default=AIVerificationStatus.PENDING_ADMIN_APPROVAL, nullable=False)
    result = Column(Enum(AIVerificationResult), nullable=True)
    result_response_snippet = Column(Text, nullable=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    approved_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)


class TriageMessage(Base):
    __tablename__ = "triage_message"

    message_id     = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    report_id      = Column(UUIDType, ForeignKey("vulnerability_report.report_id"), nullable=False, index=True)
    sender_id      = Column(UUIDType, ForeignKey("user.user_id"), nullable=False)
    content        = Column(Text, nullable=False)
    is_from_triage = Column(Boolean, default=False, nullable=False)
    is_read        = Column(Boolean, default=False, nullable=False)
    created_at     = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class TriageNote(Base):
    """Staff-only internal notes attached to a vulnerability report."""
    __tablename__ = "triage_note"

    note_id      = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    report_id    = Column(UUIDType, ForeignKey("vulnerability_report.report_id"), nullable=False, index=True)
    staff_user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False)
    note_text    = Column(Text, nullable=False)
    created_at   = Column(DateTime, nullable=True)
