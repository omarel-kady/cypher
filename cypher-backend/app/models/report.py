from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Boolean, Enum, DateTime, Integer, Text, ForeignKey, LargeBinary, DECIMAL
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class ReportStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"
    IN_REVIEW = "IN_REVIEW"
    NEEDS_INFO = "NEEDS_INFO"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    RESOLVED = "RESOLVED"
    DISPUTED = "DISPUTED"


class Severity(str, enum.Enum):
    NONE = "NONE"
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class BugStatus(str, enum.Enum):
    NEW = "NEW"
    IN_REVIEW = "IN_REVIEW"
    CONFIRMED = "CONFIRMED"
    FIXED = "FIXED"
    WONT_FIX = "WONT_FIX"
    DUPLICATE = "DUPLICATE"


class CommentAudience(str, enum.Enum):
    PUBLIC = "PUBLIC"
    INTERNAL = "INTERNAL"


class Vulnerability_Report(Base):
    __tablename__ = "vulnerability_report"

    report_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    researcher_id = Column(UUIDType, ForeignKey("researcher.researcher_id"), nullable=False)
    program_id = Column(UUIDType, ForeignKey("program.program_id"), nullable=False)
    title = Column(String(500), nullable=True) # Drafts can have no title
    overview = Column(Text, nullable=True)     # Drafts can have no overview
    total_bugs_submitted = Column(Integer, default=0, nullable=False)
    account_details = Column(LargeBinary, nullable=True)  # AES-256 encrypted
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    submitted_at = Column(DateTime, nullable=True)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    status = Column(Enum(ReportStatus), default=ReportStatus.DRAFT, nullable=False)
    is_locked = Column(Boolean, default=False, nullable=False)
    assigned_staff_id = Column(UUIDType, ForeignKey("staff.staff_id"), nullable=True)
    retriage_round = Column(Integer, default=0, nullable=False)
    latest_org_feedback = Column(Text, nullable=True)
    # C1: Report quality scoring fields
    quality_score_reproducibility = Column(Integer, nullable=True)
    quality_score_evidence = Column(Integer, nullable=True)
    quality_score_clarity = Column(Integer, nullable=True)
    quality_score_overall = Column(Integer, nullable=True)

    # B2: Disclosure policy workflow
    disclosure_requested_at = Column(DateTime, nullable=True)
    disclosure_approved_at = Column(DateTime, nullable=True)
    disclosure_deadline = Column(DateTime, nullable=True)
    is_publicly_disclosed = Column(Boolean, default=False, nullable=False)


class Bug(Base):
    __tablename__ = "bug"

    bug_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    report_id = Column(UUIDType, ForeignKey("vulnerability_report.report_id"), nullable=False)
    bug_title = Column(String(500), nullable=True)
    bug_type = Column(String(100), nullable=True)
    bug_summary = Column(Text, nullable=True)
    bug_description = Column(Text, nullable=True)
    asset_domain = Column(String(500), nullable=True)
    affected_component = Column(String(500), nullable=True)
    vulnerable_parameter = Column(String(500), nullable=True)
    reproduction_steps = Column(Text, nullable=True)
    poc_details = Column(Text, nullable=True)
    impact = Column(Text, nullable=True)
    recommendation = Column(Text, nullable=True)
    reported_severity = Column(Enum(Severity), nullable=True)
    final_severity = Column(Enum(Severity), nullable=True)
    final_cvss_score = Column(String(10), nullable=True)
    final_bounty_amount = Column(DECIMAL(10, 2), nullable=True)
    status = Column(Enum(BugStatus), default=BugStatus.NEW, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    finalized_at = Column(DateTime, nullable=True)
    cwe_type = Column(String(100), nullable=True)
    endpoint_url = Column(String(500), nullable=True)
    asset_identifier = Column(String(500), nullable=True)
    contributed_to_training = Column(Boolean, default=False, nullable=False)


class Attachment(Base):
    __tablename__ = "attachment"

    attachment_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    report_id = Column(UUIDType, ForeignKey("vulnerability_report.report_id"), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_path = Column(String(255), nullable=False)
    file_size = Column(Integer, nullable=True)
    file_type = Column(String(100), nullable=True)
    uploaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class Report_Comment(Base):
    __tablename__ = "report_comment"

    comment_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    report_id = Column(UUIDType, ForeignKey("vulnerability_report.report_id"), nullable=False)
    triage_team_id = Column(UUIDType, ForeignKey("triage_team.triage_team_id"), nullable=True)
    comment_text = Column(Text, nullable=False)
    audience = Column(Enum(CommentAudience), default=CommentAudience.PUBLIC, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
