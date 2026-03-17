import time
import sys
import psycopg2
from app.config import settings

max_retries = 30

# Convert SQLAlchemy URL to plain psycopg2 DSN
dsn = settings.DATABASE_URL.replace("postgresql+psycopg2://", "postgresql://")

for i in range(max_retries):
    try:
        conn = psycopg2.connect(dsn)
        conn.close()
        print("Database is up!")
        sys.exit(0)
    except Exception as e:
        print(f"Waiting for database... ({i+1}/{max_retries}) | Error: {e}")
        time.sleep(2)

print("Database did not become available in time.")
sys.exit(1)
