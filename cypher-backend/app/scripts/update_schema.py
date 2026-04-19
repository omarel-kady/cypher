import os
import sys
from sqlalchemy import text

# Add project root to path
sys.path.append(os.getcwd())

from app.database import engine

def migrate():
    with engine.connect() as conn:
        print("Adding columns to triage_team...")
        try:
            conn.execute(text("ALTER TABLE triage_team ADD COLUMN is_active BOOLEAN DEFAULT TRUE NOT NULL;"))
            conn.commit()
        except Exception as e:
            print(f"Skipping triage_team.is_active: {e}")

        print("Adding columns to staff...")
        try:
            conn.execute(text("ALTER TABLE staff ADD COLUMN team_id UUID;"))
            conn.execute(text("ALTER TABLE staff ADD COLUMN role VARCHAR(50) DEFAULT 'MEMBER' NOT NULL;"))
            conn.execute(text("ALTER TABLE staff ADD COLUMN permission_level VARCHAR(50) DEFAULT 'READ_ONLY' NOT NULL;"))
            # Note: Using VARCHAR for Enums is safer for simple manual migrations if the enum types aren't predefined in DB
            conn.commit()
            print("Staff columns added.")
        except Exception as e:
            print(f"Skipping staff columns: {e}")

if __name__ == "__main__":
    migrate()
