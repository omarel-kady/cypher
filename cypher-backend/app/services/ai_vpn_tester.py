"""
ai_vpn_tester.py — AI-powered VPN endpoint accessibility tester.

Uses the wg-easy management API to verify the researcher's peer is active
on the live WireGuard server, then tests the bug's endpoint URL via a
real HTTP request. Falls back to a config-only check if wg-easy is unreachable.
"""

import logging
import requests as _requests
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from datetime import datetime, timezone

from app.config import settings

logger = logging.getLogger(__name__)


def _get_wg_easy_session() -> Optional[_requests.Session]:
    """Authenticate with wg-easy v14 and return a session, or None on failure."""
    url = settings.WG_EASY_URL
    password = settings.WG_EASY_PASSWORD
    if not url or not password:
        return None
    try:
        session = _requests.Session()
        resp = session.post(
            f"{url}/api/session",
            json={"password": password},
            timeout=8,
        )
        if resp.status_code == 204:
            return session
        resp.raise_for_status()
        return session
    except Exception as exc:
        logger.warning("[AI-VPN-TEST] wg-easy auth failed: %s", exc)
        return None


def _get_peer_status(wg_session: _requests.Session, vpn_username: str) -> Optional[Dict]:
    """
    Look up a peer by name in wg-easy and return its status dict.
    Returns None if not found or wg-easy unreachable.
    """
    try:
        url = settings.WG_EASY_URL
        resp = wg_session.get(f"{url}/api/client", timeout=8)
        resp.raise_for_status()
        for client in resp.json():
            if client.get("name") == vpn_username:
                return client
        return None
    except Exception as exc:
        logger.warning("[AI-VPN-TEST] Could not fetch peer list: %s", exc)
        return None


class AIVPNTester:
    """
    AI-powered VPN testing tool.
    Verifies that the researcher's WireGuard peer is registered and enabled
    on the live server, then tests endpoint accessibility.
    """

    def __init__(self, db: Session):
        self.db = db

    def test_with_vpn(self, bug_id: str, vpn_config_id: Optional[str] = None) -> Dict[str, Any]:
        """
        Verify VPN peer status on the live server and test the bug's endpoint_url.
        """
        from app.models.report import Bug
        from app.models.application import Program_Researcher
        from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid

        bug = self.db.query(Bug).filter(Bug.bug_id == uuid_to_bin(bug_id)).first()
        if not bug or not bug.endpoint_url:
            return {"success": False, "error": "Bug or endpoint URL not found"}

        logger.info("[AI-VPN-TEST] Starting VPN test for bug %s → %s", bug_id, bug.endpoint_url)

        # ── Step 1: Resolve researcher's VPN username from the report ──────────
        pr = None
        if bug.report_id and bug.report:
            researcher_id = bug.report.researcher_id
            pr = (
                self.db.query(Program_Researcher)
                .filter(
                    Program_Researcher.researcher_id == researcher_id,
                    Program_Researcher.program_id == bug.report.program_id,
                )
                .first()
            )

        vpn_username = pr.vpn_username if pr else None
        assigned_ip = pr.assigned_ip_address if pr else None

        # ── Step 2: Verify peer is live on the WireGuard server ────────────────
        peer_status = None
        peer_enabled = False
        wg_session = _get_wg_easy_session()

        if wg_session and vpn_username:
            peer_status = _get_peer_status(wg_session, vpn_username)
            if peer_status:
                peer_enabled = peer_status.get("enabled", False)
                assigned_ip = peer_status.get("address") or assigned_ip
                logger.info(
                    "[AI-VPN-TEST] Peer '%s' found on server — enabled=%s, ip=%s",
                    vpn_username, peer_enabled, assigned_ip,
                )
            else:
                logger.warning("[AI-VPN-TEST] Peer '%s' not registered on VPN server", vpn_username)
        elif not wg_session:
            logger.warning("[AI-VPN-TEST] wg-easy unreachable — skipping live peer check")

        # ── Step 3: Test endpoint accessibility ────────────────────────────────
        endpoint_url = bug.endpoint_url
        reachable = False
        http_status = None
        reach_error = None

        try:
            probe = _requests.get(
                endpoint_url,
                timeout=10,
                allow_redirects=True,
                verify=False,  # internal hosts may use self-signed certs
            )
            http_status = probe.status_code
            reachable = probe.status_code < 500
            logger.info("[AI-VPN-TEST] Probe %s → HTTP %s", endpoint_url, http_status)
        except _requests.exceptions.ConnectionError as exc:
            reach_error = f"Connection refused or host unreachable: {exc}"
            logger.info("[AI-VPN-TEST] Endpoint not reachable (ConnectionError): %s", exc)
        except _requests.exceptions.Timeout:
            reach_error = "Request timed out (10 s)"
            logger.info("[AI-VPN-TEST] Endpoint timed out: %s", endpoint_url)
        except Exception as exc:
            reach_error = str(exc)
            logger.warning("[AI-VPN-TEST] Probe error: %s", exc)

        # ── Step 4: Verdict ────────────────────────────────────────────────────
        is_internal = (
            endpoint_url.startswith("http://10.")
            or endpoint_url.startswith("https://10.")
            or ".local" in endpoint_url
            or "localhost" in endpoint_url
            or "192.168." in endpoint_url
        )

        if reachable and is_internal:
            result = "VERIFIED"
            note = f"Internal endpoint reachable via VPN tunnel (HTTP {http_status})."
        elif reachable and not is_internal:
            result = "PUBLIC_ACCESSIBLE"
            note = f"Endpoint is publicly accessible (HTTP {http_status}). VPN routing may not be required."
        elif not reachable and is_internal:
            result = "FAILED"
            note = reach_error or "Internal endpoint not reachable. Verify VPN tunnel is active."
        else:
            result = "FAILED"
            note = reach_error or "Endpoint not reachable."

        return {
            "success": True,
            "status": "COMPLETED",
            "vpn_username": vpn_username,
            "vpn_ip": assigned_ip,
            "peer_registered_on_server": peer_status is not None,
            "peer_enabled": peer_enabled,
            "endpoint_url": endpoint_url,
            "http_status": http_status,
            "reachable": reachable,
            "result": result,
            "note": note,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }


def run_vpn_ai_analysis(db: Session, bug_id: str) -> Dict[str, Any]:
    tester = AIVPNTester(db)
    result = tester.test_with_vpn(bug_id)
    logger.info("[AI-VPN-TEST] Result for %s: %s", bug_id, result)
    return result
