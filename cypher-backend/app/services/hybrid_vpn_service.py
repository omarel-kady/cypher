import json
import logging
import secrets
import base64
import hashlib
import os
from abc import ABC, abstractmethod
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path

from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.config import settings
from app.models.application import NDAStatus, Program_Researcher, ProgramResearcherStatus
from app.models.finance import Ledger_Entry, LedgerEntryType, LedgerReferenceType, Wallet
from app.models.program import Program
from app.models.user import Researcher, User
from app.models.vpn import VPNCredentialType, VPNMode, VPN_Credential
from app.services.vpn_service import (
    ROLE_ALLOWED_IPS,
    generate_totp_secret,
    generate_vpn_credentials,
    get_program_allowed_ips,
    get_totp_uri,
    revoke_access,
    _wg_easy_get_peer_config,
    _wg_easy_session,
)
from app.utils.uuid_helpers import bin_to_uuid, uuid_to_bin

logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {".ovpn", ".conf", ".txt"}
BLOCKED_EXTENSIONS = {".exe", ".bat", ".ps1", ".sh", ".py", ".rb", ".cmd", ".vbs", ".jar"}
EXPECTED_FILE_EXTENSIONS = {
    "OPENVPN": ".ovpn",
    "WIREGUARD": ".conf",
}


def _cipher() -> Fernet:
    key = settings.vpn_encryption_key_value()
    try:
        return Fernet(key.encode() if isinstance(key, str) else key)
    except (TypeError, ValueError) as exc:
        raise HTTPException(
            500,
            detail={"code": "VPN_CONFIG_ERROR", "userMessage": "VPN_ENCRYPTION_KEY is invalid in backend .env"},
        ) from exc


def _derived_fernet_key(secret: str) -> str:
    digest = hashlib.sha256(secret.encode("utf-8")).digest()
    return base64.urlsafe_b64encode(digest).decode("ascii")


def _decrypt_with_fallback_keys(blob: bytes) -> dict:
    primary_key = settings.vpn_encryption_key_value()
    candidate_keys = [primary_key, *settings.vpn_encryption_legacy_keys()]

    # Compatibility fallback for credentials encrypted before SECRET_KEY was customized.
    legacy_default_key = _derived_fernet_key("changeme")
    if legacy_default_key not in candidate_keys:
        candidate_keys.append(legacy_default_key)

    last_exc = None
    for candidate in candidate_keys:
        try:
            cipher = Fernet(candidate.encode())
            return json.loads(cipher.decrypt(blob).decode())
        except (InvalidToken, ValueError, TypeError, json.JSONDecodeError) as exc:
            last_exc = exc
            continue

    # Last resort: support legacy non-Fernet payload formats.
    try:
        text = blob.decode("utf-8")
        try:
            parsed = json.loads(text)
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass

        # Some legacy rows may contain base64-encoded JSON/text blobs.
        try:
            decoded = base64.b64decode(blob, validate=True)
            decoded_text = decoded.decode("utf-8")
            try:
                parsed = json.loads(decoded_text)
                if isinstance(parsed, dict):
                    return parsed
            except json.JSONDecodeError:
                pass
            return {"file_content": decoded_text}
        except (ValueError, UnicodeDecodeError, json.JSONDecodeError):
            pass

        # Raw plaintext config previously stored without JSON envelope.
        return {"file_content": text}
    except (UnicodeDecodeError, json.JSONDecodeError):
        pass

    raise InvalidToken() from last_exc


def encrypt_payload(data: dict) -> bytes:
    return _cipher().encrypt(json.dumps(data).encode())


def decrypt_payload(blob: bytes) -> dict:
    try:
        return _decrypt_with_fallback_keys(blob)
    except InvalidToken as exc:
        logger.exception("VPN credential decrypt failed")
        raise HTTPException(500, detail={"code": "VPN_DECRYPT_FAILED", "userMessage": "Credential could not be decrypted."}) from exc


def validate_upload(filename: str, content: bytes, max_size_mb: int = 5) -> str:
    name = Path(filename).name
    if not name or ".." in name or "/" in name or "\\" in name:
        raise HTTPException(400, detail="Invalid filename")
    ext = Path(name).suffix.lower()
    if ext in BLOCKED_EXTENSIONS:
        raise HTTPException(400, detail=f"File type '{ext}' is blocked for security reasons")
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, detail=f"Unsupported file type. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}")
    if len(content) > max_size_mb * 1024 * 1024:
        raise HTTPException(400, detail=f"File exceeds {max_size_mb}MB limit")
    return name


