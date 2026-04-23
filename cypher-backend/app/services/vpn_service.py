"""
vpn_service.py — Cypher Platform VPN Integration Layer

Implements the VPN Secure Access plan across all 5 phases:
  Phase 1: WireGuard config generation, IP pool management
  Phase 2: TOTP/MFA helpers for VPN authentication
  Phase 3: Device compliance posture evaluation
  Phase 4: RBAC-aware allowed-IPs config generation
  Phase 5: Anomaly detection helpers, session scoring
"""

import logging
import ipaddress
import random
import secrets
import hashlib
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any, List, TYPE_CHECKING

import pyotp
from app.config import settings

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Phase 1 · Infrastructure – VPN Server Configuration
# ---------------------------------------------------------------------------
# WireGuard server settings (override via env in production)
VPN_SERVER_ENDPOINT = settings.VPN_SERVER_ENDPOINT
VPN_SERVER_PUBLIC_KEY = settings.VPN_SERVER_PUBLIC_KEY
VPN_CLIENT_IP_POOL = ipaddress.ip_network("10.100.0.0/16")
VPN_DNS_SERVERS = "10.100.0.1, 1.1.1.1"               # split-tunnel: internal DNS first

# Role → AllowedIPs mapping (Phase 4 · RBAC & Network Segmentation)
# Each role gets access only to the CIDR blocks its resources live in.
ROLE_ALLOWED_IPS: Dict[str, str] = {
    "RESEARCHER": "10.100.0.0/16",          # full program subnet (sandboxed per program)
    "ORG_MEMBER":  "10.100.0.0/16",
    "STAFF":       "10.100.0.0/16",
    "ADMIN":       "10.100.0.0/16, 10.200.0.0/16",   # + management plane
    # Default — most restrictive
    "DEFAULT":     "10.100.0.0/24",
}


def _next_available_ip(used_ips: List[str]) -> str:
    """
    Allocate the next free IP in the VPN pool, skipping already-assigned ones.
    Falls back to a random IP on collision (pool is /16 — >65 k addresses).
    Phase 1 Task 1.7: Define internal IP address pool for VPN clients.
    """
    used_set = set(used_ips)
    # Start at .2 of .1.0/24 to leave gateway at .1.0.1
    for host in VPN_CLIENT_IP_POOL.hosts():
        ip_str = str(host)
        if ip_str.endswith(".0") or ip_str.endswith(".1") or ip_str.endswith(".255"):
            continue
        if ip_str not in used_set:
            return ip_str
    # Fallback: random (extremely unlikely to hit this with /16)
    third = random.randint(1, 254)
    last = random.randint(2, 254)
    return f"10.100.{third}.{last}"


def generate_vpn_credentials(researcher_id: str, program_id: str,
                              used_ips: Optional[List[str]] = None) -> dict:
    """
    Phase 1 Task 1.5 — Generate deterministic VPN identity for a
    researcher↔program pair and allocate a unique IP from the pool.

    In production: call the WireGuard management API (e.g. wg-easy REST or
    wg set <interface> peer <pubkey> allowed-ips <ip>/32) here instead.
    """
    vpn_username = f"cypher_{researcher_id[:8]}_{program_id[:8]}"
    assigned_ip = _next_available_ip(used_ips or [])
    logger.info("[VPN] Allocated %s → %s (pool: %s)", vpn_username, assigned_ip, VPN_CLIENT_IP_POOL)
    return {"vpn_username": vpn_username, "assigned_ip_address": assigned_ip}


def generate_wireguard_config(
    assigned_ip: str,
    user_type: str = "RESEARCHER",
    dns: str = VPN_DNS_SERVERS,
    program_allowed_ips: Optional[str] = None,
) -> str:
    """
    Phase 1 Task 1.8 — Build a complete WireGuard client .conf file.
    The client private key placeholder must be replaced by the client on first use.

    Split-tunnel: only corporate traffic goes through the tunnel; all other
    internet traffic exits locally (Phase 4 Task 4.4).

    G2 — If program_allowed_ips is provided (CIDRs from the Scope table), it
    takes precedence over the role-global RBAC mapping, scoping the tunnel
    to only the specific IPs defined for that program.
    """
    if program_allowed_ips:
        allowed_ips = program_allowed_ips
    else:
        allowed_ips = ROLE_ALLOWED_IPS.get(user_type, ROLE_ALLOWED_IPS["DEFAULT"])

    config = (
        f"[Interface]\n"
        f"# Replace <YOUR_PRIVATE_KEY> with the private key generated on YOUR device.\n"
        f"# Command: wg genkey | tee privatekey | wg pubkey > publickey\n"
        f"PrivateKey = <YOUR_PRIVATE_KEY>\n"
        f"Address = {assigned_ip}/32\n"
        f"DNS = {dns}\n"
        f"\n"
        f"[Peer]\n"
        f"PublicKey = {VPN_SERVER_PUBLIC_KEY}\n"
        f"Endpoint = {VPN_SERVER_ENDPOINT}\n"
        f"# Split-tunnel: only program-scoped IPs route through VPN (G2 / Phase 4 Task 4.4)\n"
        f"AllowedIPs = {allowed_ips}\n"
        f"PersistentKeepalive = 25\n"
    )
    return config


