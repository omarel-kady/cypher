from app.database import engine
from sqlalchemy import text

with engine.connect() as conn:
    print("Resetting is_verified to False for all users so you can test the new KYC pipeline...")
    conn.execute(text("UPDATE \"user\" SET is_verified = False"))
    conn.commit()
    print("Done! All users are now unverified.")
