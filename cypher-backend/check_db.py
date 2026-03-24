from app.database import engine
from sqlalchemy import text

with engine.connect() as conn:
    result = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='kyc_verification_report'"))
    cols = [r[0] for r in result.fetchall()]
    print("Columns in kyc_verification_report:", cols)
