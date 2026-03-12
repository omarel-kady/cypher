import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class Researcher(Base):
    __tablename__ = "researcher"

    researcher_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    user_id = Column(BINARY(16), ForeignKey("user.user_id", ondelete="CASCADE"), unique=True, nullable=False)
    alias = Column(String(100), nullable=True)
    bio = Column(Text, nullable=True)
    country = Column(String(100), nullable=True)
    profile_pic_url = Column(String(255), nullable=True)
    expertise_area = Column(String(255), nullable=True)
    reputation_area = Column(String(255), nullable=True)

    user = relationship("User", back_populates="researcher_profile")
    vulnerability_reports = relationship("VulnerabilityReport", back_populates="researcher")
    program_assignments = relationship("ProgramResearcher", back_populates="researcher")
    bounty_payouts = relationship("BountyPayout", back_populates="researcher")

    def get_uuid(self) -> str:
        return str(uuid.UUID(bytes=self.researcher_id))
