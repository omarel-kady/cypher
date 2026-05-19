"""
Run this script to add FACE_ID to the mfa_method ENUM in PostgreSQL.
Usage: python apply_face_id_enum.py
"""
import sys
from app.database import engine

sql = """
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum
        WHERE enumlabel = 'FACE_ID'
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'mfamethod')
    ) THEN
        ALTER TYPE mfamethod ADD VALUE 'FACE_ID';
        RAISE NOTICE 'FACE_ID added to mfamethod enum';
    ELSE
        RAISE NOTICE 'FACE_ID already exists in mfamethod enum';
    END IF;
END
$$;
"""

try:
    with engine.connect() as conn:
        conn.execute(__import__('sqlalchemy').text(sql))
        conn.commit()
    print("✅ Done — FACE_ID is now in the mfamethod ENUM.")
except Exception as e:
    print(f"❌ Error: {e}", file=sys.stderr)
    sys.exit(1)
