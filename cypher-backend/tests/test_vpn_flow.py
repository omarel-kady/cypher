from datetime import datetime, timezone

import pyotp
import pytest
from fastapi import BackgroundTasks, HTTPException
from starlette.requests import Request

from app.config import settings
from app.models.application import NDAStatus, ProgramResearcherStatus, Program_Researcher
from app.models.kyc import KYCStatus, KYCVerificationReport
from app.models.meta import VPN_Session_Log
from app.models.org import Organization, Organization_Member
from app.models.program import Program, ProgramStatus, Scope
from app.models.report import Attachment, ReportStatus, Vulnerability_Report
from app.models.user import Researcher, User, UserType
from app.models.vpn import VPNCredentialType, VPNMode
from app.routers import reports as reports_router
from app.routers import vpn as vpn_router
from app.utils.uuid_helpers import generate_uuid_bin


def make_request(ip="203.0.113.42"):
    return Request(
        {
            "type": "http",
            "http_version": "1.1",
            "method": "POST",
            "scheme": "http",
            "path": "/vpn/connect",
            "raw_path": b"/vpn/connect",
            "query_string": b"",
            "headers": [],
            "client": (ip, 12345),
            "server": ("testserver", 80),
        }
    )


def seed_researcher_bundle(db, *, vpn_mode=VPNMode.CYPHER_MANAGED, vpn_required_for_submission=False):
    org_user = User(
        user_id=generate_uuid_bin(),
        email="owner@example.com",
        password_hash="x",
        full_name="Owner",
        username=f"owner-{generate_uuid_bin()[:8]}",
        is_active=True,
        is_verified=True,
        user_type=UserType.ORG_MEMBER,
    )
    researcher_user = User(
        user_id=generate_uuid_bin(),
        email="researcher@example.com",
        password_hash="x",
        full_name="Researcher",
        username=f"researcher-{generate_uuid_bin()[:8]}",
        is_active=True,
        is_verified=True,
        mfa_enabled=True,
        totp_secret=pyotp.random_base32(),
        user_type=UserType.RESEARCHER,
    )
    admin_user = User(
        user_id=generate_uuid_bin(),
        email="admin@example.com",
        password_hash="x",
        full_name="Admin",
        username=f"admin-{generate_uuid_bin()[:8]}",
        is_active=True,
        is_verified=True,
        user_type=UserType.ADMIN,
    )
    db.add_all([org_user, researcher_user, admin_user])
    db.flush()

    org = Organization(
        organization_id=generate_uuid_bin(),
        owner_id=org_user.user_id,
        name="Acme Org",
        onboarding_completed=True,
    )
    db.add(org)
    db.flush()
    db.add(
        Organization_Member(
            organization_id=org.organization_id,
            user_id=org_user.user_id,
            is_active=True,
            is_owner=True,
        )
    )

    researcher = Researcher(
        researcher_id=generate_uuid_bin(),
        user_id=researcher_user.user_id,
        onboarding_completed=True,
    )
    db.add(researcher)
    db.flush()
    db.add(
        KYCVerificationReport(
            report_id=generate_uuid_bin(),
            user_id=researcher_user.user_id,
            overall_status=KYCStatus.APPROVED,
        )
    )

    program = Program(
        program_id=generate_uuid_bin(),
        organization_id=org.organization_id,
        title="VPN Program",
        status=ProgramStatus.PUBLISHED,
        vpn_enabled=vpn_mode != VPNMode.NONE,
        vpn_mode=vpn_mode,
        vpn_required_for_submission=vpn_required_for_submission,
    )
    db.add(program)
    db.flush()

    engagement = Program_Researcher(
        program_researcher_id=generate_uuid_bin(),
        program_id=program.program_id,
        researcher_id=researcher.researcher_id,
        status=ProgramResearcherStatus.ACTIVE,
        nda_status=NDAStatus.SIGNED,
    )
    db.add(engagement)
    db.add(
        Scope(
            scope_id=generate_uuid_bin(),
            program_id=program.program_id,
            asset_identifier="app.internal",
            asset_type="URL",
            is_in_scope=True,
        )
    )
    db.commit()

    return {
        "org_user": org_user,
        "researcher_user": researcher_user,
        "admin_user": admin_user,
        "org": org,
        "researcher": researcher,
        "program": program,
        "engagement": engagement,
    }


