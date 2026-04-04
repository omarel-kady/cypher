import os
import sys

# Add the app to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import text
from app.database import engine

print("Patching Database Enum Type...")

with engine.connect() as conn:
    try:
        # Patching PostgreSQL enum
        conn.execute(text("ALTER TYPE programresearcherstatus ADD VALUE IF NOT EXISTS 'PENDING_ESCROW'"))
        conn.commit()
        print("Enum Patched Successfully!")
    except Exception as e:
        print(f"Error (might not be postgres or already exists): {e}")

