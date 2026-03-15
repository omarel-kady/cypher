"""Manually verify and activate a user account by email."""
from app.database import SessionLocal
from app.models.user import User

target_email = "omar.h.elkady@hotmail.com"

with SessionLocal() as session:
    user = session.query(User).filter(User.email == target_email).first()
    if user:
        user.is_active = True
        user.is_verified = True
        session.commit()
        print(f"SUCCESS: User '{user.username}' ({user.email}) is now verified and active.")
        print(f"  is_active:   {user.is_active}")
        print(f"  is_verified: {user.is_verified}")
    else:
        print(f"ERROR: User with email '{target_email}' not found.")
        # List all users
        all_users = session.query(User).all()
        print(f"\nAll users in DB:")
        for u in all_users:
            print(f"  - {u.email} [{u.user_type}] active={u.is_active}")
