import pytest
from app.models.user import User, UserType
from app.models.org import Organization, Organization_Member
from app.models.verification import DocumentType
from app.utils.uuid_helpers import generate_uuid_bin, bin_to_uuid

def setup_org_users(db):
    owner_user = User(
        user_id=generate_uuid_bin(),
        email="owner@example.com",
        password_hash="x",
        full_name="Owner User",
        username="owneruser",
        user_type=UserType.ORG_MEMBER,
        is_active=True,
        is_verified=True,
    )
    member_user = User(
        user_id=generate_uuid_bin(),
        email="member@example.com",
        password_hash="x",
        full_name="Member User",
        username="memberuser",
        user_type=UserType.ORG_MEMBER,
        is_active=True,
        is_verified=True,
    )
    non_org_user = User(
        user_id=generate_uuid_bin(),
        email="researcher@example.com",
        password_hash="x",
        full_name="Researcher User",
        username="researcheruser",
        user_type=UserType.RESEARCHER,
        is_active=True,
        is_verified=True,
    )
    db.add_all([owner_user, member_user, non_org_user])
    db.flush()

    org = Organization(
        organization_id=generate_uuid_bin(),
        owner_id=owner_user.user_id,
        name="Acme Corporation",
        onboarding_completed=True,
    )
    db.add(org)
    db.flush()

    db.add_all([
        Organization_Member(
            organization_id=org.organization_id,
            user_id=owner_user.user_id,
            is_active=True,
            is_owner=True,
        ),
        Organization_Member(
            organization_id=org.organization_id,
            user_id=member_user.user_id,
            is_active=True,
            is_owner=False,
        )
    ])
    db.commit()

    return {
        "org": org,
        "owner": owner_user,
        "member": member_user,
        "researcher": non_org_user
    }

def test_upload_document_permissions_me(client, db):
    bundle = setup_org_users(db)

    # 1. Non-owner member tries to upload -> should get 403 Forbidden
    client.current_user["value"] = bundle["member"]
    response = client.post(
        "/users/me/documents?document_type=BUSINESS_REG",
        data={"description": "Company registration doc"},
        files={"file": ("commercial_register.png", b"fake file contents", "image/png")}
    )
    assert response.status_code == 403
    assert "Only the organization owner is allowed to upload verification documents" in response.json()["detail"]

    # 2. Owner tries to upload -> should succeed (201 Created)
    client.current_user["value"] = bundle["owner"]
    response = client.post(
        "/users/me/documents?document_type=BUSINESS_REG",
        data={"description": "Owner submitted doc"},
        files={"file": ("commercial_register.png", b"fake file contents", "image/png")}
    )
    assert response.status_code == 201
    assert "document_id" in response.json() or "message" in response.json()

    # 3. Non-org user (researcher) tries to upload -> should succeed (201 Created) since they are not in an org
    client.current_user["value"] = bundle["researcher"]
    response = client.post(
        "/users/me/documents?document_type=NATIONAL_ID",
        data={"description": "Researcher KYC ID"},
        files={"file": ("national_id.png", b"fake file contents", "image/png")}
    )
    assert response.status_code == 201

def test_verify_documents_endpoint_permissions(client, db):
    bundle = setup_org_users(db)
    org_id_str = bin_to_uuid(bundle["org"].organization_id)

    # 1. Non-owner member tries to upload to org verification -> should get 403 Forbidden
    client.current_user["value"] = bundle["member"]
    response = client.post(
        f"/organizations/{org_id_str}/verify-documents",
        files={"file": ("commercial_register.png", b"fake file contents", "image/png")}
    )
    assert response.status_code == 403
    assert "Only the organization owner can submit documents" in response.json()["detail"]

    # 2. Owner tries to upload -> should succeed (201 Created)
    client.current_user["value"] = bundle["owner"]
    response = client.post(
        f"/organizations/{org_id_str}/verify-documents",
        files={"file": ("commercial_register.png", b"fake file contents", "image/png")}
    )
    assert response.status_code == 201

def test_retrigger_document_permissions(client, db):
    from app.models.verification import VerificationStatus, Verification_Document
    bundle = setup_org_users(db)

    # Create a dummy verification document
    doc = Verification_Document(
        document_id=generate_uuid_bin(),
        user_id=bundle["owner"].user_id,
        document_type=DocumentType.BUSINESS_REG,
        file_path="dummy.png",
        verification_status=VerificationStatus.PENDING,
    )
    db.add(doc)
    db.commit()

    doc_id_str = bin_to_uuid(doc.document_id)

    # 1. Organization owner tries to retrigger -> should get 403 Forbidden
    client.current_user["value"] = bundle["owner"]
    response = client.post(f"/users/me/documents/{doc_id_str}/retrigger")
    assert response.status_code == 403

    # 2. Setup an admin user
    admin_user = User(
        user_id=generate_uuid_bin(),
        email="admin@example.com",
        password_hash="x",
        full_name="Admin User",
        username="adminuser",
        user_type=UserType.ADMIN,
        is_active=True,
        is_verified=True,
    )
    db.add(admin_user)
    db.commit()

    # 3. Admin tries to retrigger -> should succeed (200 OK)
    client.current_user["value"] = admin_user
    response = client.post(f"/users/me/documents/{doc_id_str}/retrigger")
    assert response.status_code == 200
    assert response.json()["message"] == "AI analysis retriggered"
