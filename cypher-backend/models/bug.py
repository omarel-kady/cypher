import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Enum, Numeric
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class Bug(Base):
    __tablename__ = "bug"

    bug_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    report_id = Column(BINARY(16), ForeignKey("vulnerability_report.report_id", ondelete="CASCADE"), nullable=False)
    bug_title = Column(String(255), nullable=False)
    bug_type = Column(String(100), nullable=True)
    bug_description = Column(Text, nullable=True)
    affected_component = Column(String(255), nullable=True)
    reproduction_steps = Column(Text, nullable=True)
    reported_severity = Column(Enum("NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"), nullable=True)
    final_severity = Column(Enum("NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"), nullable=True)
    final_cvss_score = Column(Numeric(3, 1), nullable=True)
    status = Column(
        Enum("NEW", "IN_REVIEW", "CONFIRMED", "FIXED", "WONT_FIX", "DUPLICATE"),
        default="NEW"
    )
    created_at = Column(DateTime, default=datetime.utcnow)
    finalized_at = Column(DateTime, nullable=True)

    report = relationship("VulnerabilityReport", back_populates="bugs")
    triage = relationship("Triage", back_populates="bug", uselist=False)
    bounty_payouts = relationship("BountyPayout", back_populates="bug")

    def get_uuid(self) -> str:
        return str(uuid.UUID(bytes=self.bug_id))


class Triage(Base):
    __tablename__ = "triage"

    triage_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    bug_id = Column(BINARY(16), ForeignKey("bug.bug_id", ondelete="CASCADE"), nullable=False)
    ai_similarity = Column(Numeric(5, 2), nullable=True)
    ai_cvss = Column(Numeric(3, 1), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    ai_severity = Column(Enum("NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"), nullable=True)
    triage_comment = Column(Text, nullable=True)
    triage_decision = Column(String(100), nullable=True)
    ai_summary = Column(Text, nullable=True)
    review_status = Column(Enum("PENDING", "REVIEWED", "ESCALATED"), default="PENDING")
    reviewed_at = Column(DateTime, nullable=True)

    bug = relationship("Bug", back_populates="triage")
    similar_bugs = relationship("SimilarBug", back_populates="triage")


class SimilarBug(Base):
    __tablename__ = "similar_bug"

    triage_id = Column(BINARY(16), ForeignKey("triage.triage_id", ondelete="CASCADE"), primary_key=True)
    similar_to_bug_id = Column(BINARY(16), ForeignKey("bug.bug_id", ondelete="CASCADE"), primary_key=True)
    similarity_score = Column(Numeric(5, 2), nullable=True)

    triage = relationship("Triage", back_populates="similar_bugs")
