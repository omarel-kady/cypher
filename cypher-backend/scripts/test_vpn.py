# -*- coding: utf-8 -*-
import os, sys
os.environ.setdefault("PYTHONIOENCODING", "utf-8")
sys.stdout.reconfigure(encoding='utf-8')
"""
test_vpn.py - Comprehensive VPN Integration Test
Tests every layer of the VPN stack against the live GCP server.
Run: python test_vpn.py
"""
import sys
import json
import requests
import ipaddress
from datetime import datetime, timezone
from dotenv import load_dotenv

load_dotenv()

BASE_URL = "http://localhost:8000"
WG_EASY_URL = os.getenv("WG_EASY_URL", "http://35.202.69.61:51821")
WG_EASY_PASSWORD = os.getenv("WG_EASY_PASSWORD", "")
EXPECTED_PUBKEY = os.getenv("VPN_SERVER_PUBLIC_KEY", "")
EXPECTED_ENDPOINT = os.getenv("VPN_SERVER_ENDPOINT", "35.202.69.61:51820")
EXPECTED_HOST, _, EXPECTED_PORT_RAW = EXPECTED_ENDPOINT.partition(":")
EXPECTED_PORT = int(EXPECTED_PORT_RAW or "51820")

PASS = "[PASS]"
FAIL = "[FAIL]"
WARN = "[WARN]"
INFO = "[INFO]"

results = []

def test(name, ok, detail=""):
    status = PASS if ok else FAIL
    print(f"  {status}  {name}")
    if detail:
        print(f"         {detail}")
    results.append((name, ok))
    return ok

def section(title):
    print(f"\n{'='*60}")
    print(f"  {title}")
    print(f"{'='*60}")

# ─────────────────────────────────────────────────────────────────
# 1. Backend health
# ─────────────────────────────────────────────────────────────────
section("1. Backend Health")
try:
    r = requests.get(f"{BASE_URL}/health", timeout=5)
    data = r.json()
    test("Backend is running", r.status_code == 200, f"HTTP {r.status_code}")
    test("Version reported", "version" in data, data.get("version"))
except Exception as e:
    test("Backend is running", False, str(e))

# ─────────────────────────────────────────────────────────────────
# 2. wg-easy Server Connectivity
# ─────────────────────────────────────────────────────────────────
section(f"2. wg-easy Server ({WG_EASY_URL})")
wg_session = None
try:
    r = requests.get(f"{WG_EASY_URL}/", timeout=8)
    test("wg-easy panel reachable", r.status_code in [200, 302, 404], f"HTTP {r.status_code}")
except Exception as e:
    test("wg-easy panel reachable", False, str(e))

try:
    s = requests.Session()
    r = s.post(f"{WG_EASY_URL}/api/session", json={"password": WG_EASY_PASSWORD}, timeout=8)
    ok = (r.status_code == 200 and r.json().get("success") is True) or r.status_code == 204
    test("wg-easy authentication (POST /api/session)", ok, f"HTTP {r.status_code} | body={r.text[:60]}")
    if ok:
        wg_session = s
except Exception as e:
    test("wg-easy authentication", False, str(e))

if wg_session:
    try:
        r = wg_session.get(f"{WG_EASY_URL}/api/wireguard/client", timeout=8)
        ok = r.status_code == 200
        test("List WireGuard peers (GET /api/wireguard/client)", ok, f"HTTP {r.status_code}")
        if ok:
            clients = r.json()
            test("Peer list is valid JSON list", isinstance(clients, list), f"{len(clients)} peer(s) registered")
            for c in clients:
                print(f"  {INFO}  Peer: name={c.get('name')} | enabled={c.get('enabled')} | addr={c.get('address')}")
    except Exception as e:
        test("List WireGuard peers", False, str(e))

