import logging
from app.database import engine
from sqlalchemy import text

logging.basicConfig(level=logging.INFO)

with engine.connect() as conn:
    print("Dropping KYC objects...")
    
    # 1. Drop the table
    conn.execute(text("DROP TABLE IF EXISTS kyc_verification_report CASCADE"))
    
    # 2. Drop the columns in other tables
    conn.execute(text("ALTER TABLE verification_document DROP COLUMN IF EXISTS kyc_report_id CASCADE"))
    conn.execute(text("ALTER TABLE verification_document DROP COLUMN IF EXISTS capture_method CASCADE"))
    
    conn.execute(text("ALTER TABLE researcher DROP COLUMN IF EXISTS date_of_birth CASCADE"))
    conn.execute(text("ALTER TABLE researcher DROP COLUMN IF EXISTS nationality CASCADE"))
    conn.execute(text("ALTER TABLE researcher DROP COLUMN IF EXISTS kyc_address CASCADE"))
    conn.execute(text("ALTER TABLE researcher DROP COLUMN IF EXISTS id_number CASCADE"))

    conn.execute(text("ALTER TABLE organization DROP COLUMN IF EXISTS registration_number CASCADE"))
    conn.execute(text("ALTER TABLE organization DROP COLUMN IF EXISTS registered_address CASCADE"))
    conn.execute(text("ALTER TABLE organization DROP COLUMN IF EXISTS legal_representative_name CASCADE"))
    
    # 3. Drop enums
    conn.execute(text("DROP TYPE IF EXISTS kycstatus CASCADE"))
    conn.execute(text("DROP TYPE IF EXISTS capturemethod CASCADE"))
    
    # 4. Reset alembic
    conn.execute(text("UPDATE alembic_version SET version_num = 'a351b1c66924'"))
    
    conn.commit()
    print("Cleanup done.")
