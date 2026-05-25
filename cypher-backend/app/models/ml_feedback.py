from sqlalchemy import Column, String, DateTime, Float, ForeignKey, LargeBinary
from sqlalchemy.sql import func
from app.database import Base

class ML_Feedback(Base):
    """
    Stores human overrides on ML severity predictions.
    This creates the data loop needed for retraining the Severity Engine.
    """
    __tablename__ = "ml_feedback"

    id = Column(LargeBinary(16), primary_key=True)
    report_id = Column(LargeBinary(16), ForeignKey("vulnerability_reports.report_id", ondelete="CASCADE"), nullable=False, index=True)
    original_prediction = Column(String(20), nullable=False)
    admin_override = Column(String(20), nullable=False)
    confidence = Column(Float, nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
