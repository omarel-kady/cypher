from app.database import engine
from sqlalchemy import text

with engine.connect() as conn:
    result = conn.execute(text("SELECT email FROM \"user\" WHERE user_type='ADMIN'"))
    admins = [r[0] for r in result.fetchall()]
    print("Admin accounts:", admins)
