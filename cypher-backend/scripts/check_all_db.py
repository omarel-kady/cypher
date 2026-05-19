import os
import sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Force standard output to handle UTF-8
sys.stdout.reconfigure(encoding='utf-8')

from app.database import SessionLocal
from app.models.user import User, Researcher
from app.models.program import Program
from app.models.application import Application, Program_Researcher
from app.models.org import Organization, Organization_Member
from app.utils.uuid_helpers import bin_to_uuid

db = SessionLocal()

print("=================== ORGANIZATIONS ===================")
orgs = db.query(Organization).all()
for org in orgs:
    print(f"\nOrg Name: {org.name} (ID: {bin_to_uuid(org.organization_id)})")
    members = db.query(Organization_Member).filter(Organization_Member.organization_id == org.organization_id).all()
    for m in members:
        u = db.query(User).filter(User.user_id == m.user_id).first()
        if u:
            print(f"  - Member: {repr(u.full_name)} ({u.email}), Active: {m.is_active}, Owner: {m.is_owner}")

print("\n=================== PROGRAMS ===================")
progs = db.query(Program).all()
for p in progs:
    org = db.query(Organization).filter(Organization.organization_id == p.organization_id).first()
    print(f"\nProgram: {p.title} (ID: {bin_to_uuid(p.program_id)})")
    print(f"  Owner Org: {org.name if org else 'N/A'}")
    print(f"  Visibility: {p.visibility}, Status: {p.status}")
    
    apps = db.query(Application).filter(Application.program_id == p.program_id).all()
    print(f"  Total Applications: {len(apps)}")
    for a in apps:
        res = db.query(Researcher).filter(Researcher.researcher_id == a.researcher_id).first()
        u = db.query(User).filter(User.user_id == res.user_id).first() if res else None
        print(f"    - App ID: {bin_to_uuid(a.application_id)}, Status: {a.status}")
        print(f"      Researcher: {repr(u.full_name) if u else 'N/A'} ({u.email if u else 'N/A'})")

db.close()
