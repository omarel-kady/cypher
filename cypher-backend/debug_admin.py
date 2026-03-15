"""Debug the admin user's stored data."""
from app.database import SessionLocal
from app.models.user import User
from app.utils.uuid_helpers import bin_to_uuid

with SessionLocal() as session:
    admin = session.query(User).filter(User.email == "admin@cypher.platform").first()
    if admin:
        print(f"Found admin user")
        print(f"  user_id type: {type(admin.user_id)}")
        print(f"  user_id value: {repr(admin.user_id)}")
        print(f"  user_id length: {len(admin.user_id) if admin.user_id else 'None'}")
        print(f"  email: {admin.email}")
        print(f"  is_active: {admin.is_active}")
        print(f"  user_type: {admin.user_type}")
        print(f"  password_hash prefix: {admin.password_hash[:20] if admin.password_hash else 'None'}")
        try:
            uuid_str = bin_to_uuid(admin.user_id)
            print(f"  bin_to_uuid result: {uuid_str}")
        except Exception as e:
            print(f"  bin_to_uuid ERROR: {e}")
    else:
        print("Admin user NOT found in database!")