def get_program_allowed_ips(program_id: str, db: "Session") -> Optional[str]:
    """
    G2 — Query the Scope table for a program's in-scope asset CIDRs/IPs and
    return them as a comma-separated AllowedIPs string for WireGuard.

    Only entries whose asset_identifier looks like a CIDR (e.g. 192.168.10.0/24)
    or a plain IP are included. Non-IP entries (hostnames, URLs) are skipped.
    Falls back to None if no valid CIDRs are found, so the caller can use the
    role-global RBAC mapping instead.
    """
    import re
    from app.utils.uuid_helpers import uuid_to_bin

    # Import here to avoid circular deps at module load time
    from app.models.program import Scope

    cidr_pattern = re.compile(
        r"^(\d{1,3}\.){3}\d{1,3}(/\d{1,2})?$"
    )

    scopes = db.query(Scope).filter(
        Scope.program_id == uuid_to_bin(program_id),
        Scope.is_in_scope == True,
    ).all()

    valid_cidrs: List[str] = []
    for scope in scopes:
        identifier = (scope.asset_identifier or "").strip()
        if cidr_pattern.match(identifier):
            # Validate it's actually a legal network
            try:
                ipaddress.ip_network(identifier, strict=False)
                valid_cidrs.append(identifier)
            except ValueError:
                pass

    if not valid_cidrs:
        logger.debug("[VPN] No CIDR scopes found for program %s — using role-global AllowedIPs", program_id)
        return None

    result = ", ".join(valid_cidrs)
    logger.info("[VPN] Program %s scoped AllowedIPs: %s", program_id, result)
    return result


# ---------------------------------------------------------------------------
# Phase 2 · Authentication & MFA — TOTP helpers
# ---------------------------------------------------------------------------

def generate_totp_secret() -> str:
    """Phase 2 Task 2.4 — Generate a new TOTP secret for VPN MFA enrolment."""
    return pyotp.random_base32()


def get_totp_uri(secret: str, username: str, program_title: Optional[str] = None) -> str:
    """Build the otpauth:// URI for QR-code display in the frontend."""
    totp = pyotp.TOTP(secret)
    issuer = f"cypherplatform_{program_title}" if program_title else "cypherplatform"
    label = program_title if program_title else username
    return totp.provisioning_uri(name=label, issuer_name=issuer)


def verify_totp(secret: str, otp_code: str) -> bool:
    """
    Phase 2 Task 2.5 — Verify a TOTP code with ±1 window to tolerate
    small clock drift between client and server.
    """
    totp = pyotp.TOTP(secret)
    return totp.verify(otp_code, valid_window=1)


# ---------------------------------------------------------------------------
# Phase 3 · Client Compliance Posture Evaluation
# ---------------------------------------------------------------------------

COMPLIANCE_REQUIREMENTS = {
    "antivirus_up_to_date":  True,     # Task 3.3 – AV definitions within 7 days
    "os_patch_compliant":    True,     # Task 3.3 – OS patches meet minimum version
    "disk_encryption":       True,     # Task 3.3 – BitLocker / FileVault
    "firewall_active":       True,     # Task 3.3 – Personal firewall
}


def evaluate_device_compliance(posture: Dict[str, Any]) -> Dict[str, Any]:
    """
    Phase 3 Task 3.3 — Evaluate a client-submitted posture report against
    the compliance requirements matrix.

    posture keys:
        antivirus_up_to_date: bool
        os_patch_compliant:   bool
        disk_encryption:      bool
        firewall_active:      bool
        client_version:       str  (optional, informational)
        os_name:              str  (optional, informational)

    Returns:
        {
          "compliant": bool,
          "failed_checks": [...],
          "remediation": "Block" | "Quarantine" | "Allow",
          "evaluated_at": ISO-8601 str
        }
    """
    failed_checks: List[str] = []
    for check, required in COMPLIANCE_REQUIREMENTS.items():
        actual = posture.get(check)
        if required and not actual:
            failed_checks.append(check)

    compliant = len(failed_checks) == 0

    # Phase 3 Task 3.4 — Remediation policy
    if compliant:
        remediation = "Allow"
    elif "disk_encryption" in failed_checks or "os_patch_compliant" in failed_checks:
        remediation = "Block"        # High-risk — hard block
    else:
        remediation = "Quarantine"   # Route to restricted update subnet

    return {
        "compliant": compliant,
        "failed_checks": failed_checks,
        "remediation": remediation,
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
    }


