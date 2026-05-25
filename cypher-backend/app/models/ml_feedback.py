from sqlalchemy import Column, String, DateTime, Float, ForeignKey
from sqlalchemy.sql import func
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin

class ML_Feedback(Base):
    """
    Stores human overrides on ML severity predictions.
    This creates the data loop needed for retraining the Severity Engine.
    """
    __tablename__ = "ml_feedback"

    id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    report_id = Column(UUIDType, ForeignKey("vulnerability_report.report_id", ondelete="CASCADE"), nullable=False, index=True)
    original_prediction = Column(String(20), nullable=False)
    admin_override = Column(String(20), nullable=False)
    confidence = Column(Float, nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