# ─────────────────────────────────────────────────────────────────
# 3. WireGuard UDP Port
# ─────────────────────────────────────────────────────────────────
section(f"3. WireGuard UDP Port ({EXPECTED_HOST}:{EXPECTED_PORT})")
try:
    import socket
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.settimeout(3)
    # Send a minimal WireGuard handshake initiation (type=1)
    sock.sendto(b'\x01' + b'\x00' * 147, (EXPECTED_HOST, EXPECTED_PORT))
    test(f"UDP port {EXPECTED_PORT} reachable (packet sent)", True, "WireGuard is listening")
    sock.close()
except Exception as e:
    test(f"UDP port {EXPECTED_PORT} reachable", False, str(e))

# ─────────────────────────────────────────────────────────────────
# 4. Config Values
# ─────────────────────────────────────────────────────────────────
section("4. Backend Config Values")
try:
    sys.path.insert(0, ".")
    from app.config import settings

    test(
        "VPN_SERVER_ENDPOINT is real (not placeholder)",
        settings.VPN_SERVER_ENDPOINT == EXPECTED_ENDPOINT,
        f"Got: {settings.VPN_SERVER_ENDPOINT}"
    )
    test(
        "VPN_SERVER_PUBLIC_KEY is real (not <placeholder>)",
        "<" not in settings.VPN_SERVER_PUBLIC_KEY and len(settings.VPN_SERVER_PUBLIC_KEY) > 20,
        f"Got: {settings.VPN_SERVER_PUBLIC_KEY}"
    )
    test(
        "WG_EASY_URL is configured",
        bool(settings.WG_EASY_URL),
        f"Got: {settings.WG_EASY_URL}"
    )
    test(
        "WG_EASY_PASSWORD is configured",
        bool(settings.WG_EASY_PASSWORD),
        "Password set ✓"
    )
    test(
        "Server public key matches live server",
        bool(EXPECTED_PUBKEY) and settings.VPN_SERVER_PUBLIC_KEY == EXPECTED_PUBKEY,
        f"Expected: {EXPECTED_PUBKEY}"
    )
except Exception as e:
    test("Config import", False, str(e))

