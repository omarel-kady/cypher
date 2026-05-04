#!/usr/bin/env python3
"""
fix_vpn_sync.py — Sync the DB VPN record to match the existing wg-easy peer.

Problem:
  DB record: vpn_username='cypher_b099a5d5_7f37a0f9', assigned_ip='10.100.0.4'
  wg-easy  : name='cypher_vpn_omar',                  address='10.100.0.2'

The lookup fails because neither the name nor the IP matches.
Fix: update the DB record to match the existing wg-easy peer.
"""
import os, sys, requests
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import text
from app.database import engine       # uses DATABASE_URL from .env
from app.services.vpn_service import (
    _wg_easy_session, _wg_easy_get_peer_config, _postprocess_wg_conf
)

# ── Config ────────────────────────────────────────────────────────────────────
WG_EASY_URL      = os.getenv("WG_EASY_URL", "http://35.202.69.61:51821")
WG_EASY_PASSWORD = os.getenv("WG_EASY_PASSWORD", "CypherVPN2024!")

OLD_VPN_USERNAME = "cypher_b099a5d5_7f37a0f9"   # current DB value (not found in wg-easy)
WGEASY_PEER_NAME = "cypher_vpn_omar"             # actual peer name in wg-easy
WGEASY_PEER_IP   = "10.100.0.2"                  # actual IP assigned by wg-easy


def main():
    # 1. Verify the wg-easy peer still exists
    print("-- Step 1: Verify wg-easy peer ---------------------------------------")
    s = requests.Session()
    r = s.post(f"{WG_EASY_URL}/api/session",
               json={"password": WG_EASY_PASSWORD}, timeout=8)
    print(f"  Auth: {r.status_code} {r.json()}")

    peers = s.get(f"{WG_EASY_URL}/api/wireguard/client", timeout=8).json()
    peer = next((p for p in peers if p["name"] == WGEASY_PEER_NAME), None)
    if not peer:
        print(f"  ERROR: peer '{WGEASY_PEER_NAME}' not found in wg-easy!")
        print(f"  Available: {[p['name'] for p in peers]}")
        sys.exit(1)
    print(f"  - Found: name={peer['name']} | IP={peer['address']} | pubkey={peer['publicKey'][:25]}...")

    # 2. Update the DB record
    print("\n-- Step 2: Update DB -------------------------------------------------")
    with engine.connect() as conn:
        result = conn.execute(text("""
            UPDATE program_researcher
            SET    vpn_username       = :new_name,
                   assigned_ip_address = :new_ip
            WHERE  vpn_username = :old_name
        """), {
            "new_name": WGEASY_PEER_NAME,
            "new_ip":   WGEASY_PEER_IP,
            "old_name": OLD_VPN_USERNAME,
        })
        conn.commit()
        print(f"  Rows updated: {result.rowcount}")
        if result.rowcount == 0:
            # Try to find the record to see what's actually there
            rows = conn.execute(text(
                "SELECT vpn_username, assigned_ip_address FROM program_researcher "
                "WHERE vpn_username IS NOT NULL"
            )).fetchall()
            print(f"  WARNING: No rows matched. Current vpn entries: {rows}")
            sys.exit(1)
        print(f"  - Updated: vpn_username='{WGEASY_PEER_NAME}', assigned_ip='{WGEASY_PEER_IP}'")

    # 3. Download the conf and show it
    print("\n-- Step 3: Download conf from wg-easy -------------------------------")
    conf = _wg_easy_get_peer_config(
        s, WGEASY_PEER_NAME,
        peer_ip=WGEASY_PEER_IP,
        allowed_ips="10.100.0.0/16",
    )
    if conf:
        out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cypher.conf")
        with open(out, "w") as f:
            f.write(conf)
        print(f"  ✓ Saved to: {out}")
        print("\n" + "=" * 60)
        print(conf)
        print("=" * 60)
        print("\nINSTRUCTIONS:")
        print("1. Open WireGuard app")
        print("2. Click 'Add Tunnel' → 'Import tunnel(s) from file'")
        print(f"3. Select: {out}")
        print("4. Click Activate")
        print("5. Refresh the browser VPN page — .conf button will now work")
    else:
        print("  WARNING: conf download failed (wg-easy may need a moment to sync)")

    print("\n✓ All done. Reload the VPN page and click Retry.")


if __name__ == "__main__":
    main()
