import pytest
from unittest.mock import patch
from app.models.user import User, UserType
from app.utils.uuid_helpers import generate_uuid_bin, bin_to_uuid
from app.config import settings

class MockRedis:
    def __init__(self):
        self.store = {}

    def setex(self, key, ttl, value):
        self.store[key] = value

    def get(self, key):
        return self.store.get(key)

@pytest.fixture
def mock_redis():
    mock = MockRedis()
    with patch("app.routers.chatbot.get_redis_client", return_value=mock):
        yield mock

@pytest.fixture
def service_token_setup():
    old_token = settings.CHATBOT_CONTEXT_SERVICE_TOKEN
    settings.CHATBOT_CONTEXT_SERVICE_TOKEN = "test-service-token-12345"
    yield
    settings.CHATBOT_CONTEXT_SERVICE_TOKEN = old_token

def test_chatbot_context_flow(client, db, mock_redis, service_token_setup):
    # Create test user
    user = User(
        user_id=generate_uuid_bin(),
        email="test_chat_user@example.com",
        password_hash="x",
        full_name="Chat Test User",
        username="chat_test_user",
        phone_number="+15551234567",
        user_type=UserType.RESEARCHER,
        is_active=True,
        is_verified=True,
    )
    db.add(user)
    db.commit()

    # Log in test client
    client.current_user["value"] = user

    # 2. Post context request
    session_payload = {
        "report_id": "report-uuid-example",
        "bug_id": "bug-uuid-example",
        "source_route": "/dashboard/reports/1",
    }
    response = client.post("/chatbot/context/session", json=session_payload)
    assert response.status_code == 200
    res_data = response.json()
    assert res_data["success"] is True
    
    session_data = res_data["data"]
    chat_session_id = session_data["chat_session_id"]
    assert chat_session_id is not None
    assert session_data["user_id"] == bin_to_uuid(user.user_id)
    assert session_data["email"] == user.email
    assert session_data["full_name"] == user.full_name
    assert session_data["username"] == user.username
    assert session_data["phone_number"] == user.phone_number
    assert session_data["report_id"] == "report-uuid-example"
    assert session_data["bug_id"] == "bug-uuid-example"

    # 3. Try fetching session context without headers -> should fail
    get_response = client.get(f"/chatbot/context/session/{chat_session_id}")
    assert get_response.status_code == 401

    # 4. Try fetching with incorrect service token -> should fail
    get_response = client.get(
        f"/chatbot/context/session/{chat_session_id}",
        headers={"X-Chatbot-Service-Token": "wrong-token"}
    )
    assert get_response.status_code == 401

    # 5. Fetch with correct service token -> should succeed
    get_response = client.get(
        f"/chatbot/context/session/{chat_session_id}",
        headers={"X-Chatbot-Service-Token": "test-service-token-12345"}
    )
    assert get_response.status_code == 200
    get_data = get_response.json()
    assert get_data["has_data"] is True
    assert get_data["data"]["user_id"] == bin_to_uuid(user.user_id)
    assert get_data["data"]["chat_session_id"] == chat_session_id

    # 6. Fetch non-existent session
    get_missing = client.get(
        "/chatbot/context/session/does-not-exist",
        headers={"X-Chatbot-Service-Token": "test-service-token-12345"}
    )
    assert get_missing.status_code == 200
    assert get_missing.json()["has_data"] is False

    # 7. Test deprecated /latest endpoint -> should return 410
    latest_response = client.get("/chatbot/context/latest")
    assert latest_response.status_code == 410
