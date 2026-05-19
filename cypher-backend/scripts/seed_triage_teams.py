from app.database import SessionLocal
from app.models.user import User, Staff, StaffType, TriageRole, TriagePermission
from app.models.triage import Triage_Team
from app.utils.security import hash_password
import uuid

def seed_triage_system():
    try:
        with SessionLocal() as session:
            # 1. Create Teams
            teams = ["ALPHA_SECTOR", "BETA_RESPONSE", "OMEGA_VULN_RESEARCH"]
            team_ids = []
            
            for tname in teams:
                team = session.query(Triage_Team).filter(Triage_Team.team_name == tname).first()
                if not team:
                    team = Triage_Team(team_name=tname)
                    session.add(team)
                    print(f"Created Team: {tname}")
                else:
                    print(f"Team {tname} already exists")
                session.flush()
                team_ids.append(team.triage_team_id)

            # 2. Create Staff Members
            staff_data = [
                ("triage_lead", "lead@cypher.platform", "Sector Lead", TriageRole.LEADER, team_ids[0]),
                ("triage_op1", "op1@cypher.platform", "Tactical Op 1", TriageRole.MEMBER, team_ids[0]),
                ("triage_op2", "op2@cypher.platform", "Tactical Op 2", TriageRole.MEMBER, team_ids[1]),
                ("unassigned_op", "unassigned@cypher.platform", "Reserve Operative", TriageRole.MEMBER, None),
            ]

            for username, email, name, role, team_id in staff_data:
                user = session.query(User).filter(User.email == email).first()
                if not user:
                    user = User(
                        username=username,
                        email=email,
                        full_name=name,
                        password_hash=hash_password("password123"),
                        user_type="STAFF",
                        is_active=True,
                        is_verified=True
                    )
                    session.add(user)
                    session.flush()
                    
                    staff = Staff(
                        user_id=user.user_id,
                        staff_type=StaffType.TRIAGE,
                        team_id=team_id,
                        role=role,
                        permission_level=TriagePermission.FULL_CONTROL if role == TriageRole.LEADER else TriagePermission.WRITE
                    )
                    session.add(staff)
                    print(f"Created Staff: {username} ({role})")
                else:
                    print(f"Staff {username} already exists")
            
            session.commit()
            print("Triage system seed complete.")
            
    except Exception as e:
        print(f"FAILED SEED: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    seed_triage_system()
