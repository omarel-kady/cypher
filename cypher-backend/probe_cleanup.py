import requests
s = requests.Session()
s.post('http://35.202.69.61:51821/api/session', json={'password':'CypherVPN2024!'}, timeout=8)

r = s.get('http://35.202.69.61:51821/api/wireguard/client', timeout=5)
clients = r.json()
print('Current peers:', [(c['name'], c['id']) for c in clients])

for c in clients:
    if c['name'] == 'cypher_test_probe':
        cid = c['id']
        rd = s.delete(f'http://35.202.69.61:51821/api/wireguard/client/{cid}', timeout=5)
        print('Delete status:', rd.status_code, rd.text[:100])

r2 = s.get('http://35.202.69.61:51821/api/wireguard/client', timeout=5)
print('After cleanup:', [c['name'] for c in r2.json()])
