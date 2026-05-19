from sqlalchemy import create_engine, text
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/cypher"

engine = create_engine(DATABASE_URL)

with engine.connect() as conn:
    # Find researcher
    res = conn.execute(text("SELECT user_id, email FROM public.user WHERE email = 'youssef.wael.eng@cypher-test.com'")).fetchone()
    if res:
        print(f"Researcher found: {res[0]} ({res[1]})")
        researcher_user_id = res[0]
        # Get researcher_id from public.researcher
        r_res = conn.execute(text("SELECT researcher_id FROM public.researcher WHERE user_id = :uid"), {"uid": researcher_user_id}).fetchone()
        if r_res:
            print(f"Researcher ID: {r_res[0]}")
            researcher_id = r_res[0]
        else:
            print("Researcher profile not found")
            researcher_id = None
    else:
        print("User not found")
        researcher_id = None

    # Find organization "blabn"
    org_res = conn.execute(text("SELECT organization_id, name FROM public.organization WHERE name ILIKE '%blabn%'")).fetchone()
    if org_res:
        print(f"Organization found: {org_res[0]} ({org_res[1]})")
        org_id = org_res[0]
        # Find programs for this org
        prog_res = conn.execute(text("SELECT program_id, title FROM public.program WHERE organization_id = :oid"), {"oid": org_id}).fetchall()
        for p in prog_res:
            print(f"Program: {p[0]} ({p[1]})")
    else:
        print("Organization 'blabn' not found")
