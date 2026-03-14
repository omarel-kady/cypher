from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Integer, DateTime, Text, ForeignKey, JSON
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin


class Audit_Log(Base):
    __tablename__ = "audit_log"

    log_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=True)
    action = Column(String(255), nullable=False)
    target_entity = Column(String(255), nullable=True)
    target_entity_id = Column(UUIDType, nullable=True)
    old_payload = Column(JSON, nullable=True)
    new_payload = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class Rate_Limit(Base):
    __tablename__ = "rate_limit"

    user_id = Column(UUIDType, ForeignKey("user.user_id"), primary_key=True)
    action_type = Column(String(100), primary_key=True)
    attempt_count = Column(Integer, default=0, nullable=False)
    last_attempt = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class Abuse_Score(Base):
    __tablename__ = "abuse_score"

    user_id = Column(UUIDType, ForeignKey("user.user_id"), primary_key=True)
    score = Column(Integer, default=0, nullable=False)
    reason = Column(Text, nullable=True)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
