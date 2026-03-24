from app.database import SessionLocal
from app.models.user import User
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
db = SessionLocal()

admin = db.query(User).filter(User.email == "testadmin@gmail.com").first()
if admin:
    admin.password_hash = pwd_context.hash("Admin123!")
    db.commit()
    print("SUCCESS")
else:
    print("NOT FOUND")
