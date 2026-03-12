import uuid
from datetime import datetime
from sqlalchemy import Column, Integer, DateTime, ForeignKey, Text
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class Review(Base):
    __tablename__ = "review"

    review_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    report_id = Column(BINARY(16), ForeignKey("vulnerability_report.report_id", ondelete="CASCADE"), nullable=False)
    reviewer_user_id = Column(BINARY(16), ForeignKey("user.user_id", ondelete="CASCADE"), nullable=False)
    rating = Column(Integer, nullable=True)
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    report = relationship("VulnerabilityReport", back_populates="reviews")