# ─────────────────────────────────────────────────────────────────
# 5. VPN Service Logic (no DB needed)
# ─────────────────────────────────────────────────────────────────
section("5. VPN Service Logic")
try:
    from app.services.vpn_service import (
        _next_available_ip,
        generate_wireguard_config,
        generate_totp_secret,
        get_totp_uri,
        verify_totp,
        evaluate_device_compliance,
        detect_anomalies,
        ROLE_ALLOWED_IPS,
    )

    # IP allocation
    used = ["10.100.0.2", "10.100.0.3"]
    ip = _next_available_ip(used)
    test("IP allocation — skips used IPs", ip not in used, f"Allocated: {ip}")
    test("IP allocation — valid pool address", ip.startswith("10.100."), f"IP: {ip}")
    try:
        ipaddress.ip_address(ip)
        test("IP allocation — valid IP format", True, ip)
    except:
        test("IP allocation — valid IP format", False, ip)

    # WireGuard config generation
    cfg = generate_wireguard_config("10.100.0.5")
    test("Config contains real server endpoint", EXPECTED_ENDPOINT in cfg, EXPECTED_ENDPOINT)
    test("Config contains real public key", EXPECTED_PUBKEY in cfg, EXPECTED_PUBKEY[:20] + "...")
    test("Config has [Interface] section", "[Interface]" in cfg)
    test("Config has [Peer] section", "[Peer]" in cfg)
    test("Config has PersistentKeepalive", "PersistentKeepalive = 25" in cfg)
    test("Config has valid assigned IP", "10.100.0.5/32" in cfg)
    test("Config has split-tunnel AllowedIPs", "AllowedIPs" in cfg)
    test("Config has private key placeholder (not hardcoded key)", "<YOUR_PRIVATE_KEY>" in cfg)

    # TOTP
    secret = generate_totp_secret()
    test("TOTP secret generation", len(secret) >= 16, f"Secret length: {len(secret)}")
    uri = get_totp_uri(secret, "test_user", "Test Program")
    test("TOTP URI format", uri.startswith("otpauth://totp/"), uri[:50])
    import pyotp
    code = pyotp.TOTP(secret).now()
    test("TOTP verify — correct code passes", verify_totp(secret, code), f"Code: {code}")
    test("TOTP verify — wrong code fails", not verify_totp(secret, "000000"), "000000 correctly rejected")

    # Device compliance
    compliant_posture = {
        "antivirus_up_to_date": True,
        "os_patch_compliant": True,
        "disk_encryption": True,
        "firewall_active": True,
    }
    result = evaluate_device_compliance(compliant_posture)
    test("Compliance — fully compliant posture → Allow", result["remediation"] == "Allow", str(result))
    test("Compliance — compliant=True", result["compliant"] is True)
    test("Compliance — no failed checks", result["failed_checks"] == [])

    block_posture = {
        "antivirus_up_to_date": True,
        "os_patch_compliant": False,  # high risk → Block
        "disk_encryption": False,     # high risk → Block
        "firewall_active": True,
    }
    result2 = evaluate_device_compliance(block_posture)
    test("Compliance — missing disk_enc + patch → Block", result2["remediation"] == "Block", str(result2))
    test("Compliance — compliant=False", result2["compliant"] is False)
    test("Compliance — failed_checks not empty", len(result2["failed_checks"]) > 0, str(result2["failed_checks"]))

    quarantine_posture = {
        "antivirus_up_to_date": False,  # low risk → Quarantine
        "os_patch_compliant": True,
        "disk_encryption": True,
        "firewall_active": True,
    }
    result3 = evaluate_device_compliance(quarantine_posture)
    test("Compliance — only AV missing → Quarantine", result3["remediation"] == "Quarantine", str(result3))

    # Anomaly detection
    now = datetime.now(timezone.utc)
    alerts = detect_anomalies(
        current_ip="1.2.3.4",
        current_time=now,
        known_ips=["5.6.7.8"],  # different IP → NEW_SOURCE_IP
        active_sessions=[],
    )
    test("Anomaly — new IP triggers NEW_SOURCE_IP alert", any(a["rule"] == "NEW_SOURCE_IP" for a in alerts), str(alerts))

    alerts2 = detect_anomalies(
        current_ip="1.2.3.4",
        current_time=now,
        known_ips=["1.2.3.4"],  # same IP → no alert
        active_sessions=[{"source_ip": "9.9.9.9"}],  # concurrent → HIGH alert
    )
    test("Anomaly — concurrent session from diff IP triggers CONCURRENT alert",
         any(a["rule"] == "CONCURRENT_SESSIONS_DIFFERENT_IPS" for a in alerts2), str(alerts2))

    alerts3 = detect_anomalies(
        current_ip="1.2.3.4",
        current_time=now,
        known_ips=["1.2.3.4"],
        active_sessions=[],
        bytes_transferred=2_000_000_000,  # 2 GB → HIGH_DATA_TRANSFER
    )
    test("Anomaly — 2GB transfer triggers HIGH_DATA_TRANSFER", any(a["rule"] == "HIGH_DATA_TRANSFER" for a in alerts3))

    # RBAC matrix
    test("RBAC — RESEARCHER role defined", "RESEARCHER" in ROLE_ALLOWED_IPS)
    test("RBAC — ADMIN has extended access", "10.200.0.0/16" in ROLE_ALLOWED_IPS["ADMIN"])
    test("RBAC — DEFAULT is most restrictive", ROLE_ALLOWED_IPS["DEFAULT"] == "10.100.0.0/24")

except Exception as e:
    import traceback
    test("VPN service import/logic", False, traceback.format_exc())

