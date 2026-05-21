import pytest
from app.models.user import User, UserType
from app.utils.uuid_helpers import generate_uuid_bin, bin_to_uuid

def test_register_duplicate_phone_number(client, db):
    # Register the first user with a phone number
    register_payload_1 = {
        "email": "test1@example.com",
        "password": "Password12345",
        "full_name": "Test User 1",
        "username": "testuser1",
        "user_type": UserType.RESEARCHER.value,
        "phone_number": "+1234567890",
        "tos_accepted": True
    }
    response = client.post("/auth/register", json=register_payload_1)
    assert response.status_code == 201

    # Try registering a second user with the same phone number (different formatting, e.g. space/hyphen/prefix)
    register_payload_2 = {
        "email": "test2@example.com",
        "password": "Password12345",
        "full_name": "Test User 2",
        "username": "testuser2",
        "user_type": UserType.RESEARCHER.value,
        "phone_number": "+1 234-567-890",
        "tos_accepted": True
    }
    response2 = client.post("/auth/register", json=register_payload_2)
    assert response2.status_code == 400
    assert "Phone number already registered" in response2.json()["detail"]

def test_profile_update_duplicate_phone_number(client, db):
    # Setup test users
    user1 = User(
        user_id=generate_uuid_bin(),
        email="test_update1@example.com",
        password_hash="x",
        full_name="Test Update 1",
        username="test_update1",
        phone_number="+15550000001",
        user_type=UserType.RESEARCHER,
        is_active=True,
        is_verified=True,
    )
    user2 = User(
        user_id=generate_uuid_bin(),
        email="test_update2@example.com",
        password_hash="x",
        full_name="Test Update 2",
        username="test_update2",
        phone_number="+15550000002",
        user_type=UserType.RESEARCHER,
        is_active=True,
        is_verified=True,
    )
    db.add_all([user1, user2])
    db.commit()

    # Log in as user1 (the test client mock override_get_current_user uses client.current_user["value"])
    client.current_user["value"] = user1

    # Update user1 profile to same phone number -> should succeed if same
    response = client.patch("/users/me", json={"phone_number": "+15550000001"})
    assert response.status_code == 200

    # Try to update user1 to user2's phone number -> should fail with 400
    response = client.patch("/users/me", json={"phone_number": "+15550000002"})
    assert response.status_code == 400
    assert "Phone number already registered" in response.json()["detail"]

    # Try setting user1's phone number to None -> should succeed
    response = client.patch("/users/me", json={"phone_number": None})
    assert response.status_code == 200
