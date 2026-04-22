import os
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    print("DATABASE_URL not found in .env")
    exit(1)

# SQLAlchemy for Postgres usually needs 'postgresql://' instead of 'postgresql+psycopg2://' for some drivers,
# but we'll use it as is if possible or adjust.
if DATABASE_URL.startswith("postgresql+psycopg2://"):
    engine_url = DATABASE_URL
else:
    engine_url = DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://")

engine = create_engine(engine_url)

try:
    with engine.connect() as connection:
        print("Dropping column 'alias' from table 'researcher'...")
        connection.execute(text("ALTER TABLE researcher DROP COLUMN IF EXISTS alias;"))
        connection.commit()
        print("Successfully dropped column 'alias'.")
except Exception as e:
    print(f"Error: {e}")