def test_cypher_managed_access_returns_consolidated_payload(db, monkeypatch):
    bundle = seed_researcher_bundle(db)

    monkeypatch.setattr("app.services.vpn_service._wg_easy_session", lambda: None)
    monkeypatch.setattr("app.services.hybrid_vpn_service._wg_easy_session", lambda: None)

    payload = vpn_router.my_vpn_access(bundle["program"].program_id, current_user=bundle["researcher_user"], db=db)

    host, _, port = settings.VPN_SERVER_ENDPOINT.partition(":")
    assert payload["vpn_mode"] == VPNMode.CYPHER_MANAGED.value
    assert payload["vpn_username"].startswith("cph_")
    assert payload["assigned_ip_address"].startswith("10.100.")
    assert payload["vpn_host"] == host
    assert payload["vpn_port"] == (int(port) if port.isdigit() else 51820)
    assert payload["mfa_confirmed"] is False
    assert payload["compliance"]["compliant"] is None


def test_researcher_mfa_compliance_and_session_lifecycle(db, monkeypatch):
    bundle = seed_researcher_bundle(db)

    monkeypatch.setattr("app.services.vpn_service._wg_easy_session", lambda: None)
    monkeypatch.setattr("app.services.hybrid_vpn_service._wg_easy_session", lambda: None)

    setup_response = vpn_router.setup_testing(
        vpn_router.SetupTestingRequest(program_id=bundle["program"].program_id),
        current_user=bundle["researcher_user"],
        db=db,
    )
    assert setup_response["provisioned"] == 1

    db.refresh(bundle["engagement"])
    totp_code = pyotp.TOTP(bundle["engagement"].testing_totp_secret).now()

    confirm_response = vpn_router.confirm_vpn_mfa(
        vpn_router.ConfirmMFARequest(program_id=bundle["program"].program_id, mfa_code=totp_code),
        current_user=bundle["researcher_user"],
        db=db,
    )
    assert confirm_response["mfa_confirmed"] is True

    compliance_response = vpn_router.submit_device_compliance(
        vpn_router.ComplianceRequest(
            program_id=bundle["program"].program_id,
            antivirus_up_to_date=True,
            os_patch_compliant=True,
            disk_encryption=True,
            firewall_active=True,
            os_name="Linux",
            client_version="1.0.0",
        ),
        current_user=bundle["researcher_user"],
        db=db,
    )
    assert compliance_response["compliant"] is True

    connect_response = vpn_router.vpn_connect(
        vpn_router.ConnectRequest(program_id=bundle["program"].program_id, source_ip="203.0.113.42"),
        request=make_request(),
        current_user=bundle["researcher_user"],
        db=db,
    )
    session_id = connect_response["session_id"]

    disconnect_response = vpn_router.vpn_disconnect(
        vpn_router.DisconnectRequest(
            session_id=session_id,
            bytes_transferred=settings.VPN_HIGH_TRANSFER_BYTES,
            bytes_uploaded=123,
            bytes_downloaded=456,
        ),
        current_user=bundle["researcher_user"],
        db=db,
    )
    assert disconnect_response["session_id"] == session_id

    session = db.query(VPN_Session_Log).filter(VPN_Session_Log.session_id == session_id).first()
    assert session is not None
    assert session.disconnected_at is not None
    assert session.bytes_transferred == settings.VPN_HIGH_TRANSFER_BYTES
    assert any(flag["rule"] == "HIGH_DATA_TRANSFER" for flag in (session.anomaly_flags or []))


