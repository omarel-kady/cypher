from datetime import datetime, timezone
import enum
from sqlalchemy import (
    Column, String, Boolean, Enum, DateTime, Text, ForeignKey
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin

class NotificationType(str, enum.Enum):
    SYSTEM = "SYSTEM"
    ALERT = "ALERT"
    ACTION_REQUIRED = "ACTION_REQUIRED"
    MESSAGE = "MESSAGE"

class Notification(Base):
    __tablename__ = "notification"

    notification_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    user_id = Column(UUIDType, ForeignKey("user.user_id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(Enum(NotificationType), default=NotificationType.SYSTEM, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
