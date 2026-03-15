"""Get full error details from login attempt."""
import requests

r = requests.post("http://localhost:8000/auth/login", 
    json={"email":"admin@cypher.platform","password":"admin123"},
    headers={"Content-Type":"application/json"},
    timeout=10)
print(f"Status: {r.status_code}")
print(f"Response: {r.text}")
print(f"Headers: {dict(r.headers)}")
