"""
Seed the ML training dataset from multiple public vulnerability sources.

Sources:
  1. NVD (National Vulnerability Database) — CVEs with CVSS scores + CWE types
  2. CISA KEV (Known Exploited Vulnerabilities) — high-signal critical/high entries

Usage:
    cd cypher-backend
    venv/Scripts/activate
    python scripts/seed_ml_training_data.py

    # Train immediately after seeding:
    python scripts/seed_ml_training_data.py --train

    # Limit download size (default: 10000 CVEs from NVD):
    python scripts/seed_ml_training_data.py --max 5000 --train
"""

import os
import csv
import time
import argparse
import logging
import requests

logging.basicConfig(level=logging.INFO, format="%(asctime)s  %(levelname)s  %(message)s")
log = logging.getLogger(__name__)

# ── Output path ───────────────────────────────────────────────────────────────
DATA_DIR  = os.path.join(os.path.dirname(__file__), "..", "ML_Cypher", "data")
OUT_PATH  = os.path.normpath(os.path.join(DATA_DIR, "pending_training.csv"))
FIELDNAMES = ["description", "bug_type", "cwe_type", "final_severity"]

# ── CVSS → severity mapping ───────────────────────────────────────────────────
def cvss_to_severity(score: float) -> str:
    if score >= 9.0:  return "CRITICAL"
    if score >= 7.0:  return "HIGH"
    if score >= 4.0:  return "MEDIUM"
    if score >  0.0:  return "LOW"
    return "LOW"

# ── CWE → bug_type mapping ────────────────────────────────────────────────────
CWE_TO_BUG_TYPE = {
    "CWE-79":   "XSS",
    "CWE-89":   "SQL Injection",
    "CWE-78":   "Command Injection",
    "CWE-77":   "Command Injection",
    "CWE-94":   "Code Injection",
    "CWE-434":  "File Upload",
    "CWE-22":   "Path Traversal",
    "CWE-23":   "Path Traversal",
    "CWE-36":   "Path Traversal",
    "CWE-352":  "CSRF",
    "CWE-601":  "Open Redirect",
    "CWE-918":  "SSRF",
    "CWE-611":  "XXE",
    "CWE-502":  "Insecure Deserialization",
    "CWE-287":  "Authentication Bypass",
    "CWE-306":  "Authentication Bypass",
    "CWE-798":  "Hardcoded Credentials",
    "CWE-269":  "Privilege Escalation",
    "CWE-284":  "Broken Access Control",
    "CWE-285":  "Broken Access Control",
    "CWE-639":  "IDOR",
    "CWE-200":  "Information Disclosure",
    "CWE-209":  "Information Disclosure",
    "CWE-312":  "Sensitive Data Exposure",
    "CWE-319":  "Sensitive Data Exposure",
    "CWE-326":  "Weak Cryptography",
    "CWE-327":  "Weak Cryptography",
    "CWE-330":  "Weak Randomness",
    "CWE-295":  "Certificate Validation",
    "CWE-476":  "Null Dereference",
    "CWE-125":  "Memory Corruption",
    "CWE-787":  "Memory Corruption",
    "CWE-119":  "Buffer Overflow",
    "CWE-120":  "Buffer Overflow",
    "CWE-416":  "Use After Free",
    "CWE-362":  "Race Condition",
    "CWE-400":  "DoS",
    "CWE-770":  "DoS",
    "CWE-1333": "ReDoS",
    "CWE-20":   "Input Validation",
    "CWE-116":  "Encoding Issue",
    "CWE-384":  "Session Fixation",
    "CWE-613":  "Session Management",
    "CWE-732":  "Insecure Permissions",
    "CWE-706":  "Insecure Permissions",
}

def cwe_to_bug_type(cwe: str) -> str:
    return CWE_TO_BUG_TYPE.get(cwe, "Other")


# ─────────────────────────────────────────────────────────────────────────────
# Source 1 — NVD CVE API v2
# ─────────────────────────────────────────────────────────────────────────────
NVD_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0"
NVD_PAGE = 2000   # max per request
NVD_DELAY = 6     # seconds between requests (rate limit: 5 req/30s without key)

def _best_cvss(metrics: dict) -> float | None:
    """Extract highest-version CVSS base score available."""
    for key in ("cvssMetricV31", "cvssMetricV30", "cvssMetricV2"):
        entries = metrics.get(key, [])
        if entries:
            try:
                return float(entries[0]["cvssData"]["baseScore"])
            except (KeyError, TypeError, ValueError):
                pass
    return None

