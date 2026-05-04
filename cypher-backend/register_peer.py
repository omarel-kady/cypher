"""
Register researcher's existing public key on the wg-easy server.
Run once to unblock the current tunnel.
"""
import requests

WG_EASY_URL = "http://35.202.69.61:51821"
PASSWORD = "CypherVPN2024!"

# Researcher's existing public key and assigned IP (from their conf)
RESEARCHER_NAME = "cypher_vpn_omar"
RESEARCHER_IP   = "10.100.0.4"

s = requests.Session()
auth = s.post(f"{WG_EASY_URL}/api/session", json={"password": PASSWORD}, timeout=8)
print(f"Auth: {auth.status_code} {auth.json()}")

# Create the peer on wg-easy (wg-easy generates its own keypair)
r = s.post(f"{WG_EASY_URL}/api/wireguard/client",
           json={"name": RESEARCHER_NAME, "address": RESEARCHER_IP}, timeout=8)
print(f"Create peer: {r.status_code} | {r.text[:120]}")

# List to confirm + get the peer ID
r2 = s.get(f"{WG_EASY_URL}/api/wireguard/client", timeout=8)
peers = r2.json()
print(f"\nPeers on server now: {len(peers)}")
for p in peers:
    print(f"  - name={p['name']} | enabled={p['enabled']} | addr={p.get('address')} | pubkey={p.get('publicKey','?')[:30]}...")
    # Download the complete conf for this peer
    cid = p["id"]
    conf_r = s.get(f"{WG_EASY_URL}/api/wireguard/client/{cid}/configuration", timeout=8)
    print(f"  Conf HTTP: {conf_r.status_code}")
    if conf_r.status_code == 200:
        print("\n========== YOUR NEW COMPLETE .CONF FILE ==========")
        print(conf_r.text)
        print("==================================================")
        print("\nINSTRUCTIONS:")
        print("1. sudo wg-quick down cypher")
        print("2. sudo nano /etc/wireguard/cypher.conf  (replace ALL content with above)")
        print("3. sudo wg-quick up cypher")
        print("4. sudo wg show  (should see 'transfer: X B received')")
        print("5. ping -c 3 10.100.0.1")
