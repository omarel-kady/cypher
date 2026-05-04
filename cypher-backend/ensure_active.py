from sqlalchemy import create_engine, text
import os
from dotenv import load_dotenv
import uuid

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/cypher"

engine = create_engine(DATABASE_URL)

researcher_id = 'fe04f4fc-35f4-40fa-95f1-f71d408de968'
program_ids = [
    '2dfeb22f-42e0-4f0a-ae1f-411d84857a51',
    '6491e774-35dd-4392-94f7-3b694a9c0680'
]

with engine.connect() as conn:
    for pid in program_ids:
        # Check if already enrolled
        res = conn.execute(text("SELECT status FROM public.program_researcher WHERE program_id = :pid AND researcher_id = :rid"), 
                           {"pid": pid, "rid": researcher_id}).fetchone()
        if not res:
            print(f"Enrolling researcher in program {pid}...")
            new_id = str(uuid.uuid4())
            conn.execute(text("""
                INSERT INTO public.program_researcher (program_researcher_id, program_id, researcher_id, status, joined_at, nda_status, nda_signed_at, mfa_confirmed, identity_revealed)
                VALUES (:nid, :pid, :rid, 'ACTIVE', NOW(), 'SIGNED', NOW(), true, false)
            """), {"nid": new_id, "pid": pid, "rid": researcher_id})
        elif res[0] != 'ACTIVE':
            print(f"Activating researcher in program {pid}...")
            conn.execute(text("""
                UPDATE public.program_researcher SET status = 'ACTIVE', nda_status = 'SIGNED', nda_signed_at = NOW(), mfa_confirmed = true, identity_revealed = false
                WHERE program_id = :pid AND researcher_id = :rid
            """), {"pid": pid, "rid": researcher_id})
        else:
            print(f"Researcher already active in program {pid}")
    conn.commit()