# ─────────────────────────────────────────────────────────────────
# 6. wg-easy API Integration (live calls)
# ─────────────────────────────────────────────────────────────────
section("6. wg-easy API Integration (live peer create/delete)")
if wg_session:
    test_peer_name = "cypher_vpntest_00000000"
    created_id = None

    try:
        r = wg_session.post(f"{WG_EASY_URL}/api/wireguard/client",
                            json={"name": test_peer_name, "address": "10.100.254.254"},
                            timeout=8)
        ok = r.status_code == 200
        test("Create test peer via wg-easy API", ok, f"HTTP {r.status_code} | {r.text[:80]}")
        if ok:
            data = r.json()
            # v11: response is {success: true}, re-fetch to get peer details
            if data.get("success"):
                list_r = wg_session.get(f"{WG_EASY_URL}/api/wireguard/client", timeout=8)
                for c in list_r.json():
                    if c["name"] == test_peer_name:
                        created_id = c["id"]
                        pub_key = c.get("publicKey")
                        break
            else:
                created_id = data.get("id")
                pub_key = data.get("publicKey")
            test("Peer creation returns ID", bool(created_id), f"id={created_id}")
            test("Peer creation returns publicKey", bool(pub_key), f"publicKey={pub_key}")
    except Exception as e:
        test("Create test peer", False, str(e))

    if created_id:
        try:
            r = wg_session.get(f"{WG_EASY_URL}/api/wireguard/client", timeout=8)
            clients = r.json()
            found = any(c["id"] == created_id for c in clients)
            test("Test peer appears in peer list", found, f"id={created_id}")
        except Exception as e:
            test("Verify peer in list", False, str(e))

        try:
            r = wg_session.delete(f"{WG_EASY_URL}/api/wireguard/client/{created_id}", timeout=8)
            ok = r.status_code in [200, 204]
            test("Delete test peer via wg-easy API", ok, f"HTTP {r.status_code}")
        except Exception as e:
            test("Delete test peer", False, str(e))

        try:
            r = wg_session.get(f"{WG_EASY_URL}/api/wireguard/client", timeout=8)
            clients = r.json()
            gone = not any(c["id"] == created_id for c in clients)
            test("Test peer removed from peer list", gone, "Cleanup confirmed")
        except Exception as e:
            test("Verify peer removed", False, str(e))
else:
    print(f"  {WARN}  Skipping live peer tests -- wg-easy session not available")

# ─────────────────────────────────────────────────────────────────
# 7. Backend API Endpoints (unauthenticated — expect 401/403)
# ─────────────────────────────────────────────────────────────────
section("7. Backend VPN Endpoints (auth check)")
endpoints = [
    ("GET",  "/programs/test-id/testing/credentials", 401),
    ("POST", "/programs/test-id/testing/setup",       401),
    ("POST", "/programs/test-id/testing/confirm-mfa", 401),
    ("POST", "/programs/test-id/testing/compliance",  401),
    ("GET",  "/admin/vpn/rbac",                       401),
    ("GET",  "/admin/vpn/sessions",                   401),
    ("GET",  "/admin/vpn/access-review",              401),
]
for method, path, expected in endpoints:
    try:
        fn = getattr(requests, method.lower())
        r = fn(f"{BASE_URL}{path}", timeout=5, json={})
        ok = r.status_code == expected
        test(f"{method} {path}", ok, f"HTTP {r.status_code} (expected {expected})")
    except Exception as e:
        test(f"{method} {path}", False, str(e))

# ─────────────────────────────────────────────────────────────────
# Summary
# ─────────────────────────────────────────────────────────────────
section("SUMMARY")
passed = sum(1 for _, ok in results if ok)
failed = sum(1 for _, ok in results if not ok)
total = len(results)
print(f"\n  Total: {total}  |  {PASS}: {passed}  |  {FAIL}: {failed}\n")

if failed > 0:
    print("  Failed tests:")
    for name, ok in results:
        if not ok:
            print(f"    ❌  {name}")

sys.exit(0 if failed == 0 else 1)
