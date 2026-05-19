import os
import sys

# Add the app to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import text
from app.database import engine

print("Patching Program Tables...")

with engine.connect() as conn:
    try:
        # Add columns to program_setting
        print("Adding columns to program_setting...")
        conn.execute(text("ALTER TABLE program_setting ADD COLUMN IF NOT EXISTS safe_harbor BOOLEAN DEFAULT TRUE NOT NULL"))
        conn.execute(text("ALTER TABLE program_setting ADD COLUMN IF NOT EXISTS max_submissions_per_researcher INTEGER"))
        
        # Add columns to scope
        print("Adding columns to scope...")
        conn.execute(text("ALTER TABLE scope ADD COLUMN IF NOT EXISTS asset_type VARCHAR(50) DEFAULT 'URL' NOT NULL"))
        
        conn.commit()
        print("Database Patched Successfully!")
    except Exception as e:
        print(f"Error patching database: {e}")