def _looks_like_openvpn_config(text: str) -> bool:
    normalized = text.lower()
    required_markers = ("client", "remote ")
    optional_markers = ("<ca>", "proto ", "dev ", "auth-user-pass", "remote-cert-tls")
    return all(marker in normalized for marker in required_markers) and any(marker in normalized for marker in optional_markers)


def _looks_like_wireguard_config(text: str) -> bool:
    normalized = text.lower()
    return "[interface]" in normalized and "[peer]" in normalized and "privatekey" in normalized


def validate_credential_payload(vpn_type, payload: dict) -> None:
    config_text = payload.get("file_content") or payload.get("config")
    if not isinstance(config_text, str) or not config_text.strip():
        return

    stripped = config_text.strip()
    if vpn_type == VPNCredentialType.OPENVPN and not _looks_like_openvpn_config(stripped):
        raise HTTPException(
            400,
            detail={
                "code": "INVALID_OPENVPN_CONFIG",
                "userMessage": "OpenVPN credentials must contain a plaintext .ovpn profile, not encrypted blob text.",
            },
        )

    if vpn_type == VPNCredentialType.WIREGUARD and not _looks_like_wireguard_config(stripped):
        raise HTTPException(
            400,
            detail={
                "code": "INVALID_WIREGUARD_CONFIG",
                "userMessage": "WireGuard credentials must contain a plaintext config with [Interface] and [Peer] sections.",
            },
        )


def credential_download_name(vpn_type, file_name: str | None, title: str | None = None) -> str:
    preferred_ext = EXPECTED_FILE_EXTENSIONS.get(vpn_type.value if hasattr(vpn_type, "value") else str(vpn_type))
    fallback_name = file_name or title or "vpn"
    base_name = Path(fallback_name).name or "vpn"

    if not preferred_ext:
        return base_name

    stem, ext = os.path.splitext(base_name)
    if ext.lower() == preferred_ext:
        return base_name
    return f"{stem or 'vpn'}{preferred_ext}"


def assert_vpn_access_eligible(pr: Program_Researcher, user: User) -> None:
    if pr.status != ProgramResearcherStatus.ACTIVE:
        raise HTTPException(403, detail={"code": "NOT_ACTIVE", "userMessage": "You must be an ACTIVE researcher in this program to access VPN credentials."})
    if pr.nda_status != NDAStatus.SIGNED:
        raise HTTPException(403, detail={"code": "NDA_REQUIRED", "userMessage": "You must sign the program NDA before accessing VPN credentials."})
    if not user.mfa_enabled:
        raise HTTPException(403, detail={"code": "MFA_REQUIRED", "userMessage": "Enable MFA on your account before accessing VPN credentials."})
    if not user.is_verified:
        raise HTTPException(403, detail={"code": "KYC_REQUIRED", "userMessage": "Identity verification (KYC) must be approved before accessing VPN credentials."})


def check_reveal_rate_limit(credential: VPN_Credential) -> None:
    if credential.reveal_attempt_count >= settings.VPN_REVEAL_RATE_LIMIT:
        raise HTTPException(429, detail={"code": "REVEAL_LOCKED", "userMessage": "Too many failed reveal attempts. Contact your program organizer."})


def credential_metadata(credential: VPN_Credential) -> dict:
    return {
        "credential_id": bin_to_uuid(credential.credential_id),
        "program_id": bin_to_uuid(credential.program_id),
        "researcher_id": bin_to_uuid(credential.researcher_id) if credential.researcher_id else None,
        "vpn_type": credential.vpn_type.value,
        "title": credential.title,
        "file_name": credential.file_name,
        "file_size": credential.file_size,
        "created_at": credential.created_at.isoformat() if credential.created_at else None,
        "expires_at": credential.expires_at.isoformat() if credential.expires_at else None,
        "viewed_at": credential.viewed_at.isoformat() if credential.viewed_at else None,
        "revoked_at": credential.revoked_at.isoformat() if credential.revoked_at else None,
        "one_time_view": credential.one_time_view,
        "download_count": credential.download_count,
        "reveal_attempt_count": credential.reveal_attempt_count,
    }


class VPNProvider(ABC):
    @abstractmethod
    def get_access_info(self, program_id: str, researcher: Researcher, user: User, db: Session) -> dict:
        raise NotImplementedError

    @abstractmethod
    def revoke_researcher_access(self, program_id: str, researcher_id: str, db: Session) -> dict:
        raise NotImplementedError


