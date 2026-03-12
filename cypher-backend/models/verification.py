import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Text
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class VerificationDocument(Base):
    __tablename__ = "verification_document"

    document_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    user_id = Column(BINARY(16), ForeignKey("user.user_id", ondelete="CASCADE"), nullable=False)
    file_path = Column(String(255), nullable=False)
    submitted_at = Column(DateTime, default=datetime.utcnow)
    verified_at = Column(DateTime, nullable=True)
    verified_by_user_id = Column(BINARY(16), ForeignKey("user.user_id", ondelete="SET NULL"), nullable=True)
    document_type = Column(String(100), nullable=True)
    verification_status = Column(
        __import__("sqlalchemy").Enum("PENDING", "APPROVED", "REJECTED"),
        default="PENDING"
    )

    user = relationship("User", back_populates="verification_documents", foreign_keys=[user_id])
