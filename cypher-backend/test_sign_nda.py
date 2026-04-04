import asyncio
import os
import sys

# Add the app to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models.user import User, UserType, Researcher
from app.models.program import Program
from app.models.application import Application, Program_Researcher, ApplicationStatus
from app.utils.uuid_helpers import generate_uuid_bin, bin_to_uuid
from datetime import datetime, timezone

client = TestClient(app)

print("Running manual TestClient against sign_nda...")

db = SessionLocal()

try:
    # 1. Setup a fake researcher and user
    user_id = generate_uuid_bin()
    u = User(user_id=user_id, username="test_researcher", email="test@ex.com", password_hash="123", full_name="Test R", user_type=UserType.RESEARCHER)
    db.add(u)
    
    res_id = generate_uuid_bin()
    r = Researcher(researcher_id=res_id, user_id=user_id)
    db.add(r)
    
    # 2. Setup a program
    prog_id = generate_uuid_bin()
    org_id = generate_uuid_bin()
    p = Program(program_id=prog_id, organization_id=org_id, title="Test Prog")
    db.add(p)
    
    # 3. Setup application
    app_id = generate_uuid_bin()
    a = Application(application_id=app_id, program_id=prog_id, researcher_id=res_id, status=ApplicationStatus.ACCEPTED, created_at=datetime.now())
    db.add(a)
    
    # 4. Setup Program_Researcher
    pr = Program_Researcher(program_id=prog_id, researcher_id=res_id)
    db.add(pr)
    
    db.commit()
    
    print(f"Setup complete. App id: {bin_to_uuid(app_id)}")
    
    # Let's override the dependency for current user
    def override_get_current_user():
        return u
        
    from app.dependencies import get_current_user
    app.dependency_overrides[get_current_user] = override_get_current_user

    # Execute request
    res = client.post(f"/applications/{bin_to_uuid(app_id)}/sign-nda", json={"agreed": True})
    print(f"Status Code: {res.status_code}")
    print(f"Response: {res.text}")

except Exception as e:
    import traceback
    traceback.print_exc()

finally:
    db.rollback()
    db.query(Program_Researcher).filter(Program_Researcher.program_id == prog_id).delete()
    db.query(Application).filter(Application.application_id == app_id).delete()
    db.query(Program).filter(Program.program_id == prog_id).delete()
    db.query(Researcher).filter(Researcher.researcher_id == res_id).delete()
    db.query(User).filter(User.user_id == user_id).delete()
    db.commit()
    db.close()