class OrgManagedVPNProvider(VPNProvider):
    def get_access_info(self, program_id: str, researcher: Researcher, user: User, db: Session) -> dict:
        now = datetime.now(timezone.utc)
        credentials = db.query(VPN_Credential).filter(
            VPN_Credential.program_id == uuid_to_bin(program_id),
            VPN_Credential.revoked_at.is_(None),
            or_(VPN_Credential.expires_at.is_(None), VPN_Credential.expires_at > now),
            or_(VPN_Credential.researcher_id.is_(None), VPN_Credential.researcher_id == researcher.researcher_id),
        ).all()
        return {"vpn_mode": VPNMode.ORG_MANAGED.value, "credentials": [credential_metadata(c) for c in credentials]}

    def revoke_researcher_access(self, program_id: str, researcher_id: str, db: Session) -> dict:
        credentials = db.query(VPN_Credential).filter(
            VPN_Credential.program_id == uuid_to_bin(program_id),
            VPN_Credential.researcher_id == uuid_to_bin(researcher_id),
            VPN_Credential.revoked_at.is_(None),
        ).all()
        now = datetime.now(timezone.utc)
        for credential in credentials:
            credential.revoked_at = now
        return {"revoked": len(credentials)}


class CypherManagedVPNProvider(VPNProvider):
    def get_access_info(self, program_id: str, researcher: Researcher, user: User, db: Session) -> dict:
        pr = db.query(Program_Researcher).filter(
            Program_Researcher.program_id == uuid_to_bin(program_id),
            Program_Researcher.researcher_id == researcher.researcher_id,
        ).first()
        if not pr:
            raise HTTPException(403, "You are not attached to this program")
        if not pr.vpn_username or not pr.assigned_ip_address or not pr.testing_totp_secret:
            used_ips = [r.assigned_ip_address for r in db.query(Program_Researcher).all() if r.assigned_ip_address]
            creds = generate_vpn_credentials(bin_to_uuid(researcher.researcher_id), program_id, used_ips)
            pr.vpn_username = creds["vpn_username"]
            pr.assigned_ip_address = creds["assigned_ip_address"]
            pr.vpn_password = secrets.token_urlsafe(16)
            pr.testing_totp_secret = generate_totp_secret()
            pr.mfa_confirmed = False
            db.flush()

        program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
        allowed_ips = get_program_allowed_ips(program_id, db) or ROLE_ALLOWED_IPS.get(user.user_type.value, ROLE_ALLOWED_IPS["DEFAULT"])
        vpn_config = None
        wg_session = _wg_easy_session()
        if wg_session:
            vpn_config = _wg_easy_get_peer_config(wg_session, pr.vpn_username, peer_ip=pr.assigned_ip_address, allowed_ips=allowed_ips)
        return {
            "vpn_mode": VPNMode.CYPHER_MANAGED.value,
            "provisioning_status": "ACTIVE" if pr.vpn_username else "PENDING",
            "vpn_username": pr.vpn_username,
            "vpn_password": pr.vpn_password,
            "assigned_ip_address": pr.assigned_ip_address,
            "vpn_config": vpn_config,
            "totp_uri": get_totp_uri(pr.testing_totp_secret, pr.vpn_username, program.title if program else None) if pr.testing_totp_secret else None,
            "testing_totp_secret": pr.testing_totp_secret,
            "mfa_confirmed": pr.mfa_confirmed,
        }

    def revoke_researcher_access(self, program_id: str, researcher_id: str, db: Session) -> dict:
        pr = db.query(Program_Researcher).filter(
            Program_Researcher.program_id == uuid_to_bin(program_id),
            Program_Researcher.researcher_id == uuid_to_bin(researcher_id),
        ).first()
        if not pr:
            return {"revoked": False, "reason": "not_found"}
        return revoke_access(bin_to_uuid(pr.program_researcher_id), db)


def get_vpn_provider(vpn_mode: VPNMode) -> VPNProvider:
    if vpn_mode == VPNMode.ORG_MANAGED:
        return OrgManagedVPNProvider()
    return CypherManagedVPNProvider()


def charge_vpn_fee(organization_id: str, program_id: str, researcher_count: int, db: Session) -> Decimal:
    amount = Decimal(str(settings.VPN_MONTHLY_COST_USD)) * Decimal(researcher_count)
    wallet = db.query(Wallet).filter(Wallet.organization_id == uuid_to_bin(organization_id), Wallet.is_active == True).first()
    if not wallet or wallet.current_balance < amount:
        raise HTTPException(402, detail={"code": "INSUFFICIENT_BALANCE", "userMessage": "Insufficient wallet balance for VPN provisioning fee."})
    wallet.current_balance -= amount
    db.add(Ledger_Entry(
        wallet_id=wallet.wallet_id,
        entry_type=LedgerEntryType.DEBIT,
        amount=amount,
        reference_type=LedgerReferenceType.VPN_FEE,
        reference_id=uuid_to_bin(program_id),
        balance_after=wallet.current_balance,
    ))
    return amount
