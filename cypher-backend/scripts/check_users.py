import sys
import os

# Add the project root to sys.path to allow imports from app
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.database import SessionLocal
from app.models.user import User, Staff
from app.utils.security import verify_password

def check_users():
    try:
        with SessionLocal() as session:
            emails = [
                "eslam.nabil@cypher.platform",
                "noha.ali@cypher.platform",
                "hassan.mousa@cypher.platform",
                "triage@gmail.com",
                "support@gmail.com",
                "moderator@gmail.com"
            ]
            password = "test@1234"
            
            for email in emails:
                user = session.query(User).filter(User.email == email).first()
                if user:
                    pw_ok = verify_password(password, user.password_hash)
                    staff = session.query(Staff).filter(Staff.user_id == user.user_id).first()
                    print(f"Email: {email}")
                    print(f"  ID: {user.user_id}")
                    print(f"  Active: {user.is_active}")
                    print(f"  Verified: {user.is_verified}")
                    print(f"  Password OK: {pw_ok}")
                    print(f"  Staff Role: {staff.staff_type if staff else 'NONE'}")
                else:
                    print(f"Email: {email} - NOT FOUND")
                print("-" * 20)
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    check_users()
