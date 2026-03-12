import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Enum, Boolean
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class Program(Base):
    __tablename__ = "program"

    program_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    organization_id = Column(BINARY(16), ForeignKey("organization.organization_id", ondelete="RESTRICT"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)
    status = Column(Enum("DRAFT", "ACTIVE", "PAUSED", "CLOSED"), default="DRAFT")
    visibility = Column(Enum("PUBLIC", "PRIVATE"), default="PRIVATE")

    organization = relationship("Organization", back_populates="programs")
    scopes = relationship("Scope", back_populates="program")
    vulnerability_reports = relationship("VulnerabilityReport", back_populates="program")
    researcher_assignments = relationship("ProgramResearcher", back_populates="program")
    invoices = relationship("Invoice", back_populates="program")

    def get_uuid(self) -> str:
        return str(uuid.UUID(bytes=self.program_id))


class Scope(Base):
    __tablename__ = "scope"

    scope_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    program_id = Column(BINARY(16), ForeignKey("program.program_id", ondelete="CASCADE"), nullable=False)
    asset_identifier = Column(String(255), nullable=False)
    instruction_notes = Column(Text, nullable=True)
    is_in_scope = Column(Boolean, default=True)

    program = relationship("Program", back_populates="scopes")
