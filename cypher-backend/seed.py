from app.database import SessionLocal
from app.models.user import User
from passlib.hash import pbkdf2_sha256

def seed_admin():
    try:
        with SessionLocal() as session:
            # Check if admin exists
            admin = session.query(User).filter(User.email == "admin@cypher.platform").first()
            
            if not admin:
                print("Creating default admin user: admin@cypher.platform / admin123")
                new_admin = User(
                    username="CypherAdmin",
                    email="admin@cypher.platform",
                    full_name="Cypher Administrator",
                    password_hash=pbkdf2_sha256.hash("admin123"),
                    user_type="ADMIN",
                    is_active=True,
                    is_verified=True
                )
                session.add(new_admin)
                session.flush() # Get the user_id

                from app.models.user import Admin, AdminLevel
                new_admin_role = Admin(
                    user_id=new_admin.user_id,
                    admin_level=AdminLevel.SUPER_ADMIN
                )
                session.add(new_admin_role)
                session.commit()
                print("Admin created.")
            else:
                print("Admin already exists.")
    except Exception as e:
        print(f"FAILED SEED: {e}")
        import traceback
        traceback.print_exc()
    except Exception as e:
        print(f"FAILED SEED: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    seed_admin()