# ---------------------------------------------------------------------------
# G4 · Access Revocation — clear VPN credentials and close open sessions
# ---------------------------------------------------------------------------

def revoke_access(program_researcher_id: str, db: "Session") -> dict:
    """
    G4 — Revoke VPN access for a Program_Researcher record.

    Clears all credential fields and closes any open VPN sessions.
    Call this when:
      - A program is CLOSED or ARCHIVED
      - A Program_Researcher status moves to REJECTED or WITHDRAWN
      - An admin manually deprovisions a researcher

    In production: also call the WireGuard management API to remove the peer key.
    """
    from app.models.application import Program_Researcher
    from app.models.meta import VPN_Session_Log
    from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid

    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_researcher_id == uuid_to_bin(program_researcher_id)
    ).first()

    if not pr:
        logger.warning("[VPN] revoke_access: program_researcher %s not found", program_researcher_id)
        return {"revoked": False, "reason": "not_found"}

    had_credentials = bool(pr.vpn_username)

    # Close any open sessions for this researcher on this program
    open_sessions = db.query(VPN_Session_Log).filter(
        VPN_Session_Log.program_researcher_id == pr.program_researcher_id,
        VPN_Session_Log.disconnected_at.is_(None),
    ).all()

    now = datetime.now(timezone.utc)
    for session in open_sessions:
        session.disconnected_at = now
        if session.connected_at:
            delta = now - session.connected_at.replace(tzinfo=timezone.utc)
            session.duration_seconds = int(delta.total_seconds())

    # Clear all VPN credential fields
    pr.vpn_username = None
    pr.vpn_password = None
    pr.assigned_ip_address = None
    pr.testing_totp_secret = None
    pr.mfa_confirmed = False

    logger.info(
        "[VPN] Revoked access for program_researcher=%s (had_credentials=%s, sessions_closed=%d)",
        program_researcher_id,
        had_credentials,
        len(open_sessions),
    )

    return {
        "revoked": True,
        "had_credentials": had_credentials,
        "sessions_closed": len(open_sessions),
        "program_researcher_id": program_researcher_id,
    }


# ---------------------------------------------------------------------------
# Phase 5 · Anomaly Detection Helpers
# ---------------------------------------------------------------------------

def detect_anomalies(
    current_ip: str,
    current_time: datetime,
    known_ips: List[str],
    active_sessions: List[Dict[str, Any]],
    bytes_transferred: int = 0,
    business_hours: tuple = (8, 20),  # 08:00–20:00 UTC
) -> List[Dict[str, str]]:
    """
    Phase 5 Task 5.3 — Evaluate a new VPN session for anomalous signals.

    Returns a list of triggered alerts (empty = clean session).
    Each alert: {"rule": str, "severity": "LOW"|"MEDIUM"|"HIGH", "detail": str}
    """
    alerts: List[Dict[str, str]] = []
    hour = current_time.hour

    # Rule 5.3c — Connection outside business hours
    if not (business_hours[0] <= hour < business_hours[1]):
        alerts.append({
            "rule": "OUTSIDE_BUSINESS_HOURS",
            "severity": "LOW",
            "detail": f"Connection at {current_time.isoformat()} (hour={hour} UTC)",
        })

    # Rule 5.3a — New/unusual geographic location (approximated by IP novelty)
    if known_ips and current_ip not in known_ips:
        alerts.append({
            "rule": "NEW_SOURCE_IP",
            "severity": "MEDIUM",
            "detail": f"First-seen source IP: {current_ip}",
        })

    # Rule 5.3e — Simultaneous sessions from different source IPs
    other_ips = {
        s["source_ip"] for s in active_sessions
        if s.get("source_ip") and s["source_ip"] != current_ip
    }
    if other_ips:
        alerts.append({
            "rule": "CONCURRENT_SESSIONS_DIFFERENT_IPS",
            "severity": "HIGH",
            "detail": f"Active sessions also from: {', '.join(other_ips)}",
        })

    # Rule 5.3d — Abnormal data transfer volume (>= 1 GB in a session)
    if bytes_transferred >= 1_073_741_824:
        alerts.append({
            "rule": "HIGH_DATA_TRANSFER",
            "severity": "HIGH",
            "detail": f"Transferred {bytes_transferred / 1e9:.2f} GB",
        })

    return alerts