def test_org_managed_credentials_reveal_and_one_time_revoke(db):
    bundle = seed_researcher_bundle(db, vpn_mode=VPNMode.ORG_MANAGED)

    upload_response = vpn_router.upload_credential(
        vpn_router.UploadCredentialRequest(
            program_id=bundle["program"].program_id,
            vpn_type=VPNCredentialType.WIREGUARD,
            title="Internal Tunnel",
            payload_json={
                "config": "[Interface]\nPrivateKey = researcher-private-key\nAddress = 10.0.0.2/32\n\n[Peer]\nPublicKey = server-public-key\nAllowedIPs = 10.0.0.0/24\nEndpoint = vpn.example.com:51820\n"
            },
            one_time_view=True,
        ),
        current_user=bundle["org_user"],
        db=db,
    )
    credential_id = upload_response["credential_id"]

    access_response = vpn_router.my_vpn_access(bundle["program"].program_id, current_user=bundle["researcher_user"], db=db)
    assert len(access_response["credentials"]) == 1

    mfa_code = pyotp.TOTP(bundle["researcher_user"].totp_secret).now()
    reveal_response = vpn_router.view_credential(
        credential_id,
        vpn_router.ViewCredentialRequest(program_id=bundle["program"].program_id, mfa_code=mfa_code),
        current_user=bundle["researcher_user"],
        db=db,
    )
    assert "[Interface]" in reveal_response["payload"]["config"]
    assert reveal_response["credential"]["revoked_at"] is not None

    with pytest.raises(HTTPException) as exc_info:
        vpn_router.view_credential(
            credential_id,
            vpn_router.ViewCredentialRequest(
                program_id=bundle["program"].program_id,
                mfa_code=pyotp.TOTP(bundle["researcher_user"].totp_secret).now(),
            ),
            current_user=bundle["researcher_user"],
            db=db,
        )
    assert exc_info.value.status_code == 404


def test_org_managed_openvpn_upload_rejects_encrypted_blob_text(db):
    bundle = seed_researcher_bundle(db, vpn_mode=VPNMode.ORG_MANAGED)

    with pytest.raises(HTTPException) as exc_info:
        vpn_router.upload_credential(
            vpn_router.UploadCredentialRequest(
                program_id=bundle["program"].program_id,
                vpn_type=VPNCredentialType.OPENVPN,
                title="Broken OpenVPN",
                payload_json={
                    "config": "gAAAAABqBRPeDvtRAHraoT_s9s-37wQzj-cZQlzcKpDxka5w83H6uyOEzcFLXKHuhz_oapIuTAKFF7ykZHdyAO_V5t4UhMSHv-0g=="
                },
            ),
            current_user=bundle["org_user"],
            db=db,
        )

    assert exc_info.value.status_code == 400
    assert exc_info.value.detail["code"] == "INVALID_OPENVPN_CONFIG"


def test_org_managed_download_normalizes_openvpn_extension(db):
    bundle = seed_researcher_bundle(db, vpn_mode=VPNMode.ORG_MANAGED)

    upload_response = vpn_router.upload_credential(
        vpn_router.UploadCredentialRequest(
            program_id=bundle["program"].program_id,
            vpn_type=VPNCredentialType.OPENVPN,
            title="Cypher Demo VPN Access",
            payload_json={
                "config": "client\nproto udp\nremote vpn.cypher-demo.local 1194\ndev tun\nremote-cert-tls server\n<ca>\nDEMO\n</ca>\n"
            },
            file_name="vpn.conf",
        ),
        current_user=bundle["org_user"],
        db=db,
    )

    response = vpn_router.download_credential(
        upload_response["credential_id"],
        vpn_router.DownloadCredentialRequest(program_id=bundle["program"].program_id),
        current_user=bundle["researcher_user"],
        db=db,
    )

    assert response.headers["Content-Disposition"] == 'attachment; filename="vpn.ovpn"'


def test_report_submission_does_not_require_recent_vpn_session(db, monkeypatch):
    bundle = seed_researcher_bundle(db, vpn_required_for_submission=True)
    monkeypatch.setattr("app.tasks.ai_tasks.set_ai_job_status", lambda *args, **kwargs: None)
    monkeypatch.setattr("app.tasks.ai_tasks.analyze_report_ai.delay", lambda *args, **kwargs: None)

    request_body = reports_router.CreateReportRequest(
        program_id=bundle["program"].program_id,
        title="Stored XSS in dashboard",
        overview="A report that should satisfy the VPN gate.",
        bugs=[
            reports_router.BugRequest(
                bug_type="XSS",
                bug_description="This description is intentionally long enough to satisfy validation.",
                asset_identifier="app.internal",
                asset_domain="app.internal",
                endpoint_url="https://app.internal/dashboard",
            )
        ],
    )

    response = reports_router.create_report(
        request_body,
        BackgroundTasks(),
        current_user=bundle["researcher_user"],
        db=db,
    )
    assert response["message"] == "Report submitted"
    report = db.query(Vulnerability_Report).filter(Vulnerability_Report.program_id == bundle["program"].program_id).one()
    assert report.status == ReportStatus.SUBMITTED


