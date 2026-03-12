import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Enum
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class Dispute(Base):
    __tablename__ = "dispute"

    dispute_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    created_by_user_id = Column(BINARY(16), ForeignKey("user.user_id", ondelete="RESTRICT"), nullable=False)
    report_id = Column(BINARY(16), ForeignKey("vulnerability_report.report_id", ondelete="RESTRICT"), nullable=False)
    reason = Column(Text, nullable=False)
    admin_verdict = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)
    resolved_by_user_id = Column(BINARY(16), ForeignKey("user.user_id", ondelete="RESTRICT"), nullable=True)
    status = Column(Enum("OPEN", "UNDER_REVIEW", "RESOLVED", "REJECTED"), default="OPEN")
    deleted_at = Column(DateTime, nullable=True)

    created_by = relationship("User", back_populates="disputes_created", foreign_keys=[created_by_user_id])
    report = relationship("VulnerabilityReport", back_populates="disputes")

    def get_uuid(self) -> str:
        return str(uuid.UUID(bytes=self.dispute_id))
