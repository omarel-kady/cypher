import os
import sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app.models.user import User, Researcher
from app.models.program import Program
from app.models.application import Application, Program_Researcher
from app.models.org import Organization, Organization_Member
from app.utils.uuid_helpers import bin_to_uuid

db = SessionLocal()

print("Searching for Programs/Applications matching 'Mobile App'...")
programs = db.query(Program).filter(Program.title.ilike("%Mobile App%")).all()
for p in programs:
    print(f"\n[PROGRAM]")
    print(f"  Title: {p.title}")
    print(f"  ID: {bin_to_uuid(p.program_id)}")
    print(f"  OrgID: {bin_to_uuid(p.organization_id)}")
    print(f"  Status: {p.status}")
    print(f"  Visibility: {p.visibility}")
    
    org = db.query(Organization).filter(Organization.organization_id == p.organization_id).first()
    if org:
        print(f"  Org Name: {org.name}")
        members = db.query(Organization_Member).filter(Organization_Member.organization_id == org.organization_id).all()
        for m in members:
            u = db.query(User).filter(User.user_id == m.user_id).first()
            if u:
                print(f"    Org Member: {u.full_name} ({u.email}), Active: {m.is_active}")
                
    apps = db.query(Application).filter(Application.program_id == p.program_id).all()
    print(f"  Total Applications: {len(apps)}")
    for a in apps:
        res = db.query(Researcher).filter(Researcher.researcher_id == a.researcher_id).first()
        u = db.query(User).filter(User.user_id == res.user_id).first() if res else None
        print(f"    App - ID: {bin_to_uuid(a.application_id)}, Status: {a.status}, Res: {u.full_name if u else 'N/A'} ({u.email if u else 'N/A'})")

db.close()
