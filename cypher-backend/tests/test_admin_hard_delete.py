import pytest
from app.models.user import User, UserType, Researcher
from app.models.org import Organization
from app.models.program import Program
from app.models.finance import Wallet
from app.models.withdrawal import Currency
from app.utils.uuid_helpers import generate_uuid_bin, bin_to_uuid, uuid_to_bin
from sqlalchemy import text

def test_hard_delete_non_admin_forbidden(client, db):
    # Setup caller as a researcher
    researcher_user = User(
        user_id=generate_uuid_bin(),
        email="res_caller@cypher.com",
        username="res_caller",
        password_hash="x",
        full_name="Researcher Caller",
        user_type=UserType.RESEARCHER,
        is_active=True,
    )
    db.add(researcher_user)
    db.commit()

    # Target user to delete
    target_user = User(
        user_id=generate_uuid_bin(),
        email="target_user@cypher.com",
        username="target_user",
        password_hash="x",
        full_name="Target User",
        user_type=UserType.RESEARCHER,
        is_active=True,
    )
    db.add(target_user)
    db.commit()

    client.current_user["value"] = researcher_user

    target_uuid = bin_to_uuid(target_user.user_id)
    response = client.post(f"/admin/users/{target_uuid}/hard-delete", json={"confirmation": "delete"})
    assert response.status_code == 403


def test_hard_delete_self_forbidden(client, db):
    # Setup caller as an admin
    admin_user = User(
        user_id=generate_uuid_bin(),
        email="admin_caller@cypher.com",
        username="admin_caller",
        password_hash="x",
        full_name="Admin Caller",
        user_type=UserType.ADMIN,
        is_active=True,
    )
    db.add(admin_user)
    db.commit()

    client.current_user["value"] = admin_user

    admin_uuid = bin_to_uuid(admin_user.user_id)
    response = client.post(f"/admin/users/{admin_uuid}/hard-delete", json={"confirmation": "delete"})
    assert response.status_code == 400
    assert "Cannot delete yourself" in response.json()["detail"]


def test_hard_delete_nonexistent_user(client, db):
    # Setup caller as an admin
    admin_user = User(
        user_id=generate_uuid_bin(),
        email="admin_caller2@cypher.com",
        username="admin_caller2",
        password_hash="x",
        full_name="Admin Caller 2",
        user_type=UserType.ADMIN,
        is_active=True,
    )
    db.add(admin_user)
    db.commit()

    client.current_user["value"] = admin_user

    random_uuid = generate_uuid_bin()
    response = client.post(f"/admin/users/{random_uuid}/hard-delete", json={"confirmation": "delete"})
    assert response.status_code == 404
    assert "User not found" in response.json()["detail"]


def test_hard_delete_invalid_confirmation(client, db):
    # Setup caller as an admin
    admin_user = User(
        user_id=generate_uuid_bin(),
        email="admin_caller3@cypher.com",
        username="admin_caller3",
        password_hash="x",
        full_name="Admin Caller 3",
        user_type=UserType.ADMIN,
        is_active=True,
    )
    target_user = User(
        user_id=generate_uuid_bin(),
        email="target_user3@cypher.com",
        username="target_user3",
        password_hash="x",
        full_name="Target User 3",
        user_type=UserType.RESEARCHER,
        is_active=True,
    )
    db.add_all([admin_user, target_user])
    db.commit()

    client.current_user["value"] = admin_user

    target_uuid = bin_to_uuid(target_user.user_id)
    
    # Try with wrong confirmation words
    for wrong_confirm in ["yes", "confirm", "DELETE_ME", ""]:
        response = client.post(f"/admin/users/{target_uuid}/hard-delete", json={"confirmation": wrong_confirm})
        assert response.status_code == 400
        assert "Confirmation word must be 'delete'" in response.json()["detail"]


