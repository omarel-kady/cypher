import os
import sys
from datetime import datetime, timezone
from sqlalchemy.orm import Session

# Add project root to path
sys.path.append(os.getcwd())

from app.database import SessionLocal, engine
from app.models.user import User, UserType, Staff, StaffType, TriageRole, TriagePermission
from app.models.triage import Triage_Team
from app.utils.uuid_helpers import generate_uuid_bin

# Password hashing
from passlib.context import CryptContext
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def seed():
    db = SessionLocal()
    
    # 1. Create Teams
    team1 = db.query(Triage_Team).filter(Triage_Team.team_name == "Trigger Team 1").first()
    if not team1:
        team1 = Triage_Team(team_name="Trigger Team 1")
        db.add(team1)
    
    team2 = db.query(Triage_Team).filter(Triage_Team.team_name == "Trigger Team 2").first()
    if not team2:
        team2 = Triage_Team(team_name="Trigger Team 2")
        db.add(team2)
    
    db.commit()
    db.refresh(team1)
    db.refresh(team2)

    password_hash = pwd_context.hash("CypherTeam@2026")

    # 2. Setup Team 1
    # Leader
    l1_user = db.query(User).filter(User.email == "trig_lead_1@gmail.com").first()
    if not l1_user:
        l1_user = User(
            email="trig_lead_1@gmail.com",
            password_hash=password_hash,
            full_name="Lead One",
            username="trig_lead_1",
            user_type=UserType.STAFF,
            is_active=True,
            is_verified=True
        )
        db.add(l1_user)
        db.commit()
        db.refresh(l1_user)
    
    l1_staff = db.query(Staff).filter(Staff.user_id == l1_user.user_id).first()
    if not l1_staff:
        l1_staff = Staff(
            user_id=l1_user.user_id,
            staff_type=StaffType.TRIAGE,
            team_id=team1.triage_team_id,
            role=TriageRole.LEADER,
            permission_level=TriagePermission.FULL_CONTROL
        )
        db.add(l1_staff)

    # Members T1
    for i in range(1, 3):
        email = f"trig_m1_{i}@gmail.com"
        m_user = db.query(User).filter(User.email == email).first()
        if not m_user:
            m_user = User(
                email=email,
                password_hash=password_hash,
                full_name=f"Member T1-{i}",
                username=f"trig_m1_{i}",
                user_type=UserType.STAFF,
                is_active=True,
                is_verified=True
            )
            db.add(m_user)
            db.commit()
            db.refresh(m_user)
        
        m_staff = db.query(Staff).filter(Staff.user_id == m_user.user_id).first()
        if not m_staff:
            m_staff = Staff(
                user_id=m_user.user_id,
                staff_type=StaffType.TRIAGE,
                team_id=team1.triage_team_id,
                role=TriageRole.MEMBER,
                permission_level=TriagePermission.READ_ONLY
            )
            db.add(m_staff)

    # 3. Setup Team 2
    # Leader
    l2_user = db.query(User).filter(User.email == "trig_lead_2@gmail.com").first()
    if not l2_user:
        l2_user = User(
            email="trig_lead_2@gmail.com",
            password_hash=password_hash,
            full_name="Lead Two",
            username="trig_lead_2",
            user_type=UserType.STAFF,
            is_active=True,
            is_verified=True
        )
        db.add(l2_user)
        db.commit()
        db.refresh(l2_user)
    
    l2_staff = db.query(Staff).filter(Staff.user_id == l2_user.user_id).first()
    if not l2_staff:
        l2_staff = Staff(
            user_id=l2_user.user_id,
            staff_type=StaffType.TRIAGE,
            team_id=team2.triage_team_id,
            role=TriageRole.LEADER,
            permission_level=TriagePermission.FULL_CONTROL
        )
        db.add(l2_staff)

    # Members T2
    for i in range(1, 3):
        email = f"trig_m2_{i}@gmail.com"
        m_user = db.query(User).filter(User.email == email).first()
        if not m_user:
            m_user = User(
                email=email,
                password_hash=password_hash,
                full_name=f"Member T2-{i}",
                username=f"trig_m2_{i}",
                user_type=UserType.STAFF,
                is_active=True,
                is_verified=True
            )
            db.add(m_user)
            db.commit()
            db.refresh(m_user)
        
        m_staff = db.query(Staff).filter(Staff.user_id == m_user.user_id).first()
        if not m_staff:
            m_staff = Staff(
                user_id=m_user.user_id,
                staff_type=StaffType.TRIAGE,
                team_id=team2.triage_team_id,
                role=TriageRole.MEMBER,
                permission_level=TriagePermission.READ_ONLY
            )
            db.add(m_staff)

    db.commit()
    print("Seeding completed successfully.")

if __name__ == "__main__":
    seed()
