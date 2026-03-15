"""
Comprehensive smoke test for all major backend endpoints.
"""
import requests

BASE = "http://localhost:8000"
token = None
results = []

def test(name, method, path, tok=None, **kwargs):
    try:
        h = {"Content-Type": "application/json"}
        if tok:
            h["Authorization"] = f"Bearer {tok}"
        r = getattr(requests, method)(f"{BASE}{path}", headers=h, timeout=5, **kwargs)
        status = "OK  " if r.status_code < 500 else "FAIL"
        results.append(f"{status} [{r.status_code}] {name}")
        if r.status_code >= 500:
            results.append(f"   -> {r.text[:300]}")
        return r
    except Exception as e:
        results.append(f"ERR  [???] {name}: {e}")
        return None

# Health
test("Health Check", "get", "/health")

# Auth - Login as admin
r = test("Admin Login", "post", "/auth/login",
         json={"email": "admin@cypher.platform", "password": "admin123"})

tok = None
if r and r.status_code == 200:
    tok = r.json().get("access_token")
    results.append(f"   -> Token acquired: {'YES' if tok else 'NO'}")
elif r:
    results.append(f"   -> Login error: {r.text[:200]}")

# Users
test("Get My Profile",           "get", "/users/me", tok=tok)
test("List Programs",            "get", "/programs?page=1&page_size=5", tok=tok)
test("Researcher Applications",  "get", "/researcher/applications", tok=tok)
test("List Reports",             "get", "/reports?page=1&page_size=5", tok=tok)
test("Triage Queue",             "get", "/triage/queue?page=1&page_size=5", tok=tok)
test("Get Wallet",               "get", "/wallet", tok=tok)
test("Wallet History",           "get", "/wallet/history?page=1&page_size=5", tok=tok)
test("Admin Stats",              "get", "/admin/stats", tok=tok)
test("Admin Users",              "get", "/admin/users?page=1&page_size=5", tok=tok)
test("Admin Documents",          "get", "/admin/documents?page=1&page_size=5", tok=tok)
test("Admin Audit Logs",         "get", "/admin/audit-logs?page=1&page_size=5", tok=tok)
test("Admin Disputes",           "get", "/admin/disputes?page=1&page_size=5", tok=tok)

print("\n=== SMOKE TEST RESULTS ===")
for line in results:
    print(line)
print("==========================")
fails = [l for l in results if l.startswith("FAIL") or l.startswith("ERR")]
print(f"\nTotal: {len(results)} checks, {len(fails)} failures")
