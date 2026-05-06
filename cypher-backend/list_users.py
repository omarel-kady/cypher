from sqlalchemy import create_engine, text

DATABASE_URL = "postgresql+psycopg2://postgres.lytvhqhvfuwetzzrokty:Cypher%40yofo4@aws-1-eu-west-1.pooler.supabase.com:6543/postgres"
engine = create_engine(DATABASE_URL)

with engine.connect() as conn:
    res = conn.execute(text("SELECT user_id, user_type, full_name, email FROM \"user\"")).fetchall()
    for u in res:
        print(u)
