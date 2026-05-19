"""Update admin password hash to use bcrypt."""
from app.database import SessionLocal
from app.models.user import User
from app.utils.security import hash_password, verify_password

with SessionLocal() as session:
    admin = session.query(User).filter(User.email == "admin@cypher.platform").first()
    if admin:
        new_hash = hash_password("admin123")
        admin.password_hash = new_hash
        session.commit()
        print(f"Password updated. Hash prefix: {new_hash[:20]}")
        # Verify it works
        ok = verify_password("admin123", new_hash)
        print(f"Verify OK: {ok}")
    else:
        print("Admin user not found!")
