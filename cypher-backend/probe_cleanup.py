import requests
import os
from dotenv import load_dotenv

load_dotenv()

WG_EASY_URL = os.getenv("WG_EASY_URL", "http://35.202.69.61:51821")
WG_EASY_PASSWORD = os.getenv("WG_EASY_PASSWORD", "")

s = requests.Session()
s.post(f'{WG_EASY_URL}/api/session', json={'password': WG_EASY_PASSWORD}, timeout=8)

r = s.get(f'{WG_EASY_URL}/api/wireguard/client', timeout=5)
clients = r.json()
print('Current peers:', [(c['name'], c['id']) for c in clients])

for c in clients:
    if c['name'] == 'cypher_test_probe':
        cid = c['id']
        rd = s.delete(f'{WG_EASY_URL}/api/wireguard/client/{cid}', timeout=5)
        print('Delete status:', rd.status_code, rd.text[:100])

r2 = s.get(f'{WG_EASY_URL}/api/wireguard/client', timeout=5)
print('After cleanup:', [c['name'] for c in r2.json()])
