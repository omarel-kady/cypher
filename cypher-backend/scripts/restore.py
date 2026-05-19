from app.database import engine
from sqlalchemy import text

with engine.connect() as conn:
    print("Restoring is_verified to True for all users...")
    conn.execute(text("UPDATE \"user\" SET is_verified = True"))
    conn.commit()
    print("Done! All users can log in again.")
