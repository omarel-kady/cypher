from app.database import engine
from sqlalchemy import text

with engine.connect() as conn:
    print("Dropping existing ENUM types if any...")
    conn.execute(text("DROP TYPE IF EXISTS kycstatus CASCADE"))
    conn.execute(text("DROP TYPE IF EXISTS capturemethod CASCADE"))
    conn.commit()
    print("Done dropping ENUMs.")