def fetch_nvd(max_records: int) -> list[dict]:
    rows = []
    start = 0
    total = None

    log.info(f"[NVD] Starting download — target: {max_records} records")

    while True:
        if total is not None and start >= total:
            break
        if len(rows) >= max_records:
            break

        params = {"startIndex": start, "resultsPerPage": NVD_PAGE}
        try:
            resp = requests.get(NVD_URL, params=params, timeout=30)
            resp.raise_for_status()
            data = resp.json()
        except Exception as e:
            log.error(f"[NVD] Request failed at startIndex={start}: {e}")
            break

        if total is None:
            total = data.get("totalResults", 0)
            log.info(f"[NVD] Total CVEs in database: {total:,}")

        vulns = data.get("vulnerabilities", [])
        if not vulns:
            break

        for v in vulns:
            cve = v.get("cve", {})

            # English description
            desc = next(
                (d["value"] for d in cve.get("descriptions", []) if d.get("lang") == "en"),
                None
            )
            if not desc or len(desc) < 20:
                continue

            # CVSS score
            metrics = cve.get("metrics", {})
            score = _best_cvss(metrics)
            if score is None:
                continue

            # CWE
            cwe = ""
            for weakness in cve.get("weaknesses", []):
                for wd in weakness.get("description", []):
                    val = wd.get("value", "")
                    if val.startswith("CWE-") and not val.startswith("CWE-Other") and not val.startswith("CWE-NVD"):
                        cwe = val
                        break
                if cwe:
                    break

            rows.append({
                "description":    desc,
                "bug_type":       cwe_to_bug_type(cwe),
                "cwe_type":       cwe,
                "final_severity": cvss_to_severity(score),
            })

            if len(rows) >= max_records:
                break

        log.info(f"[NVD] Downloaded {len(rows):,} usable records (page startIndex={start})")
        start += NVD_PAGE

        if len(rows) < max_records:
            time.sleep(NVD_DELAY)

    return rows


# ─────────────────────────────────────────────────────────────────────────────
# Source 2 — CISA Known Exploited Vulnerabilities (KEV)
# ─────────────────────────────────────────────────────────────────────────────
CISA_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"

def fetch_cisa_kev() -> list[dict]:
    """
    CISA KEV are all actively exploited — treat as CRITICAL/HIGH.
    Each entry has a short description and vulnerability name.
    """
    rows = []
    try:
        log.info("[CISA KEV] Downloading known exploited vulnerabilities...")
        resp = requests.get(CISA_URL, timeout=30)
        resp.raise_for_status()
        data = resp.json()
    except Exception as e:
        log.warning(f"[CISA KEV] Skipping — download failed: {e}")
        return rows

    for vuln in data.get("vulnerabilities", []):
        name  = vuln.get("vulnerabilityName", "")
        notes = vuln.get("shortDescription", "") or vuln.get("notes", "")
        desc  = f"{name}. {notes}".strip(". ")
        if len(desc) < 15:
            continue

        # All KEV entries are actively exploited — bias toward CRITICAL/HIGH
        rows.append({
            "description":    desc,
            "bug_type":       "Other",
            "cwe_type":       "",
            "final_severity": "CRITICAL",
        })

    log.info(f"[CISA KEV] Got {len(rows)} entries")
    return rows


# ─────────────────────────────────────────────────────────────────────────────
# Write CSV
# ─────────────────────────────────────────────────────────────────────────────
def write_csv(rows: list[dict]) -> int:
    os.makedirs(DATA_DIR, exist_ok=True)

    # Deduplicate by description
    seen = set()
    unique = []
    for r in rows:
        key = r["description"][:120]
        if key not in seen:
            seen.add(key)
            unique.append(r)

    with open(OUT_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDNAMES)
        writer.writeheader()
        writer.writerows(unique)

    # Print class distribution
    from collections import Counter
    dist = Counter(r["final_severity"] for r in unique)
    log.info(f"[CSV] Wrote {len(unique):,} rows → {OUT_PATH}")
    log.info(f"[CSV] Label distribution: {dict(dist)}")
    return len(unique)

# ── Source 3 — Local NVD JSON Samples (2021-2025) ─────────────────────────────
LOCAL_NVD_FILES = [
    os.path.normpath(os.path.join(DATA_DIR, f"nvdcve-2.0-{yr}.json"))
    for yr in range(2021, 2026)
]

def parse_local_nvd_files() -> list[dict]:
    rows = []
    log.info("[LOCAL NVD] Starting local NVD JSON scan (2021-2025)...")
    import json
    for path in LOCAL_NVD_FILES:
        if not os.path.exists(path):
            log.warning(f"[LOCAL NVD] Not found: {path}")
            continue
        log.info(f"[LOCAL NVD] Parsing {os.path.basename(path)} ...")
        try:
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
            for v in data.get("vulnerabilities", []):
                cve = v.get("cve", {})
                desc = next((d["value"] for d in cve.get("descriptions", []) if d.get("lang") == "en"), None)
                if not desc or len(desc) < 20:
                    continue
                score = _best_cvss(cve.get("metrics", {}))
                if score is None:
                    continue
                cwe = ""
                for weakness in cve.get("weaknesses", []):
                    for wd in weakness.get("description", []):
                        val = wd.get("value", "")
                        if val.startswith("CWE-") and "NVD" not in val and "Other" not in val:
                            cwe = val
                            break
                    if cwe:
                        break
                rows.append({
                    "description":    desc,
                    "bug_type":       cwe_to_bug_type(cwe),
                    "cwe_type":       cwe,
                    "final_severity": cvss_to_severity(score),
                })
            log.info(f"[LOCAL NVD] {os.path.basename(path)}: {len(rows)} cumulative rows found")
        except Exception as e:
            log.error(f"[LOCAL NVD] Failed to parse {path}: {e}")
    return rows


