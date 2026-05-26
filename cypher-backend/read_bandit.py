import json
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
with open('bandit_results.json', 'r') as f:
    data = json.load(f)
    for res in data['results']:
        if res['issue_severity'] in ['HIGH', 'MEDIUM']:
            print(f"File: {res['filename']}:{res['line_number']}")
            print(f"Issue: {res['issue_text']}")
            print(f"Severity: {res['issue_severity']}")
            print(f"Code: {res['code']}")
            print('-'*40)
