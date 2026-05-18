"""
Register a researcher peer on the wg-easy server and download the complete .conf.

Usage: python register_peer.py
The script creates the peer, downloads the ready-to-use .conf, and saves it
to cypher.conf in the current directory.
"""
import requests, sys, os, re
from dotenv import load_dotenv

load_dotenv()

WG_EASY_URL  = os.getenv("WG_EASY_URL", "http://35.202.69.61:51821")
PASSWORD     = os.getenv("WG_EASY_PASSWORD", "")

# Peer settings — change name/IP for each new researcher
RESEARCHER_NAME = "cypher_vpn_omar"
RESEARCHER_IP   = "10.100.0.2"           # must be unique in the 10.100.0.0/16 pool

# Post-processing: override wg-easy defaults for Cypher platform
ALLOWED_IPS     = "10.100.0.0/16"        # split-tunnel (VPN subnet only)
KEEPALIVE       = 25                     # seconds; keeps NAT mapping alive

s = requests.Session()
auth = s.post(f"{WG_EASY_URL}/api/session", json={"password": PASSWORD}, timeout=8)
print(f"Auth: {auth.status_code} {auth.json()}")

# Create the peer (wg-easy auto-generates the keypair)
r = s.post(f"{WG_EASY_URL}/api/wireguard/client",
           json={"name": RESEARCHER_NAME, "address": RESEARCHER_IP}, timeout=8)
print(f"Create peer: {r.status_code} | {r.text[:120]}")

# List all peers and download conf for matching peer
r2 = s.get(f"{WG_EASY_URL}/api/wireguard/client", timeout=8)
peers = r2.json()
print(f"\nPeers on server: {len(peers)}")

for p in peers:
    print(f"  - name={p['name']} | addr={p.get('address')} | pubkey={p.get('publicKey','?')[:30]}...")
    if p["name"] != RESEARCHER_NAME:
        continue
    cid = p["id"]
    conf_r = s.get(f"{WG_EASY_URL}/api/wireguard/client/{cid}/configuration", timeout=8)
    if conf_r.status_code != 200:
        print(f"  ERROR: conf download failed HTTP {conf_r.status_code}")
        sys.exit(1)

    # Post-process: fix Address /24→/32, AllowedIPs, PersistentKeepalive
    conf = conf_r.text
    conf = re.sub(r'(Address\s*=\s*[\d\.]+)/\d+', r'\1/32', conf)
    conf = re.sub(r'AllowedIPs\s*=.*', f'AllowedIPs = {ALLOWED_IPS}', conf)
    if re.search(r'PersistentKeepalive\s*=', conf):
        conf = re.sub(r'PersistentKeepalive\s*=.*', f'PersistentKeepalive = {KEEPALIVE}', conf)
    else:
        conf = conf.rstrip() + f'\nPersistentKeepalive = {KEEPALIVE}\n'

    out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cypher.conf")
    with open(out_path, "w") as f:
        f.write(conf)

    print(f"\n========== COMPLETE .CONF (saved to {out_path}) ==========")
    print(conf)
    print("=" * 60)
    print("\nWINDOWS INSTRUCTIONS:")
    print("1. Open the WireGuard app")
    print("2. Click 'Add Tunnel' → 'Import tunnel(s) from file'")
    print(f"3. Select: {out_path}")
    print("4. Click Activate")
    print("5. Check Transfer: X B received (should increment)")
    print("6. Run: ping 10.100.0.1")
