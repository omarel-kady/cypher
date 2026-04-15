import sys
import os

# Add the project root to sys.path to allow imports from app
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.database import SessionLocal
from app.models.user import User, Staff, StaffType, UserType
from app.utils.security import hash_password

def setup_staff():
    try:
        with SessionLocal() as session:
            password = "test@1234"
            pwd_hash = hash_password(password)
            
            # 1. Fix existing staff users
            existing_staff = [
                {"email": "eslam.nabil@cypher.platform", "name": "Eslam Nabil", "username": "eslam.nabil", "type": StaffType.TRIAGE},
                {"email": "noha.ali@cypher.platform", "name": "Noha Ali", "username": "noha.ali", "type": StaffType.SUPPORT},
                {"email": "hassan.mousa@cypher.platform", "name": "Hassan Mousa", "username": "hassan.mousa", "type": StaffType.MODERATOR},
            ]
            
            for staff_info in existing_staff:
                user = session.query(User).filter(User.email == staff_info["email"]).first()
                if user:
                    print(f"Updating password for {user.email}")
                    user.password_hash = pwd_hash
                    user.is_active = True
                    user.is_verified = True
                else:
                    print(f"User {staff_info['email']} not found, creating...")
                    user = User(
                        email=staff_info["email"],
                        password_hash=pwd_hash,
                        full_name=staff_info["name"],
                        username=staff_info["username"],
                        user_type=UserType.STAFF,
                        is_active=True,
                        is_verified=True
                    )
                    session.add(user)
                    session.flush()
                
                # Check if staff record exists
                staff_record = session.query(Staff).filter(Staff.user_id == user.user_id).first()
                if not staff_record:
                    print(f"Creating staff record for {user.email}")
                    staff_record = Staff(
                        user_id=user.user_id,
                        staff_type=staff_info["type"],
                        is_active=True
                    )
                    session.add(staff_record)
            
            # 2. Create new requested users
            new_requested = [
                {"email": "triage@gmail.com", "name": "New Triage", "username": "triage_gmail", "type": StaffType.TRIAGE},
                {"email": "support@gmail.com", "name": "New Support", "username": "support_gmail", "type": StaffType.SUPPORT},
                {"email": "moderator@gmail.com", "name": "New Moderator", "username": "moderator_gmail", "type": StaffType.MODERATOR},
            ]
            
            for staff_info in new_requested:
                user = session.query(User).filter(User.email == staff_info["email"]).first()
                if not user:
                    print(f"Creating new user {staff_info['email']}")
                    user = User(
                        email=staff_info["email"],
                        password_hash=pwd_hash,
                        full_name=staff_info["name"],
                        username=staff_info["username"],
                        user_type=UserType.STAFF,
                        is_active=True,
                        is_verified=True
                    )
                    session.add(user)
                    session.flush()
                else:
                    print(f"User {staff_info['email']} already exists, updating password.")
                    user.password_hash = pwd_hash
                    user.is_active = True
                    user.is_verified = True
                    user.user_type = UserType.STAFF
                
                # Check/Create staff record
                staff_record = session.query(Staff).filter(Staff.user_id == user.user_id).first()
                if not staff_record:
                    print(f"Creating staff record for {user.email}")
                    staff_record = Staff(
                        user_id=user.user_id,
                        staff_type=staff_info["type"],
                        is_active=True
                    )
                    session.add(staff_record)
                else:
                    print(f"Updating staff type for {user.email} to {staff_info['type']}")
                    staff_record.staff_type = staff_info["type"]
                    staff_record.is_active = True
            
            session.commit()
            print("Successfully completed setup.")
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    setup_staff()
