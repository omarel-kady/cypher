from datetime import datetime, timezone
from sqlalchemy import Column, String, LargeBinary, DateTime
from app.database import Base

class FileStorage(Base):
    __tablename__ = "file_storage"

    path = Column(String(500), primary_key=True)
    content_type = Column(String(100), nullable=False)
    file_data = Column(LargeBinary, nullable=False)
    uploaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
