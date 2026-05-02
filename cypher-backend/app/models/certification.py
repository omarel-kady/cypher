"""Researcher certification model — earned automatically via skill-based rules."""
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin


class ResearcherCertification(Base):
    __tablename__ = "researcher_certification"

    cert_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    researcher_id = Column(UUIDType, ForeignKey("researcher.researcher_id", ondelete="CASCADE"), nullable=False)
    certification_type = Column(String(100), nullable=False)
    earned_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    report_count = Column(Integer, nullable=False, default=0)