# ── Source 4 — HackerOne Hacktivity Scraper ──────────────────────────────────
H1_URL   = "https://hackerone.com/graphql"
H1_QUERY = """
query($cursor: String) {
  hacktivity_items(
    secure_order_by: {latest_disclosable_activity_at: {_direction: DESC}}
    where: {report: {disclosed_at: {_is_null: false}}}
    count: 100  cursor: $cursor
  ) {
    edges {
      node {
        ... on Disclosed {
          report {
            title
            severity { rating }
            weakness { external_id name }
            vulnerability_information
          }
        }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}
"""
H1_SEV_MAP = {"critical":"CRITICAL","high":"HIGH","medium":"MEDIUM","low":"LOW","none":"LOW"}

def fetch_hackerone(max_records: int = 20000) -> list[dict]:
    rows, cursor = [], None
    headers = {"Content-Type":"application/json","User-Agent":"Mozilla/5.0"}
    log.info(f"[H1] Fetching up to {max_records} disclosed reports via GraphQL...")
    
    while len(rows) < max_records:
        payload = {"query": H1_QUERY, "variables": {"cursor": cursor}}
        try:
            resp = requests.post(H1_URL, json=payload, headers=headers, timeout=30)
            resp.raise_for_status()
            data = resp.json()
        except Exception as e:
            log.warning(f"[H1] Request failed: {e}")
            break
            
        items = data.get("data", {}).get("hacktivity_items", {})
        edges = items.get("edges", [])
        if not edges:
            break
            
        for edge in edges:
            node = edge.get("node") or {}
            report = node.get("report") or {}
            sev_rating = (report.get("severity") or {}).get("rating","").lower()
            sev = H1_SEV_MAP.get(sev_rating)
            if not sev:
                continue
            
            title    = report.get("title","")
            vuln_txt = (report.get("vulnerability_information") or "")[:500]
            desc = f"{title}. {vuln_txt}".strip(". ")
            if len(desc) < 20: 
                continue
                
            weakness = report.get("weakness") or {}
            cwe = weakness.get("external_id","") or ""
            
            rows.append({
                "description": desc,
                "bug_type":    cwe_to_bug_type(cwe) if cwe else (weakness.get("name","Other")),
                "cwe_type":    cwe,
                "final_severity": sev
            })
            if len(rows) >= max_records:
                break
                
        page_info = items.get("pageInfo",{})
        if not page_info.get("hasNextPage"):
            break
        cursor = page_info.get("endCursor")
        log.info(f"[H1] Progress: {len(rows)} reports collected...")
        time.sleep(1.0) # Respectful throttle
        
    log.info(f"[H1] Collection complete: {len(rows)} reports")
    return rows


# ─────────────────────────────────────────────────────────────────────────────
# Main
# ─────────────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="Seed ML training data from multiple sources")
    parser.add_argument("--max",      type=int, default=10000, help="Max CVEs to download from NVD API")
    parser.add_argument("--h1",       action="store_true",     help="Enable HackerOne scraping")
    parser.add_argument("--h1-max",   type=int, default=20000, help="Max H1 reports to collect")
    parser.add_argument("--no-local", action="store_true",     help="Skip local NVD files")
    parser.add_argument("--train",    action="store_true",     help="Train immediately after seeding")
    args = parser.parse_args()

    all_rows = []

    # Source 1: Local NVD (Fastest, largest)
    if not args.no_local:
        local_rows = parse_local_nvd_files()
        all_rows.extend(local_rows)

    # Source 2: NVD API
    if args.max > 0:
        nvd_rows = fetch_nvd(args.max)
        all_rows.extend(nvd_rows)

    # Source 3: CISA KEV
    kev_rows = fetch_cisa_kev()
    all_rows.extend(kev_rows)

    # Source 4: HackerOne
    if args.h1:
        h1_rows = fetch_hackerone(args.h1_max)
        all_rows.extend(h1_rows)

    if not all_rows:
        log.error("No data collected — aborting")
        return

    total = write_csv(all_rows)
    log.info(f"[DONE] Total training samples: {total:,}")

    if args.train:
        log.info("[TRAIN] Starting model training...")
        import sys
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
        from ML_Cypher.train_advanced_model import train_advanced_model
        metrics = train_advanced_model()
        log.info(f"[TRAIN] Complete — accuracy={metrics['accuracy']:.1%}, samples={metrics['samples']:,}")


if __name__ == "__main__":
    main()