def test_report_attachment_upload_accepts_mp4(client, db, monkeypatch, tmp_path):
    bundle = seed_researcher_bundle(db)
    client.current_user["value"] = bundle["researcher_user"]

    monkeypatch.setattr("app.tasks.ai_tasks.set_ai_job_status", lambda *args, **kwargs: None)
    monkeypatch.setattr("app.tasks.ai_tasks.analyze_report_ai.delay", lambda *args, **kwargs: None)
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path))

    response = reports_router.create_report(
        reports_router.CreateReportRequest(
            program_id=bundle["program"].program_id,
            title="Stored XSS in dashboard",
            overview="A report that should satisfy attachment upload validation.",
            bugs=[
                reports_router.BugRequest(
                    bug_type="XSS",
                    bug_description="This description is intentionally long enough to satisfy validation.",
                    asset_identifier="app.internal",
                    asset_domain="app.internal",
                    endpoint_url="https://app.internal/dashboard",
                )
            ],
        ),
        BackgroundTasks(),
        current_user=bundle["researcher_user"],
        db=db,
    )

    report_id = response["report_id"]
    upload_response = client.post(
        f"/reports/{report_id}/attachments",
        files={"file": ("exploit-demo.mp4", b"fake mp4 payload", "video/mp4")},
    )

    assert upload_response.status_code == 201
    payload = upload_response.json()
    assert payload["message"] == "Attachment uploaded"

    attachment = db.query(Attachment).filter(Attachment.file_name == "exploit-demo.mp4").one()
    assert attachment.file_type == "video/mp4"
    assert attachment.file_name == "exploit-demo.mp4"


def test_admin_session_detail_includes_audit_telemetry_and_compliance(db, monkeypatch):
    bundle = seed_researcher_bundle(db)

    monkeypatch.setattr("app.services.vpn_service._wg_easy_session", lambda: None)
    monkeypatch.setattr("app.services.hybrid_vpn_service._wg_easy_session", lambda: None)

    vpn_router.setup_testing(
        vpn_router.SetupTestingRequest(program_id=bundle["program"].program_id),
        current_user=bundle["researcher_user"],
        db=db,
    )

    db.refresh(bundle["engagement"])
    totp_code = pyotp.TOTP(bundle["engagement"].testing_totp_secret).now()
    vpn_router.confirm_vpn_mfa(
        vpn_router.ConfirmMFARequest(program_id=bundle["program"].program_id, mfa_code=totp_code),
        current_user=bundle["researcher_user"],
        db=db,
    )

    vpn_router.submit_device_compliance(
        vpn_router.ComplianceRequest(
            program_id=bundle["program"].program_id,
            antivirus_up_to_date=True,
            os_patch_compliant=True,
            disk_encryption=True,
            firewall_active=True,
            os_name="Linux",
            client_version="Chrome 136",
            client_telemetry={"browser_name": "Chrome", "public_ip": "203.0.113.42"},
        ),
        current_user=bundle["researcher_user"],
        db=db,
    )

    connect_response = vpn_router.vpn_connect(
        vpn_router.ConnectRequest(
            program_id=bundle["program"].program_id,
            source_ip="203.0.113.42",
            client_telemetry={"browser_name": "Chrome", "public_ip": "203.0.113.42", "network_effective_type": "4g"},
        ),
        request=make_request(),
        current_user=bundle["researcher_user"],
        db=db,
    )
    session_id = connect_response["session_id"]

    vpn_router.vpn_disconnect(
        vpn_router.DisconnectRequest(
            session_id=session_id,
            bytes_transferred=4096,
            bytes_downloaded=4096,
            client_telemetry={"browser_observed_transfer_bytes": 4096, "browser_observed_request_count": 3},
        ),
        current_user=bundle["researcher_user"],
        db=db,
    )

    detail = vpn_router.admin_session_detail(session_id, current_user=bundle["admin_user"], db=db)

    assert detail["program_title"] == bundle["program"].title
    assert detail["researcher_email"] == bundle["researcher_user"].email
    assert detail["start_audit"]["payload"]["client_telemetry"]["network_effective_type"] == "4g"
    assert detail["end_audit"]["payload"]["client_telemetry"]["browser_observed_request_count"] == 3
    assert detail["compliance_snapshot"]["client_version"] == "Chrome 136"
