from app.database import SessionLocal
from sqlalchemy import text

def fix_seq():
    with SessionLocal() as session:
        session.execute(text("SELECT setval('organization_member_member_id_seq', COALESCE((SELECT MAX(member_id)+1 FROM organization_member), 1), false);"))
        session.commit()
        print("Sequence fixed.")

if __name__ == "__main__":
    fix_seq()
