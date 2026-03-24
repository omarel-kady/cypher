from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models.user import User

client = TestClient(app)

db = SessionLocal()
user = db.query(User).first()
if not user:
    print("No user found.")
else:
    # Need to mock authentication
    from app.dependencies import get_current_user
    app.dependency_overrides[get_current_user] = lambda: user
    
    payload = {
        "id_front_b64": "data:image/jpeg;base64,/9j/4AAQSkZJ...",
        "id_back_b64": "data:image/jpeg;base64,/9j/4AAQSkZJ...",
        "selfie_b64": "data:image/jpeg;base64,/9j/4AAQSkZJ..."
    }
    import traceback
    try:
        resp = client.post("/kyc/verify", json=payload)
        print(resp.status_code)
        print(resp.json())
    except Exception as e:
        with open("err2.txt", "w") as f:
            traceback.print_exc(file=f)
        print("Wrote traceback to err2.txt")
