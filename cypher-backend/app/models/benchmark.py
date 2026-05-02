"""D2: Org Benchmark model — monthly security posture score."""
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, Integer, ForeignKey, Date
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin


class OrgBenchmark(Base):
    __tablename__ = "org_benchmark"

    id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    organization_id = Column(UUIDType, ForeignKey("organization.organization_id", ondelete="CASCADE"), nullable=False)
    period = Column(Date, nullable=False)          # e.g. 2026-05-01 (first of month)
    grade = Column(String(2), nullable=False)      # A, B, C, D, F
    mttr_score = Column(Float, default=0.0, nullable=False)
    program_count_score = Column(Float, default=0.0, nullable=False)
    bounty_pool_score = Column(Float, default=0.0, nullable=False)
    researcher_satisfaction_score = Column(Float, default=0.0, nullable=False)
    overall_score = Column(Float, default=0.0, nullable=False)
    computed_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
