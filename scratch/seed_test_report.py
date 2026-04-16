import os
import sys
import uuid
from datetime import datetime, timezone

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), 'cypher-backend'))

from dotenv import load_dotenv
load_dotenv(os.path.join(os.getcwd(), 'cypher-backend', '.env'))

from sqlalchemy import text
from app.database import SessionLocal

USER_ID = '4759434f-7924-4ff4-ae76-e866b5d0da7b'
PROGRAM_ID = '67bd4aa3-607b-4020-9ec1-bfea374e4611'

db = SessionLocal()
try:
    # 1. Ensure user is marked as RESEARCHER
    db.execute(text(f"UPDATE \"user\" SET user_type = 'RESEARCHER' WHERE user_id = '{USER_ID}'"))
    
    # 2. Create Researcher Profile
    db.execute(text(f"""
        INSERT INTO researcher (researcher_id, user_id, alias, reputation_score, total_earnings, onboarding_completed)
        VALUES ('{uuid.uuid4()}', '{USER_ID}', 'YoyoAgent', 100, '0.00', true)
        ON CONFLICT (user_id) DO UPDATE SET onboarding_completed = true
    """))
    
    # Get the researcher_id
    row = db.execute(text(f"SELECT researcher_id FROM researcher WHERE user_id = '{USER_ID}'")).fetchone()
    researcher_id = row[0]
    
    # 3. Create a Vulnerability Report
    report_id = str(uuid.uuid4())
    db.execute(text(f"""
        INSERT INTO vulnerability_report (report_id, researcher_id, program_id, title, overview, status, total_bugs_submitted, created_at, updated_at)
        VALUES (
            '{report_id}', 
            '{researcher_id}', 
            '{PROGRAM_ID}', 
            'Critical Structural Memory Leak', 
            'High-fidelity memory leak detected in the authentication stabilization layer.', 
            'IN_REVIEW', 
            1,
            '{datetime.now(timezone.utc).isoformat()}',
            '{datetime.now(timezone.utc).isoformat()}'
        )
    """))
    
    # 4. Create a Bug
    bug_id = str(uuid.uuid4())
    db.execute(text(f"""
        INSERT INTO bug (bug_id, report_id, bug_title, bug_type, bug_description, reported_severity, final_severity, status, created_at)
        VALUES (
            '{bug_id}', 
            '{report_id}', 
            'Memory Leak in Handshake Protocol', 
            'Insecure Memory Management', 
            'Handshake protocol fails to deallocate session buffers upon structural termination.', 
            'CRITICAL', 
            'CRITICAL', 
            'CONFIRMED', 
            '{datetime.now(timezone.utc).isoformat()}'
        )
    """))
    
    db.commit()
    print(f"Successfully created researcher profile, report {report_id}, and bug {bug_id} for user.")
except Exception as e:
    db.rollback()
    print(f"Error: {e}")
finally:
    db.close()
