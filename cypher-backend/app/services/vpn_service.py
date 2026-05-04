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
from datetime import datetime, timezone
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


def _wg_easy_session() -> Optional[Any]:
    """
    Return an authenticated requests.Session for the wg-easy management API,
    or None if WG_EASY_URL is not configured (falls back to config-only mode).

    wg-easy (v11 running on GCP VM) authenticates via:
      POST /api/session  {password: str}
    and returns HTTP 200 + {"success": true} + a connect.sid session cookie.
    All subsequent requests carry that cookie automatically.
    """
    try:
        import requests as _requests
        url = settings.WG_EASY_URL
        password = settings.WG_EASY_PASSWORD
        if not url or not password:
            logger.debug("[VPN] WG_EASY_URL/WG_EASY_PASSWORD not configured — config-only mode")
            return None
        session = _requests.Session()
        resp = session.post(
            f"{url}/api/session",
            json={"password": password},
            timeout=8,
        )
        # wg-easy v11 returns 200 + {"success": true}  (v14 returns 204)
        if resp.status_code == 200 and resp.json().get("success"):
            logger.info("[VPN] wg-easy authenticated successfully (v11 / HTTP 200)")
            return session
        if resp.status_code == 204:  # forward-compat with v14
            logger.info("[VPN] wg-easy authenticated successfully (v14 / HTTP 204)")
            return session
        logger.warning("[VPN] wg-easy auth unexpected response: %s %s", resp.status_code, resp.text[:100])
        return None
    except Exception as exc:
        logger.warning("[VPN] wg-easy auth failed — falling back to config-only mode: %s", exc)
        return None


def _wg_easy_add_peer(session: Any, name: str, assigned_ip: str) -> Optional[str]:
    """
    Create a WireGuard peer via wg-easy REST API.
    wg-easy v11 endpoint: POST /api/wireguard/client
    Body: { name: str, address: str }  — IP from our pool.
    Returns the peer's public key on success, None on failure.
    """
    try:
        url = settings.WG_EASY_URL
        resp = session.post(
            f"{url}/api/wireguard/client",
            json={"name": name, "address": assigned_ip},
            timeout=8,
        )
        resp.raise_for_status()
        data = resp.json()
        # v11 wraps in {success: true} or returns the client object directly
        if isinstance(data, dict) and data.get("success"):
            # Re-fetch the client to get its public key
            clients_resp = session.get(f"{url}/api/wireguard/client", timeout=8)
            for c in clients_resp.json():
                if c.get("name") == name:
                    pub_key = c.get("publicKey") or c.get("public_key")
                    logger.info("[VPN] wg-easy peer created: %s -> pubkey=%s", name, pub_key)
                    return pub_key
            return None
        pub_key = data.get("publicKey") or data.get("public_key")
        logger.info("[VPN] wg-easy peer created: %s -> pubkey=%s", name, pub_key)
        return pub_key
    except Exception as exc:
        logger.warning("[VPN] wg-easy add peer failed: %s", exc)
        return None


def _wg_easy_remove_peer(session: Any, peer_name: str) -> bool:
    """
    Remove a WireGuard peer by name via wg-easy REST API.
    wg-easy v11 endpoint: GET /api/wireguard/client -> DELETE /api/wireguard/client/{id}
    Returns True on success.
    """
    try:
        url = settings.WG_EASY_URL
        # List all clients to find the UUID for this peer
        resp = session.get(f"{url}/api/wireguard/client", timeout=8)
        resp.raise_for_status()
        clients = resp.json()
        for client in clients:
            if client.get("name") == peer_name:
                client_id = client["id"]
                del_resp = session.delete(f"{url}/api/wireguard/client/{client_id}", timeout=8)
                del_resp.raise_for_status()
                logger.info("[VPN] Removed wg-easy peer: %s (id=%s)", peer_name, client_id)
                return True
        logger.warning("[VPN] Peer '%s' not found in wg-easy — may already be removed", peer_name)
        return False
    except Exception as exc:
        logger.warning("[VPN] wg-easy remove peer failed: %s", exc)
        return False


def _postprocess_wg_conf(
    raw_conf: str,
    allowed_ips: str = "10.100.0.0/16",
    keepalive: int = 25,
) -> str:
    """
    Fix the three values wg-easy always generates incorrectly for our use-case:

    1. Address mask   — wg-easy uses /24 (subnet); clients need /32 (host-only).
    2. AllowedIPs     — wg-easy defaults to 0.0.0.0/0 (full tunnel);
                        we use split-tunnel (10.100.0.0/16 or program CIDR).
    3. PersistentKeepalive — wg-easy defaults to 0 (off);
                        mobile / NAT clients need 25 s to keep the mapping alive.
    """
    import re

    # 1. Fix Address mask: 10.100.0.x/24 -> 10.100.0.x/32
    raw_conf = re.sub(r'(Address\s*=\s*[\d\.]+)/\d+', r'\1/32', raw_conf)

    # 2. Replace AllowedIPs (handles both IPv4-only and dual-stack values)
    raw_conf = re.sub(
        r'AllowedIPs\s*=.*',
        f'AllowedIPs = {allowed_ips}',
        raw_conf,
    )

    # 3. Set PersistentKeepalive
    if re.search(r'PersistentKeepalive\s*=', raw_conf):
        raw_conf = re.sub(
            r'PersistentKeepalive\s*=.*',
            f'PersistentKeepalive = {keepalive}',
            raw_conf,
        )
    else:
        # wg-easy may omit the key entirely when value is 0
        raw_conf = raw_conf.rstrip() + f'\nPersistentKeepalive = {keepalive}\n'

    return raw_conf


