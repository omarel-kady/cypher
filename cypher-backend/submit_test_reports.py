from sqlalchemy import create_engine, text
import os
from dotenv import load_dotenv
import uuid
from datetime import datetime, timezone

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/cypher"

engine = create_engine(DATABASE_URL)

researcher_id = 'fe04f4fc-35f4-40fa-95f1-f71d408de968'
org_id = 'd537d964-ce82-4bf3-947b-17dc81ba350d'
program_ids = [
    '2dfeb22f-42e0-4f0a-ae1f-411d84857a51', # Blabn Alpha Core
    '6491e774-35dd-4392-94f7-3b694a9c0680'  # Blabn Core Security Program
]

with engine.connect() as conn:
    for i, pid in enumerate(program_ids):
        report_id = str(uuid.uuid4())
        bug_id = str(uuid.uuid4())
        invoice_id = str(uuid.uuid4())
        
        # 1. Create Report
        conn.execute(text("""
            INSERT INTO public.vulnerability_report (report_id, researcher_id, program_id, title, overview, status, submitted_at, created_at, updated_at, is_locked, total_bugs_submitted)
            VALUES (:rid, :rsid, :pid, :title, :overview, 'ACCEPTED', NOW(), NOW(), NOW(), true, 1)
        """), {
            "rid": report_id,
            "rsid": researcher_id,
            "pid": pid,
            "title": f"Critical Vulnerability in System {i+1}",
            "overview": "Detected a major security flaw in the core components.",
        })
        
        # 2. Create Bug
        conn.execute(text("""
            INSERT INTO public.bug (bug_id, report_id, bug_title, bug_type, bug_summary, bug_description, reported_severity, final_severity, status, final_cvss_score, finalized_at, asset_identifier, created_at)
            VALUES (:bid, :rid, :title, 'SQL_INJECTION', 'SQLi found', 'Detailed description here', 'CRITICAL', 'CRITICAL', 'CONFIRMED', '9.8', NOW(), 'core-api', NOW())
        """), {
            "bid": bug_id,
            "rid": report_id,
            "title": f"SQL Injection in endpoint {i+1}",
        })
        
        # 3. Create Invoice
        conn.execute(text("""
            INSERT INTO public.invoice (invoice_id, organization_id, program_id, researcher_id, report_id, total_bug_count, accepted_bug_count, total_bounty_amount, researcher_bounty_amount, currency, status, issued_at)
            VALUES (:iid, :oid, :pid, :rsid, :rid, 1, 1, 1000.00, 800.00, 'USD', 'SENT', NOW())
        """), {
            "iid": invoice_id,
            "oid": org_id,
            "pid": pid,
            "rsid": researcher_id,
            "rid": report_id,
        })
        
        print(f"Created report {report_id} and invoice {invoice_id} for program {pid}")
    
    conn.commit()
