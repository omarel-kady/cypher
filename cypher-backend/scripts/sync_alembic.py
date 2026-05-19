from app.database import engine
from sqlalchemy import text

with engine.connect() as conn:
    print("Forcing alembic_version to b8b205da78a7...")
    conn.execute(text("UPDATE alembic_version SET version_num = 'b8b205da78a7'"))
    conn.commit()
    print("Done.")
