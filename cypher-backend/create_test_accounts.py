from app.database import SessionLocal
from app.models.user import User, UserType, AdminLevel, Admin, Researcher, Staff, StaffType
from app.models.org import Organization, Organization_Member, OrgVerifiedStatus
from app.utils.security import hash_password

def create_test_accounts():
    try:
        with SessionLocal() as session:
            print("Creating test accounts...")

            # 1. Admin
            admin_email = "test_admin@cypher.platform"
            if not session.query(User).filter(User.email == admin_email).first():
                admin_user = User(
                    username="TestAdmin",
                    email=admin_email,
                    full_name="Test Admin",
                    password_hash=hash_password("password123"),
                    user_type=UserType.ADMIN,
                    is_active=True,
                    is_verified=True
                )
                session.add(admin_user)
                session.flush()
                
                admin_role = Admin(
                    user_id=admin_user.user_id,
                    admin_level=AdminLevel.SUPER_ADMIN
                )
                session.add(admin_role)
                print(f"Created Admin: {admin_email}")
            else:
                print(f"Admin already exists: {admin_email}")

            # 2. Triage
            triage_email = "test_triage@cypher.platform"
            if not session.query(User).filter(User.email == triage_email).first():
                triage_user = User(
                    username="TestTriage",
                    email=triage_email,
                    full_name="Test Triage",
                    password_hash=hash_password("password123"),
                    user_type=UserType.STAFF,
                    is_active=True,
                    is_verified=True
                )
                session.add(triage_user)
                session.flush()

                triage_role = Staff(
                    user_id=triage_user.user_id,
                    staff_type=StaffType.TRIAGE
                )
                session.add(triage_role)
                print(f"Created Triage: {triage_email}")
            else:
                print(f"Triage already exists: {triage_email}")

            # 3. Researcher
            researcher_email = "test_researcher@cypher.platform"
            if not session.query(User).filter(User.email == researcher_email).first():
                researcher_user = User(
                    username="TestResearcher",
                    email=researcher_email,
                    full_name="Test Researcher",
                    password_hash=hash_password("password123"),
                    user_type=UserType.RESEARCHER,
                    is_active=True,
                    is_verified=True
                )
                session.add(researcher_user)
                session.flush()

                researcher_profile = Researcher(
                    user_id=researcher_user.user_id,
                    bio="Test researcher bio",
                    reputation_score=100,
                    onboarding_completed=True
                )
                session.add(researcher_profile)
                print(f"Created Researcher: {researcher_email}")
            else:
                print(f"Researcher already exists: {researcher_email}")

            # 4. Organization
            org_email = "test_org@cypher.platform"
            if not session.query(User).filter(User.email == org_email).first():
                org_user = User(
                    username="TestOrgOwner",
                    email=org_email,
                    full_name="Test Org Owner",
                    password_hash=hash_password("password123"),
                    user_type=UserType.ORG_MEMBER,
                    is_active=True,
                    is_verified=True
                )
                session.add(org_user)
                session.flush()

                org = Organization(
                    owner_id=org_user.user_id,
                    name="Test Organization",
                    description="Test organization description",
                    verified_status=OrgVerifiedStatus.VERIFIED,
                    onboarding_completed=True
                )
                session.add(org)
                session.flush()

                org_member = Organization_Member(
                    organization_id=org.organization_id,
                    user_id=org_user.user_id,
                    is_active=True,
                    is_owner=True
                )
                session.add(org_member)
                print(f"Created Organization User: {org_email}")
            else:
                print(f"Organization User already exists: {org_email}")

            session.commit()
            print("All test accounts have been created/verified successfully with password 'password123'.")
    except Exception as e:
        print(f"Error creating accounts: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    create_test_accounts()