def _wg_easy_get_peer_config(
    session: Any,
    peer_name: str,
    peer_ip: Optional[str] = None,
    allowed_ips: str = "10.100.0.0/16",
) -> Optional[str]:
    """
    Download the complete WireGuard .conf file for a peer from wg-easy,
    then post-process it so AllowedIPs, PersistentKeepalive, and the Address
    mask are correct for the Cypher platform.

    Lookup strategy (in order):
      1. Exact name match  (pr.vpn_username)
      2. IP address match  (pr.assigned_ip_address) — handles legacy peers
         whose name in wg-easy differs from what is stored in the DB.

    wg-easy v11 endpoint: GET /api/wireguard/client/{id}/configuration
    Returns the corrected .conf text on success, None on failure.
    """
    try:
        url = settings.WG_EASY_URL
        resp = session.get(f"{url}/api/wireguard/client", timeout=8)
        resp.raise_for_status()
        clients = resp.json()

        matched_client = None

        # 1 — exact name match
        for client in clients:
            if client.get("name") == peer_name:
                matched_client = client
                break

        # 2 — fallback: IP address match (handles renamed / legacy peers)
        if matched_client is None and peer_ip:
            for client in clients:
                addr = client.get("address") or client.get("allowedIPs") or ""
                if peer_ip in addr or addr.startswith(peer_ip):
                    matched_client = client
                    logger.info(
                        "[VPN] Found peer by IP %s (name in wg-easy: '%s')",
                        peer_ip, client.get("name"),
                    )
                    break

        if matched_client is None:
            logger.warning(
                "[VPN] Peer '%s' (IP: %s) not found in wg-easy for conf download",
                peer_name, peer_ip,
            )
            return None

        client_id = matched_client["id"]
        conf_resp = session.get(
            f"{url}/api/wireguard/client/{client_id}/configuration",
            timeout=8,
        )
        if conf_resp.status_code == 200:
            logger.info(
                "[VPN] Downloaded complete .conf for peer '%s' (id=%s)",
                matched_client.get("name"), client_id,
            )
            return _postprocess_wg_conf(conf_resp.text, allowed_ips=allowed_ips)

        logger.warning(
            "[VPN] Could not fetch conf for peer '%s' (HTTP %s)",
            peer_name, conf_resp.status_code,
        )
        return None
    except Exception as exc:
        logger.warning("[VPN] wg-easy get peer config failed: %s", exc)
        return None


def generate_vpn_credentials(researcher_id: str, program_id: str,
                              used_ips: Optional[List[str]] = None) -> dict:
    """
    Phase 1 Task 1.5 — Generate deterministic VPN identity for a
    researcher↔program pair and allocate a unique IP from the pool.

    If WG_EASY_URL + WG_EASY_PASSWORD are configured, the peer is also
    registered in the live WireGuard server via the wg-easy management API.
    Otherwise falls back to config-file-only mode (manual peer add required).

    Peer name is limited to 15 chars (Linux IFNAMSIZ) so it is always a
    valid WireGuard interface / tunnel name on both Linux and Windows.
    """
    # 15-char max: "cph_" (4) + 5 chars researcher + 6 chars program = 15 total
    vpn_username = f"cph_{researcher_id[:5]}{program_id[:5]}"
    assigned_ip = _next_available_ip(used_ips or [])
    logger.info("[VPN] Allocated %s → %s (pool: %s)", vpn_username, assigned_ip, VPN_CLIENT_IP_POOL)

    # Register peer in the live WireGuard server if wg-easy is configured
    wg_session = _wg_easy_session()
    if wg_session:
        _wg_easy_add_peer(wg_session, vpn_username, assigned_ip)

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

    Clears all credential fields, closes any open VPN sessions, and removes
    the WireGuard peer from the live server via the wg-easy management API.
    Call this when:
      - A program is CLOSED or ARCHIVED
      - A Program_Researcher status moves to REJECTED or WITHDRAWN
      - An admin manually deprovisions a researcher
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

    # Remove peer from the live WireGuard server via wg-easy API
    peer_removed_from_server = False
    if had_credentials and pr.vpn_username:
        wg_session = _wg_easy_session()
        if wg_session:
            peer_removed_from_server = _wg_easy_remove_peer(wg_session, pr.vpn_username)
        else:
            logger.warning(
                "[VPN] wg-easy not reachable — peer '%s' must be removed manually from the server",
                pr.vpn_username,
            )

    # Clear all VPN credential fields
    pr.vpn_username = None
    pr.vpn_password = None
    pr.assigned_ip_address = None
    pr.testing_totp_secret = None
    pr.mfa_confirmed = False

    logger.info(
        "[VPN] Revoked access for program_researcher=%s (had_credentials=%s, sessions_closed=%d, peer_removed=%s)",
        program_researcher_id,
        had_credentials,
        len(open_sessions),
        peer_removed_from_server,
    )

    return {
        "revoked": True,
        "had_credentials": had_credentials,
        "sessions_closed": len(open_sessions),
        "peer_removed_from_server": peer_removed_from_server,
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

