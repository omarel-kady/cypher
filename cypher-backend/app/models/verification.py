from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Enum, DateTime, Text, ForeignKey
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class CaptureMethod(str, enum.Enum):
    FILE_UPLOAD = "FILE_UPLOAD"
    GUIDED_CAMERA = "GUIDED_CAMERA"


class DocumentType(str, enum.Enum):
    PASSPORT = "PASSPORT"
    NATIONAL_ID = "NATIONAL_ID"
    BUSINESS_REG = "BUSINESS_REG"
    OTHER = "OTHER"


class VerificationStatus(str, enum.Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class Verification_Document(Base):
    __tablename__ = "verification_document"

    document_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False)
    file_path = Column(String(500), nullable=False)
    document_type = Column(Enum(DocumentType), nullable=False)
    submitted_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    verified_at = Column(DateTime, nullable=True)
    verified_by_user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=True)
    verification_status = Column(Enum(VerificationStatus), default=VerificationStatus.PENDING, nullable=False)
    admin_feedback = Column(Text, nullable=True)
    
    # AI and User Description fields
    user_description = Column(Text, nullable=True)
    ai_analysis_score = Column(String(50), nullable=True)  # GOOD, MODERATE, BAD
    ai_analysis_feedback = Column(Text, nullable=True)

    capture_method = Column(
        Enum(CaptureMethod),
        default=CaptureMethod.FILE_UPLOAD,
        nullable=True,
    )
    kyc_report_id = Column(
        UUIDType,
        ForeignKey("kyc_verification_report.report_id", use_alter=True),
        nullable=True,
    )