def test_hard_delete_researcher_success(client, db):
    # Setup admin caller
    admin_user = User(
        user_id=generate_uuid_bin(),
        email="admin_ok@cypher.com",
        username="admin_ok",
        password_hash="x",
        full_name="Admin Ok",
        user_type=UserType.ADMIN,
        is_active=True,
    )
    # Setup researcher target
    res_user = User(
        user_id=generate_uuid_bin(),
        email="res_target@cypher.com",
        username="res_target",
        password_hash="x",
        full_name="Res Target",
        user_type=UserType.RESEARCHER,
        is_active=True,
    )
    db.add_all([admin_user, res_user])
    db.commit()

    # Create associated Researcher profile
    res_profile = Researcher(
        researcher_id=generate_uuid_bin(),
        user_id=res_user.user_id,
        onboarding_completed=True,
    )
    db.add(res_profile)
    
    # Add Currency
    currency = Currency(currency_code="USD", name="US Dollar", symbol="$")
    db.add(currency)
    db.commit()

    # Create user wallet
    wallet = Wallet(
        wallet_id=generate_uuid_bin(),
        user_id=res_user.user_id,
        current_balance=100.0,
        currency_code="USD",
    )
    db.add(wallet)
    db.commit()

    # Create notification
    from app.models.notification import Notification, NotificationType
    notification = Notification(
        notification_id=generate_uuid_bin(),
        user_id=res_user.user_id,
        title="T",
        message="M",
        notification_type=NotificationType.SYSTEM,
        is_read=False,
    )
    db.add(notification)
    db.commit()


    # Log in as admin
    client.current_user["value"] = admin_user

    target_user_id = res_user.user_id
    target_uuid = bin_to_uuid(target_user_id)
    response = client.post(f"/admin/users/{target_uuid}/hard-delete", json={"confirmation": "  dElEtE  "}) # mixed case and spaces
    assert response.status_code == 200
    assert "permanently deleted" in response.json()["message"]

    db.expire_all()

    # Verify database is cleaned up
    # 1. User is deleted
    assert db.query(User).filter(User.user_id == target_user_id).first() is None
    # 2. Researcher is deleted
    assert db.query(Researcher).filter(Researcher.user_id == target_user_id).first() is None
    # 3. Wallet is deleted
    wallet_rows = db.execute(text("SELECT * FROM wallet WHERE user_id = :uid"), {"uid": uuid_to_bin(target_user_id)}).fetchall()
    assert len(wallet_rows) == 0
    # 4. Notification is deleted
    notification_rows = db.execute(text("SELECT * FROM notification WHERE user_id = :uid"), {"uid": uuid_to_bin(target_user_id)}).fetchall()
    assert len(notification_rows) == 0


def test_hard_delete_org_owner_success(client, db):
    # Setup admin caller
    admin_user = User(
        user_id=generate_uuid_bin(),
        email="admin_ok2@cypher.com",
        username="admin_ok2",
        password_hash="x",
        full_name="Admin Ok 2",
        user_type=UserType.ADMIN,
        is_active=True,
    )
    # Setup org member target
    org_user = User(
        user_id=generate_uuid_bin(),
        email="org_target@cypher.com",
        username="org_target",
        password_hash="x",
        full_name="Org Target",
        user_type=UserType.ORG_MEMBER,
        is_active=True,
    )
    db.add_all([admin_user, org_user])
    db.commit()

    # Create Organization owned by target user
    org = Organization(
        organization_id=generate_uuid_bin(),
        owner_id=org_user.user_id,
        name="Target Org",
    )
    db.add(org)
    db.commit()

    # Create Program under organization
    prog = Program(
        program_id=generate_uuid_bin(),
        organization_id=org.organization_id,
        title="Target Program",
    )
    db.add(prog)
    db.commit()

    client.current_user["value"] = admin_user

    target_user_id = org_user.user_id
    target_org_id = org.organization_id
    target_uuid = bin_to_uuid(target_user_id)
    response = client.post(f"/admin/users/{target_uuid}/hard-delete", json={"confirmation": "delete"})
    assert response.status_code == 200

    db.expire_all()

    # Verify organization and program are deleted
    assert db.query(Organization).filter(Organization.owner_id == target_user_id).first() is None
    assert db.query(Program).filter(Program.organization_id == target_org_id).first() is None
    assert db.query(User).filter(User.user_id == target_user_id).first() is None


def test_hard_delete_soft_deleted_user(client, db):
    # Setup admin caller
    admin_user = User(
        user_id=generate_uuid_bin(),
        email="admin_ok3@cypher.com",
        username="admin_ok3",
        password_hash="x",
        full_name="Admin Ok 3",
        user_type=UserType.ADMIN,
        is_active=True,
    )
    # Setup target researcher
    res_user = User(
        user_id=generate_uuid_bin(),
        email="res_soft_target@cypher.com",
        username="res_soft_target",
        password_hash="x",
        full_name="Res Soft Target",
        user_type=UserType.RESEARCHER,
        is_active=True,
    )
    db.add_all([admin_user, res_user])
    db.commit()

    client.current_user["value"] = admin_user
    target_user_id = res_user.user_id
    target_uuid = bin_to_uuid(target_user_id)

    # 1. Soft delete the target user first
    soft_response = client.delete(f"/admin/users/{target_uuid}")
    assert soft_response.status_code == 200
    assert soft_response.json()["message"] == "User soft-deleted"

    db.expire_all()

    # Verify soft deleted state
    user_db = db.query(User).filter(User.user_id == target_user_id).first()
    assert user_db is not None
    assert user_db.deleted_at is not None
    assert user_db.is_active is False

    # 2. Hard delete the soft deleted user
    hard_response = client.post(f"/admin/users/{target_uuid}/hard-delete", json={"confirmation": "delete"})
    assert hard_response.status_code == 200
    assert "permanently deleted" in hard_response.json()["message"]

    db.expire_all()

    # Verify completely deleted from database
    assert db.query(User).filter(User.user_id == target_user_id).first() is None
