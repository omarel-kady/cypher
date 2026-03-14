from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Boolean, Enum, DateTime, Integer, Text, ForeignKey
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class ReviewType(str, enum.Enum):
    RESEARCHER_REVIEWED = "RESEARCHER_REVIEWED"
    ORGANIZATION_REVIEWED = "ORGANIZATION_REVIEWED"


class DisputeStatus(str, enum.Enum):
    PENDING = "PENDING"
    UNDER_REVIEW = "UNDER_REVIEW"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"


class AdminVerdict(str, enum.Enum):
    RESOLVED_RESEARCHER = "RESOLVED_RESEARCHER"
    RESOLVED_ORGANIZATION = "RESOLVED_ORGANIZATION"
    CLOSED = "CLOSED"


class Review(Base):
    __tablename__ = "review"

    review_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    report_id = Column(UUIDType, ForeignKey("vulnerability_report.report_id"), nullable=False)
    reviewer_user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False)
    rating = Column(Integer, nullable=False)
    comment = Column(Text, nullable=True)
    review_type = Column(Enum(ReviewType), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    is_disputed = Column(Boolean, default=False, nullable=False)
    dispute_resolved = Column(Boolean, default=False, nullable=False)


class Dispute(Base):
    __tablename__ = "dispute"

    dispute_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    created_by_user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False)
    report_id = Column(UUIDType, ForeignKey("vulnerability_report.report_id"), nullable=True)
    review_id = Column(UUIDType, ForeignKey("review.review_id"), nullable=True)
    reason = Column(Text, nullable=False)
    admin_verdict = Column(Enum(AdminVerdict), nullable=True)
    resolution_note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    resolved_at = Column(DateTime, nullable=True)
    resolved_by_admin_id = Column(UUIDType, ForeignKey("admin.admin_id"), nullable=True)
    status = Column(Enum(DisputeStatus), default=DisputeStatus.PENDING, nullable=False)
