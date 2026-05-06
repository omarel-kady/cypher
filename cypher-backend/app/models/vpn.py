import enum
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, DECIMAL, Enum, ForeignKey, Integer, LargeBinary, String, Text

from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin


class VPNMode(str, enum.Enum):
    NONE = "NONE"
    ORG_MANAGED = "ORG_MANAGED"
    CYPHER_MANAGED = "CYPHER_MANAGED"


class VPNCredentialType(str, enum.Enum):
    OPENVPN = "OPENVPN"
    WIREGUARD = "WIREGUARD"
    USERNAME_PASSWORD = "USERNAME_PASSWORD"
    SSH_BASTION = "SSH_BASTION"
    PRIVATE_KEY = "PRIVATE_KEY"
    MANUAL_INSTRUCTIONS = "MANUAL_INSTRUCTIONS"


class VPNProvisioningStatus(str, enum.Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    PROVISIONING = "PROVISIONING"
    ACTIVE = "ACTIVE"
    FAILED = "FAILED"
    REVOKED = "REVOKED"


class VPN_Credential(Base):
    __tablename__ = "vpn_credential"

    credential_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    organization_id = Column(UUIDType, ForeignKey("organization.organization_id"), nullable=False, index=True)
    program_id = Column(UUIDType, ForeignKey("program.program_id"), nullable=False, index=True)
    researcher_id = Column(UUIDType, ForeignKey("researcher.researcher_id"), nullable=True)
    vpn_type = Column(Enum(VPNCredentialType), nullable=False)
    title = Column(String(255), nullable=False)
    encrypted_payload = Column(LargeBinary, nullable=False)
    file_name = Column(String(255), nullable=True)
    file_size = Column(Integer, nullable=True)
    uploaded_by = Column(UUIDType, ForeignKey("user.user_id"), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    expires_at = Column(DateTime, nullable=True)
    viewed_at = Column(DateTime, nullable=True)
    revoked_at = Column(DateTime, nullable=True)
    one_time_view = Column(Boolean, default=False, nullable=False)
    download_count = Column(Integer, default=0, nullable=False)
    reveal_attempt_count = Column(Integer, default=0, nullable=False)


class VPN_ProvisioningRequest(Base):
    __tablename__ = "vpn_provisioning_request"

    request_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    organization_id = Column(UUIDType, ForeignKey("organization.organization_id"), nullable=False, index=True)
    program_id = Column(UUIDType, ForeignKey("program.program_id"), nullable=False, unique=True, index=True)
    requested_by = Column(UUIDType, ForeignKey("user.user_id"), nullable=False)
    provisioning_status = Column(Enum(VPNProvisioningStatus), default=VPNProvisioningStatus.PENDING, nullable=False)
    monthly_cost = Column(DECIMAL(10, 2), nullable=False)
    access_scope = Column(Text, nullable=True)
    session_duration_hours = Column(Integer, nullable=True)
    notes = Column(Text, nullable=True)
    approved_at = Column(DateTime, nullable=True)
    approved_by = Column(UUIDType, ForeignKey("user.user_id"), nullable=True)
    provisioned_at = Column(DateTime, nullable=True)
    revoked_at = Column(DateTime, nullable=True)
    rejection_reason = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
