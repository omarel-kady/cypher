"""D1: Report Collaborator model — co-ownership of vulnerability reports."""
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, Enum, DateTime, Integer, ForeignKey
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class CollaboratorStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    DECLINED = "DECLINED"


class ReportCollaborator(Base):
    __tablename__ = "report_collaborator"

    id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    report_id = Column(UUIDType, ForeignKey("vulnerability_report.report_id", ondelete="CASCADE"), nullable=False)
    researcher_id = Column(UUIDType, ForeignKey("researcher.researcher_id", ondelete="CASCADE"), nullable=False)
    bounty_split_percent = Column(Integer, default=50, nullable=False)
    invited_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    accepted_at = Column(DateTime, nullable=True)
    status = Column(Enum(CollaboratorStatus), default=CollaboratorStatus.PENDING, nullable=False)
