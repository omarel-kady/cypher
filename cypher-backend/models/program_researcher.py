import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Enum
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class ProgramResearcher(Base):
    __tablename__ = "program_researcher"

    program_researcher_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    program_id = Column(BINARY(16), ForeignKey("program.program_id", ondelete="CASCADE"), nullable=False)
    researcher_id = Column(BINARY(16), ForeignKey("researcher.researcher_id", ondelete="CASCADE"), nullable=False)
    joined_at = Column(DateTime, default=datetime.utcnow)
    status = Column(Enum("ACTIVE", "SUSPENDED", "REMOVED"), default="ACTIVE")
    nda_status = Column(Enum("PENDING", "SIGNED", "REJECTED", "NOT_REQUIRED"), default="PENDING")
    vpn_username = Column(String(100), nullable=True)
    assigned_ip_address = Column(String(45), nullable=True)

    program = relationship("Program", back_populates="researcher_assignments")
    researcher = relationship("Researcher", back_populates="program_assignments")
