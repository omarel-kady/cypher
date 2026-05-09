from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Integer, DateTime, Text, ForeignKey, JSON, Boolean, BigInteger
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


# ---------------------------------------------------------------------------
# Phase 5 · VPN Session Log — full audit trail per tunnel connection
# ---------------------------------------------------------------------------
class VPN_Session_Log(Base):
    """
    Phase 5 Task 5.1 — Records every VPN session start and termination.
    Forwarded to SIEM (Task 5.2) via log-shipping agent (e.g. Filebeat/Fluentd).
    """
    __tablename__ = "vpn_session_log"

    session_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    # Who connected
    user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False, index=True)
    program_researcher_id = Column(UUIDType, ForeignKey("program_researcher.program_researcher_id"), nullable=True)
    vpn_username = Column(String(255), nullable=True)

    # Connection metadata (Task 5.1)
    source_ip = Column(String(45), nullable=True)          # real internet IP of the client
    assigned_vpn_ip = Column(String(45), nullable=True)    # internal VPN address
    connected_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    disconnected_at = Column(DateTime, nullable=True)
    duration_seconds = Column(Integer, nullable=True)
    bytes_transferred = Column(BigInteger, default=0, nullable=False)
    bytes_uploaded = Column(BigInteger, default=0, nullable=True)
    bytes_downloaded = Column(BigInteger, default=0, nullable=True)
    last_activity_at = Column(DateTime, nullable=True)

    # Anomaly detection (Task 5.3)
    anomaly_flags = Column(JSON, nullable=True)            # list of triggered rule dicts
    anomaly_score = Column(Integer, default=0, nullable=False)
    mfa_verified = Column(Boolean, default=False, nullable=False)

    # Compliance at connection time (Task 3.3)
    compliance_status = Column(String(50), nullable=True)  # Allow / Quarantine / Block


# ---------------------------------------------------------------------------
# Phase 3 · VPN Device Compliance — most-recent posture check per researcher
# ---------------------------------------------------------------------------
class VPN_Device_Compliance(Base):
    """
    Phase 3 Task 3.3 — Stores the last device posture evaluation per
    researcher×program pair so the dashboard can show current compliance state.
    """
    __tablename__ = "vpn_device_compliance"

    compliance_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=False, index=True)
    program_researcher_id = Column(UUIDType, ForeignKey("program_researcher.program_researcher_id"), nullable=True)

    compliant = Column(Boolean, default=False, nullable=False)
    failed_checks = Column(JSON, nullable=True)     # list of failed check names
    remediation = Column(String(50), nullable=True) # Allow / Quarantine / Block
    raw_posture = Column(JSON, nullable=True)        # full client-submitted posture report
    evaluated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # OS info (informational)
    os_name = Column(String(255), nullable=True)
    client_version = Column(String(50), nullable=True)
