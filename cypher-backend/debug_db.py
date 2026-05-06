from sqlalchemy import create_engine, text
import json

DATABASE_URL = "postgresql+psycopg2://postgres.lytvhqhvfuwetzzrokty:Cypher%40yofo4@aws-1-eu-west-1.pooler.supabase.com:6543/postgres"
engine = create_engine(DATABASE_URL)

with engine.connect() as conn:
    # Check program
    res = conn.execute(text("SELECT program_id, organization_id, vpn_mode FROM program WHERE program_id = '0f205c75-0587-4e8e-8386-8359acefb865'")).fetchone()
    print(f"PROGRAM: {res}")
    
    # Check users and org membership
    res = conn.execute(text("SELECT user_id, user_type, full_name FROM \"user\" WHERE full_name LIKE '%YOUSSEF%'")).fetchall()
    print(f"USERS: {res}")
    
    if res:
        uid = res[0][0]
        res = conn.execute(text(f"SELECT * FROM organization_member WHERE user_id = '{uid}'")).fetchall()
        print(f"ORG_MEMBERSHIP: {res}")
