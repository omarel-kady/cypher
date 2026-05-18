import requests
import os
from dotenv import load_dotenv

load_dotenv()

WG_EASY_URL = os.getenv("WG_EASY_URL", "http://35.202.69.61:51821")
PASSWORD = os.getenv("WG_EASY_PASSWORD", "")

s = requests.Session()
r = s.post(f"{WG_EASY_URL}/api/session", json={"password": PASSWORD}, timeout=8)
print("Auth:", r.status_code, r.json())

r2 = s.get(f"{WG_EASY_URL}/api/wireguard/client", timeout=8)
clients = r2.json()
print(f"Peers on server: {len(clients)}")

for c in clients:
    name = c["name"]
    cid = c["id"]
    print(f"\n  Peer: {name} | id: {cid[:8]}... | enabled: {c['enabled']}")
    conf_r = s.get(f"{WG_EASY_URL}/api/wireguard/client/{cid}/configuration", timeout=8)
    print(f"  Conf HTTP: {conf_r.status_code}")
    if conf_r.status_code == 200:
        print("  ---- CONF START ----")
        print(conf_r.text[:500])
        print("  ---- CONF END ----")
    else:
        print("  Body:", conf_r.text[:200])
