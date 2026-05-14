from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Enum, DateTime, Text, ForeignKey, Float, JSON
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class KYCStatus(str, enum.Enum):
    PROCESSING = "PROCESSING"
    PENDING_ADMIN_REVIEW = "PENDING_ADMIN_REVIEW"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class KYCVerificationReport(Base):
    __tablename__ = "kyc_verification_report"

    report_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False, index=True)

    # Image storage paths
    id_front_path = Column(String(500), nullable=True)
    id_back_path = Column(String(500), nullable=True)
    selfie_path = Column(String(500), nullable=True)

    # Base64 image data — stored so the Celery worker (separate Railway service)
    # can access images without needing shared filesystem access
    id_front_b64 = Column(Text, nullable=True)
    id_back_b64 = Column(Text, nullable=True)
    selfie_b64 = Column(Text, nullable=True)

    # AI/OCR results (stored as JSON)
    ocr_extracted_data = Column(JSON, nullable=True)       # OCRExtractedData dict
    face_match_confidence = Column(Float, nullable=True)   # 0.0–100.0 (backend check)
    browser_liveness_score = Column(Float, nullable=True)  # 0.0–1.0 (frontend check)
    validation_results = Column(JSON, nullable=True)       # List[ValidationResult] dicts

    # Status tracking
    overall_status = Column(
        Enum(KYCStatus),
        default=KYCStatus.PROCESSING,
        nullable=False,
    )

    # AI report fields
    ai_summary = Column(String(50), nullable=True)          # GOOD, MODERATE, BAD
    ai_notes = Column(Text, nullable=True)
    ai_confidence_score = Column(Float, nullable=True)      # 0.0 - 100.0
    risk_level = Column(String(50), nullable=True)          # LOW, MEDIUM, HIGH
    verification_rating = Column(Float, nullable=True)      # 0.0 - 10.0
    detailed_reasoning = Column(Text, nullable=True)        # Detailed AI reasoning

    # Timestamps
    submitted_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    reviewed_at = Column(DateTime, nullable=True)

    # Admin review
    reviewed_by_user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=True)
    admin_feedback = Column(Text, nullable=True)
    admin_override_reason = Column(Text, nullable=True)  # why admin approved despite AI flags
