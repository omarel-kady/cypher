import os
import sys
from sqlalchemy import create_url, create_engine, text

DATABASE_URL = "postgresql+psycopg2://postgres.lytvhqhvfuwetzzrokty:Cypher%40yofo4@aws-1-eu-west-1.pooler.supabase.com:6543/postgres"

engine = create_engine(DATABASE_URL)
with engine.connect() as conn:
    res = conn.execute(text("SELECT vpn_mode FROM program WHERE program_id = '0f205c75-0587-4e8e-8386-8359acefb865'")).fetchone()
    print(f"VPN_MODE: {res[0] if res else 'NOT FOUND'}")
