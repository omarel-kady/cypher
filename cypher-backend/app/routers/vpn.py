import base64
import io
import logging
import secrets
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

logger = logging.getLogger(__name__)

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models.application import Program_Researcher, ProgramResearcherStatus
from app.models.finance import Ledger_Entry, LedgerReferenceType, Wallet
from app.models.meta import Audit_Log, VPN_Session_Log, VPN_Device_Compliance
from app.models.org import Organization, Organization_Member
from app.models.program import Program
from app.models.user import Researcher, User, UserType
from app.models.vpn import VPNCredentialType, VPNMode, VPNProvisioningStatus, VPN_Credential, VPN_ProvisioningRequest
from app.services.hybrid_vpn_service import (
    assert_vpn_access_eligible,
    check_reveal_rate_limit,
    credential_download_name,
    credential_metadata,
    decrypt_payload,
    encrypt_payload,
    get_vpn_provider,
    validate_credential_payload,
    validate_upload,
)
from app.services.researcher_readiness import raise_if_researcher_not_ready
from app.services.vpn_service import (
    verify_totp,
    _wg_easy_session,
    detect_anomalies,
    evaluate_device_compliance,
    get_totp_uri,
    generate_totp_secret,
    generate_vpn_credentials,
)
from app.utils.audit import write_audit
from app.utils.uuid_helpers import bin_to_uuid, generate_uuid_bin, uuid_to_bin

router = APIRouter(tags=["VPN"])


class UploadCredentialRequest(BaseModel):
    program_id: str
    vpn_type: VPNCredentialType
    title: str
    payload_json: Optional[dict] = None
    file_bytes_b64: Optional[str] = None
    file_name: Optional[str] = None
    expires_at: Optional[datetime] = None
    one_time_view: bool = False
    researcher_id: Optional[str] = None


class ProvisioningRequestBody(BaseModel):
    program_id: str
    access_scope: Optional[str] = None
    session_duration_hours: Optional[int] = None
    notes: Optional[str] = None


class ViewCredentialRequest(BaseModel):
    mfa_code: str
    program_id: str


class DownloadCredentialRequest(BaseModel):
    program_id: Optional[str] = None


class RejectProvisioningRequest(BaseModel):
    reason: Optional[str] = None


class TerminateSessionRequest(BaseModel):
    session_id: str


class ConnectRequest(BaseModel):
    program_id: str
    source_ip: Optional[str] = None
    client_telemetry: Optional[dict] = None


class SetupTestingRequest(BaseModel):
    program_id: str


class ConfirmMFARequest(BaseModel):
    program_id: str
    mfa_code: Optional[str] = None
    otp_code: Optional[str] = None


class ComplianceRequest(BaseModel):
    program_id: str
    antivirus_up_to_date: bool
    os_patch_compliant: bool
    disk_encryption: bool
    firewall_active: bool
    os_name: Optional[str] = None
    client_version: Optional[str] = None
    client_telemetry: Optional[dict] = None


class DisconnectRequest(BaseModel):
    session_id: str
    bytes_transferred: Optional[int] = 0
    bytes_uploaded: Optional[int] = 0
    bytes_downloaded: Optional[int] = 0
    client_telemetry: Optional[dict] = None


class AdminRevokeRequest(BaseModel):
    program_researcher_id: Optional[str] = None
    credential_id: Optional[str] = None


def _require_role(user: User, *roles: UserType) -> None:
    if user.user_type not in roles:
        raise HTTPException(403, "Access denied")


def _program_for_org(db: Session, user: User, program_id: str) -> Program:
    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")
    membership = db.query(Organization_Member).filter(
        Organization_Member.user_id == user.user_id,
        Organization_Member.organization_id == program.organization_id,
        Organization_Member.is_active == True,
    ).first()
    if not membership:
        raise HTTPException(403, "Program belongs to a different organization")
    return program


def _researcher_context(db: Session, user: User, program_id: str) -> tuple[Program, Researcher, Program_Researcher]:
    researcher = db.query(Researcher).filter(Researcher.user_id == user.user_id).first()
    if not researcher:
        raise HTTPException(404, "Researcher profile not found")
    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")
    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == program.program_id,
        Program_Researcher.researcher_id == researcher.researcher_id,
    ).first()
    if not pr:
        raise HTTPException(403, "You are not attached to this program")
    return program, researcher, pr


def _request_ip(request: Optional[Request]) -> Optional[str]:
    if not request:
        return None
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    return request.client.host if request.client else None


def _request_user_agent(request: Optional[Request]) -> Optional[str]:
    return request.headers.get("user-agent") if request else None


def _latest_compliance_dict(db: Session, user: User, pr: Program_Researcher) -> dict:
    compliance = (
        db.query(VPN_Device_Compliance)
        .filter(
            VPN_Device_Compliance.user_id == user.user_id,
            VPN_Device_Compliance.program_researcher_id == pr.program_researcher_id,
        )
        .order_by(VPN_Device_Compliance.evaluated_at.desc())
        .first()
    )
    return {
        "compliant": compliance.compliant if compliance else None,
        "failed_checks": compliance.failed_checks if compliance else [],
        "remediation": compliance.remediation if compliance else None,
        "evaluated_at": compliance.evaluated_at.isoformat() if compliance and compliance.evaluated_at else None,
        "os_name": compliance.os_name if compliance else None,
        "client_version": compliance.client_version if compliance else None,
    }


def _request_to_dict(req: VPN_ProvisioningRequest, db: Session) -> dict:
    org = db.query(Organization).filter(Organization.organization_id == req.organization_id).first()
    program = db.query(Program).filter(Program.program_id == req.program_id).first()
    requester = db.query(User).filter(User.user_id == req.requested_by).first()
    approver = db.query(User).filter(User.user_id == req.approved_by).first() if req.approved_by else None
    return {
        "request_id": bin_to_uuid(req.request_id),
        "organization_id": bin_to_uuid(req.organization_id),
        "organization_name": org.name if org else None,
        "program_id": bin_to_uuid(req.program_id),
        "program_title": program.title if program else None,
        "requested_by": requester.email if requester else None,
        "requested_by_user_id": bin_to_uuid(req.requested_by),
        "provisioning_status": req.provisioning_status.value,
        "monthly_cost": float(req.monthly_cost),
        "access_scope": req.access_scope,
        "session_duration_hours": req.session_duration_hours,
        "notes": req.notes,
        "approved_at": req.approved_at.isoformat() if req.approved_at else None,
        "approved_by": approver.email if approver else None,
        "provisioned_at": req.provisioned_at.isoformat() if req.provisioned_at else None,
        "revoked_at": req.revoked_at.isoformat() if req.revoked_at else None,
        "rejection_reason": req.rejection_reason,
        "created_at": req.created_at.isoformat() if req.created_at else None,
        "updated_at": req.updated_at.isoformat() if req.updated_at else None,
    }


@router.post("/vpn/credentials", status_code=201)
def upload_credential(body: UploadCredentialRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ORG_MEMBER)
    program = _program_for_org(db, current_user, body.program_id)
    if program.vpn_mode != VPNMode.ORG_MANAGED:
        raise HTTPException(400, "Credentials can only be uploaded for ORG_MANAGED programs")

    payload = body.payload_json or {}
    file_name = None
    file_size = None
    if body.file_bytes_b64:
        raw = base64.b64decode(body.file_bytes_b64)
        file_name = validate_upload(body.file_name or "vpn.conf", raw)
        file_size = len(raw)
        payload = {**payload, "file_content": raw.decode("utf-8", errors="replace")}
    validate_credential_payload(body.vpn_type, payload)

    credential = VPN_Credential(
        credential_id=generate_uuid_bin(),
        organization_id=program.organization_id,
        program_id=program.program_id,
        researcher_id=uuid_to_bin(body.researcher_id) if body.researcher_id else None,
        vpn_type=body.vpn_type,
        title=body.title,
        encrypted_payload=encrypt_payload(payload),
        file_name=file_name or body.file_name,
        file_size=file_size,
        uploaded_by=current_user.user_id,
        expires_at=body.expires_at,
        one_time_view=body.one_time_view,
    )
    try:
        db.add(credential)
        db.flush()
        write_audit(db, "VPN_CREDENTIAL_UPLOADED", bin_to_uuid(current_user.user_id), "vpn_credential", bin_to_uuid(credential.credential_id), new_payload={"program_id": body.program_id, "vpn_type": body.vpn_type.value})
        db.commit()
    except Exception as e:
        db.rollback()
        logger.exception("VPN credential upload failed")
        raise HTTPException(500, detail={"code": "DB_ERROR", "userMessage": f"Database error during upload: {str(e)}"})
    return credential_metadata(credential)


@router.get("/vpn/credentials")
def list_credentials(program_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ORG_MEMBER)
    program = _program_for_org(db, current_user, program_id)
    credentials = db.query(VPN_Credential).filter(VPN_Credential.program_id == program.program_id).order_by(VPN_Credential.created_at.desc()).all()
    return [credential_metadata(c) for c in credentials]


@router.patch("/vpn/credentials/{credential_id}/revoke")
def revoke_credential(credential_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ORG_MEMBER)
    credential = db.query(VPN_Credential).filter(VPN_Credential.credential_id == uuid_to_bin(credential_id)).first()
    if not credential:
        raise HTTPException(404, "Credential not found")
    _program_for_org(db, current_user, bin_to_uuid(credential.program_id))
    credential.revoked_at = datetime.now(timezone.utc)
    write_audit(db, "VPN_CREDENTIAL_REVOKED", bin_to_uuid(current_user.user_id), "vpn_credential", credential_id)
    db.commit()
    return {"message": "Credential revoked", "credential_id": credential_id}


@router.post("/vpn/provision", status_code=201)
def request_provisioning(body: ProvisioningRequestBody, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ORG_MEMBER)
    program = _program_for_org(db, current_user, body.program_id)
    if program.vpn_mode != VPNMode.CYPHER_MANAGED:
        raise HTTPException(400, "Provisioning can only be requested for CYPHER_MANAGED programs")
    existing = db.query(VPN_ProvisioningRequest).filter(VPN_ProvisioningRequest.program_id == program.program_id).first()
    if existing and existing.provisioning_status != VPNProvisioningStatus.REVOKED:
        return _request_to_dict(existing, db)
    req = VPN_ProvisioningRequest(
        request_id=generate_uuid_bin(),
        organization_id=program.organization_id,
        program_id=program.program_id,
        requested_by=current_user.user_id,
        monthly_cost=Decimal(str(settings.VPN_MONTHLY_COST_USD)),
        access_scope=body.access_scope,
        session_duration_hours=body.session_duration_hours,
        notes=body.notes,
    )
    db.add(req)
    db.flush()
    write_audit(db, "VPN_PROVISIONING_REQUESTED", bin_to_uuid(current_user.user_id), "vpn_provisioning_request", bin_to_uuid(req.request_id), new_payload={"program_id": body.program_id})
    db.commit()
    return _request_to_dict(req, db)


@router.get("/vpn/provision")
def get_org_provisioning(program_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ORG_MEMBER)
    program = _program_for_org(db, current_user, program_id)
    req = db.query(VPN_ProvisioningRequest).filter(VPN_ProvisioningRequest.program_id == program.program_id).first()
    return _request_to_dict(req, db) if req else None


@router.get("/vpn/sessions")
def list_org_sessions(program_id: Optional[str] = None, limit: int = 50, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ORG_MEMBER)
    memberships = db.query(Organization_Member).filter(Organization_Member.user_id == current_user.user_id, Organization_Member.is_active == True).all()
    org_ids = [m.organization_id for m in memberships]
    program_ids = [p.program_id for p in db.query(Program).filter(Program.organization_id.in_(org_ids)).all()]
    if program_id:
        program = _program_for_org(db, current_user, program_id)
        program_ids = [program.program_id]
    prs = db.query(Program_Researcher).filter(Program_Researcher.program_id.in_(program_ids)).all()
    pr_ids = [pr.program_researcher_id for pr in prs]
    sessions = db.query(VPN_Session_Log).filter(VPN_Session_Log.program_researcher_id.in_(pr_ids)).order_by(VPN_Session_Log.connected_at.desc()).limit(limit).all()
    return [_session_to_dict(s) for s in sessions]


@router.get("/vpn/my-access")
def my_vpn_access(program_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.RESEARCHER)
    program, researcher, pr = _researcher_context(db, current_user, program_id)
    if program.vpn_mode == VPNMode.NONE:
        return {"vpn_mode": VPNMode.NONE.value}
    raise_if_researcher_not_ready(db, current_user, researcher)
    assert_vpn_access_eligible(pr, current_user)
    result = get_vpn_provider(program.vpn_mode).get_access_info(program_id, researcher, current_user, db)
    if program.vpn_mode == VPNMode.CYPHER_MANAGED:
        host, _, port = settings.VPN_SERVER_ENDPOINT.partition(":")
        result = {
            **result,
            "vpn_host": host,
            "vpn_port": int(port) if port.isdigit() else 51820,
            "compliance": _latest_compliance_dict(db, current_user, pr),
            "nda_status": pr.nda_status.value if pr.nda_status else None,
            "joined_at": pr.joined_at.isoformat() if pr.joined_at else None,
        }
    db.commit()
    return result


@router.post("/vpn/setup")
def setup_testing(body: SetupTestingRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN, UserType.RESEARCHER]:
        raise HTTPException(403, "Access denied")

    program = db.query(Program).filter(Program.program_id == uuid_to_bin(body.program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")
    if program.vpn_mode == VPNMode.NONE:
        raise HTTPException(400, "This program does not require VPN setup")
    if program.vpn_mode == VPNMode.ORG_MANAGED:
        raise HTTPException(400, "ORG_MANAGED programs use uploaded credentials and do not support Cypher setup")

    used_ips = [row.assigned_ip_address for row in db.query(Program_Researcher).all() if row.assigned_ip_address]

    if current_user.user_type == UserType.RESEARCHER:
        _, researcher, _ = _researcher_context(db, current_user, body.program_id)
        raise_if_researcher_not_ready(db, current_user, researcher)
        targets = db.query(Program_Researcher).filter(
            Program_Researcher.program_id == program.program_id,
            Program_Researcher.researcher_id == researcher.researcher_id,
            Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
        ).all()
        if not targets:
            raise HTTPException(403, "You are not an active researcher in this program")
    else:
        if current_user.user_type == UserType.ORG_MEMBER:
            _program_for_org(db, current_user, body.program_id)
        targets = db.query(Program_Researcher).filter(
            Program_Researcher.program_id == program.program_id,
            Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
        ).all()

    provisioned = 0
    for pr in targets:
        if pr.vpn_username and pr.vpn_password and pr.testing_totp_secret:
            continue
        creds = generate_vpn_credentials(bin_to_uuid(pr.researcher_id), body.program_id, used_ips)
        pr.vpn_username = creds["vpn_username"]
        pr.assigned_ip_address = creds["assigned_ip_address"]
        pr.vpn_password = pr.vpn_password or secrets.token_urlsafe(16)
        pr.testing_totp_secret = generate_totp_secret()
        pr.mfa_confirmed = False
        used_ips.append(creds["assigned_ip_address"])
        provisioned += 1

    db.commit()
    write_audit(
        db,
        action="VPN_CREDENTIALS_PROVISIONED",
        user_id=bin_to_uuid(current_user.user_id),
        target_entity="program",
        target_entity_id=body.program_id,
        new_payload={"provisioned_count": provisioned},
    )
    db.commit()
    return {
        "message": f"Testing environment configured. {provisioned} researcher(s) provisioned.",
        "provisioned": provisioned,
    }


@router.post("/vpn/mfa/confirm")
def confirm_vpn_mfa(body: ConfirmMFARequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.RESEARCHER)
    program, researcher, pr = _researcher_context(db, current_user, body.program_id)
    raise_if_researcher_not_ready(db, current_user, researcher)
    if program.vpn_mode != VPNMode.CYPHER_MANAGED:
        raise HTTPException(400, "VPN MFA confirmation is only available for CYPHER_MANAGED programs")
    if not pr.testing_totp_secret:
        raise HTTPException(400, "TOTP not yet configured. Ask the program organizer to provision the environment.")

    code = (body.mfa_code or body.otp_code or "").strip()
    if not code:
        raise HTTPException(400, "MFA code is required")
    if not verify_totp(pr.testing_totp_secret, code):
        raise HTTPException(401, "Invalid or expired TOTP code")

    pr.mfa_confirmed = True
    db.commit()
    write_audit(
        db,
        action="VPN_MFA_CONFIRMED",
        user_id=bin_to_uuid(current_user.user_id),
        target_entity="program_researcher",
        target_entity_id=bin_to_uuid(pr.program_researcher_id),
    )
    db.commit()
    return {"message": "MFA confirmed. Your VPN authenticator is now active.", "mfa_confirmed": True}


@router.post("/vpn/compliance")
def submit_device_compliance(body: ComplianceRequest, request: Request = None, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.RESEARCHER)
    program, researcher, pr = _researcher_context(db, current_user, body.program_id)
    raise_if_researcher_not_ready(db, current_user, researcher)
    if program.vpn_mode == VPNMode.NONE:
        raise HTTPException(400, "This program does not require VPN compliance checks")

    posture_dict = body.model_dump(exclude={"program_id"})
    result = evaluate_device_compliance(posture_dict)

    compliance = db.query(VPN_Device_Compliance).filter(
        VPN_Device_Compliance.user_id == current_user.user_id,
        VPN_Device_Compliance.program_researcher_id == pr.program_researcher_id,
    ).first()
    if not compliance:
        compliance = VPN_Device_Compliance(
            compliance_id=generate_uuid_bin(),
            user_id=current_user.user_id,
            program_researcher_id=pr.program_researcher_id,
        )
        db.add(compliance)

    compliance.compliant = result["compliant"]
    compliance.failed_checks = result["failed_checks"]
    compliance.remediation = result["remediation"]
    compliance.raw_posture = posture_dict
    compliance.evaluated_at = datetime.now(timezone.utc)
    compliance.os_name = body.os_name
    compliance.client_version = body.client_version
    db.commit()

    write_audit(
        db,
        action="VPN_COMPLIANCE_CHECK",
        user_id=bin_to_uuid(current_user.user_id),
        target_entity="program_researcher",
        target_entity_id=bin_to_uuid(pr.program_researcher_id),
        new_payload=result,
        ip_address=_request_ip(request),
        user_agent=_request_user_agent(request),
    )
    db.commit()

    if result["remediation"] == "Block":
        raise HTTPException(
            403,
            detail={
                "message": "Device does not meet security requirements. VPN access is blocked.",
                "failed_checks": result["failed_checks"],
                "remediation": "Block",
            },
        )

    return {
        "message": (
            "Device is compliant. You may connect to the VPN."
            if result["compliant"]
            else "Device has minor issues. Routed to quarantine subnet for remediation only."
        ),
        **result,
    }


@router.post("/vpn/credentials/{credential_id}/view")
def view_credential(credential_id: str, body: ViewCredentialRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.RESEARCHER)
    program, researcher, pr = _researcher_context(db, current_user, body.program_id)
    raise_if_researcher_not_ready(db, current_user, researcher)
    assert_vpn_access_eligible(pr, current_user)
    credential = _researcher_credential(db, credential_id, program, researcher)
    check_reveal_rate_limit(credential)
    if not current_user.totp_secret:
        raise HTTPException(
            403,
            detail={
                "code": "TOTP_REQUIRED",
                "userMessage": "VPN reveal requires authenticator-app MFA (TOTP). Enable app-based MFA in your profile.",
            },
        )
    if not verify_totp(current_user.totp_secret, body.mfa_code):
        credential.reveal_attempt_count += 1
        write_audit(db, "VPN_CREDENTIAL_VIEW_FAILED", bin_to_uuid(current_user.user_id), "vpn_credential", credential_id, new_payload={"program_id": body.program_id})
        db.commit()
        raise HTTPException(401, detail={"code": "INVALID_MFA", "userMessage": "Invalid or expired MFA code."})
    payload = decrypt_payload(credential.encrypted_payload)
    credential.reveal_attempt_count = 0
    if not credential.viewed_at:
        credential.viewed_at = datetime.now(timezone.utc)
    if credential.one_time_view:
        credential.revoked_at = datetime.now(timezone.utc)
    write_audit(db, "VPN_CREDENTIAL_VIEWED", bin_to_uuid(current_user.user_id), "vpn_credential", credential_id, new_payload={"program_id": body.program_id})
    db.commit()
    return {"credential": credential_metadata(credential), "payload": payload}


@router.post("/vpn/credentials/{credential_id}/download")
def download_credential(credential_id: str, body: DownloadCredentialRequest = DownloadCredentialRequest(), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.RESEARCHER)
    if not body.program_id:
        credential = db.query(VPN_Credential).filter(VPN_Credential.credential_id == uuid_to_bin(credential_id)).first()
        if not credential:
            raise HTTPException(404, "Credential not found")
        body.program_id = bin_to_uuid(credential.program_id)
    program, researcher, pr = _researcher_context(db, current_user, body.program_id)
    raise_if_researcher_not_ready(db, current_user, researcher)
    assert_vpn_access_eligible(pr, current_user)
    credential = _researcher_credential(db, credential_id, program, researcher)
    payload = decrypt_payload(credential.encrypted_payload)
    content = payload.get("file_content") or payload.get("config") or jsonish(payload)
    credential.download_count += 1
    write_audit(db, "VPN_CREDENTIAL_DOWNLOADED", bin_to_uuid(current_user.user_id), "vpn_credential", credential_id, new_payload={"program_id": body.program_id})
    db.commit()
    filename = credential_download_name(credential.vpn_type, credential.file_name, credential.title)
    return Response(content=content, media_type="text/plain", headers={"Content-Disposition": f'attachment; filename="{filename}"'})


@router.get("/admin/vpn/provisioning")
def admin_list_provisioning(status: Optional[VPNProvisioningStatus] = None, limit: int = 50, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ADMIN)
    query = db.query(VPN_ProvisioningRequest)
    if status:
        query = query.filter(VPN_ProvisioningRequest.provisioning_status == status)
    return [_request_to_dict(r, db) for r in query.order_by(VPN_ProvisioningRequest.created_at.desc()).limit(limit).all()]


@router.post("/admin/vpn/provisioning/{request_id}/approve")
def admin_approve_provisioning(request_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ADMIN)
    req = db.query(VPN_ProvisioningRequest).filter(VPN_ProvisioningRequest.request_id == uuid_to_bin(request_id)).first()
    if not req:
        raise HTTPException(404, "Provisioning request not found")
    req.provisioning_status = VPNProvisioningStatus.APPROVED
    req.approved_at = datetime.now(timezone.utc)
    req.approved_by = current_user.user_id
    write_audit(db, "VPN_PROVISIONING_APPROVED", bin_to_uuid(current_user.user_id), "vpn_provisioning_request", request_id)
    db.commit()
    from app.tasks.vpn_tasks import vpn_provisioning_task
    vpn_provisioning_task.delay(request_id)
    return _request_to_dict(req, db)


@router.post("/admin/vpn/provisioning/{request_id}/reject")
def admin_reject_provisioning(request_id: str, body: RejectProvisioningRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ADMIN)
    req = db.query(VPN_ProvisioningRequest).filter(VPN_ProvisioningRequest.request_id == uuid_to_bin(request_id)).first()
    if not req:
        raise HTTPException(404, "Provisioning request not found")
    req.provisioning_status = VPNProvisioningStatus.REVOKED
    req.revoked_at = datetime.now(timezone.utc)
    req.rejection_reason = body.reason
    write_audit(db, "VPN_PROVISIONING_REJECTED", bin_to_uuid(current_user.user_id), "vpn_provisioning_request", request_id, new_payload={"reason": body.reason})
    db.commit()
    return _request_to_dict(req, db)


@router.post("/admin/vpn/terminate")
def admin_terminate_session(body: TerminateSessionRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ADMIN)
    session = db.query(VPN_Session_Log).filter(VPN_Session_Log.session_id == uuid_to_bin(body.session_id)).first()
    if not session:
        raise HTTPException(404, "Session not found")
    now = datetime.now(timezone.utc)
    session.disconnected_at = now
    if session.connected_at:
        session.duration_seconds = int((now - session.connected_at.replace(tzinfo=timezone.utc)).total_seconds())
    write_audit(db, "VPN_SESSION_TERMINATED_ADMIN", bin_to_uuid(current_user.user_id), "vpn_session_log", body.session_id)
    db.commit()
    return {"message": "Session terminated", "session_id": body.session_id}


@router.get("/admin/vpn/billing")
def admin_billing(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ADMIN)
    rows = (
        db.query(
            Organization.organization_id,
            Organization.name,
            func.count(Ledger_Entry.ledger_id),
            func.coalesce(func.sum(Ledger_Entry.amount), 0),
            func.max(Ledger_Entry.created_at),
        )
        .select_from(Ledger_Entry)
        .join(Wallet, Wallet.wallet_id == Ledger_Entry.wallet_id)
        .join(Organization, Organization.organization_id == Wallet.organization_id)
        .filter(Ledger_Entry.reference_type == LedgerReferenceType.VPN_FEE)
        .group_by(Organization.organization_id, Organization.name)
        .all()
    )
    return [{"organization_id": bin_to_uuid(org_id), "org_name": name, "entry_count": count, "total_charged": float(total), "last_charged_at": last.isoformat() if last else None} for org_id, name, count, total, last in rows]


@router.get("/admin/vpn/sessions/{session_id}")
def admin_session_detail(session_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ADMIN)
    session = db.query(VPN_Session_Log).filter(VPN_Session_Log.session_id == uuid_to_bin(session_id)).first()
    if not session:
        raise HTTPException(404, "Session not found")
    return _vpn_session_detail(db, session)


@router.get("/admin/vpn/health")
def vpn_system_health(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ADMIN)
    wg_ok = _wg_easy_session() is not None
    return {
        "vpn_server_status": "online" if wg_ok else "offline",
        "active_sessions": db.query(VPN_Session_Log).filter(VPN_Session_Log.disconnected_at.is_(None)).count(),
        "anomaly_sessions": db.query(VPN_Session_Log).filter(VPN_Session_Log.anomaly_flags.isnot(None)).count(),
        "pending_provisioning_requests": db.query(VPN_ProvisioningRequest).filter(VPN_ProvisioningRequest.provisioning_status == VPNProvisioningStatus.PENDING).count(),
    }


def _researcher_credential(db: Session, credential_id: str, program: Program, researcher: Researcher) -> VPN_Credential:
    credential = db.query(VPN_Credential).filter(
        VPN_Credential.credential_id == uuid_to_bin(credential_id),
        VPN_Credential.program_id == program.program_id,
        VPN_Credential.revoked_at.is_(None),
    ).first()
    if not credential:
        raise HTTPException(404, "Credential not found")
    if credential.expires_at and credential.expires_at.replace(tzinfo=timezone.utc) <= datetime.now(timezone.utc):
        raise HTTPException(403, "Credential has expired")
    if credential.researcher_id and credential.researcher_id != researcher.researcher_id:
        raise HTTPException(403, "Credential is not assigned to you")
    return credential


def _session_to_dict(s: VPN_Session_Log) -> dict:
    return {
        "session_id": bin_to_uuid(s.session_id),
        "user_id": bin_to_uuid(s.user_id),
        "program_researcher_id": bin_to_uuid(s.program_researcher_id) if s.program_researcher_id else None,
        "vpn_username": s.vpn_username,
        "source_ip": s.source_ip,
        "assigned_vpn_ip": s.assigned_vpn_ip,
        "connected_at": s.connected_at.isoformat() if s.connected_at else None,
        "disconnected_at": s.disconnected_at.isoformat() if s.disconnected_at else None,
        "duration_seconds": s.duration_seconds,
        "bytes_transferred": s.bytes_transferred,
        "bytes_uploaded": s.bytes_uploaded,
        "bytes_downloaded": s.bytes_downloaded,
        "last_activity_at": s.last_activity_at.isoformat() if s.last_activity_at else None,
        "anomaly_score": s.anomaly_score,
        "mfa_verified": s.mfa_verified,
        "compliance_status": s.compliance_status,
        "anomaly_flags": s.anomaly_flags or [],
    }


def _audit_log_to_dict(entry: Optional[Audit_Log]) -> Optional[dict]:
    if not entry:
        return None
    return {
        "action": entry.action,
        "ip_address": entry.ip_address,
        "user_agent": entry.user_agent,
        "timestamp": entry.timestamp.isoformat() if entry.timestamp else None,
        "payload": entry.new_payload,
    }


def _vpn_session_detail(db: Session, session: VPN_Session_Log) -> dict:
    program_title = None
    researcher_email = None

    if session.program_researcher_id:
        pr = db.query(Program_Researcher).filter(Program_Researcher.program_researcher_id == session.program_researcher_id).first()
        if pr:
            program = db.query(Program).filter(Program.program_id == pr.program_id).first()
            researcher = db.query(Researcher).filter(Researcher.researcher_id == pr.researcher_id).first()
            if program:
                program_title = program.title
            if researcher:
                user = db.query(User).filter(User.user_id == researcher.user_id).first()
                if user:
                    researcher_email = user.email

    started_audit = (
        db.query(Audit_Log)
        .filter(
            Audit_Log.target_entity == "vpn_session_log",
            Audit_Log.target_entity_id == session.session_id,
            Audit_Log.action == "VPN_SESSION_STARTED",
        )
        .order_by(Audit_Log.timestamp.desc())
        .first()
    )
    ended_audit = (
        db.query(Audit_Log)
        .filter(
            Audit_Log.target_entity == "vpn_session_log",
            Audit_Log.target_entity_id == session.session_id,
            Audit_Log.action == "VPN_SESSION_ENDED",
        )
        .order_by(Audit_Log.timestamp.desc())
        .first()
    )

    compliance = None
    if session.program_researcher_id:
        compliance = (
            db.query(VPN_Device_Compliance)
            .filter(
                VPN_Device_Compliance.user_id == session.user_id,
                VPN_Device_Compliance.program_researcher_id == session.program_researcher_id,
            )
            .order_by(VPN_Device_Compliance.evaluated_at.desc())
            .first()
        )

    return {
        **_session_to_dict(session),
        "program_title": program_title,
        "researcher_email": researcher_email,
        "start_audit": _audit_log_to_dict(started_audit),
        "end_audit": _audit_log_to_dict(ended_audit),
        "compliance_snapshot": {
            "compliant": compliance.compliant,
            "failed_checks": compliance.failed_checks or [],
            "remediation": compliance.remediation,
            "raw_posture": compliance.raw_posture,
            "evaluated_at": compliance.evaluated_at.isoformat() if compliance and compliance.evaluated_at else None,
            "os_name": compliance.os_name if compliance else None,
            "client_version": compliance.client_version if compliance else None,
        } if compliance else None,
    }


def jsonish(payload: dict) -> str:
    import json
    return json.dumps(payload, indent=2)


@router.post("/vpn/connect", status_code=201)
def vpn_connect(body: ConnectRequest, request: Request = None, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.RESEARCHER)
    researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
    if not researcher:
        raise HTTPException(404, "Researcher profile not found")

    program = db.query(Program).filter(Program.program_id == uuid_to_bin(body.program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == program.program_id,
        Program_Researcher.researcher_id == researcher.researcher_id,
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).first()
    if not pr:
        raise HTTPException(403, "You are not an active researcher in this program")

    raise_if_researcher_not_ready(db, current_user, researcher)
    assert_vpn_access_eligible(pr, current_user)

    if not pr.mfa_confirmed:
        raise HTTPException(403, "VPN MFA not confirmed. Confirm your TOTP before connecting.")

    compliance = db.query(VPN_Device_Compliance).filter(
        VPN_Device_Compliance.user_id == current_user.user_id,
        VPN_Device_Compliance.program_researcher_id == pr.program_researcher_id,
    ).order_by(VPN_Device_Compliance.evaluated_at.desc()).first()
    if compliance and compliance.remediation == "Block":
        raise HTTPException(403, "Device compliance check failed. Access blocked.")

    source_ip = body.source_ip or _request_ip(request) or "unknown"
    now = datetime.now(timezone.utc)

    # Known IPs: all previous sessions across all programs (for new-IP detection)
    all_past_sessions = db.query(VPN_Session_Log).filter(VPN_Session_Log.user_id == current_user.user_id).all()
    known_ips = list({s.source_ip for s in all_past_sessions if s.source_ip})

    # Active concurrent sessions: scoped to this program only (cross-program VPN is legitimate)
    program_active_sessions = [
        {"source_ip": s.source_ip}
        for s in all_past_sessions
        if s.disconnected_at is None and s.source_ip and s.program_researcher_id == pr.program_researcher_id
    ]

    anomalies = detect_anomalies(
        current_ip=source_ip,
        current_time=now,
        known_ips=known_ips,
        active_sessions=program_active_sessions,
    )

    # Close zombie sessions for this program only — do not touch sessions on other programs
    db.query(VPN_Session_Log).filter(
        VPN_Session_Log.program_researcher_id == pr.program_researcher_id,
        VPN_Session_Log.disconnected_at.is_(None)
    ).update({VPN_Session_Log.disconnected_at: now})
    db.commit()

    session = VPN_Session_Log(
        session_id=generate_uuid_bin(),
        user_id=current_user.user_id,
        program_researcher_id=pr.program_researcher_id,
        vpn_username=pr.vpn_username,
        source_ip=source_ip,
        assigned_vpn_ip=pr.assigned_ip_address,
        connected_at=now,
        anomaly_flags=anomalies if anomalies else None,
        anomaly_score=len(anomalies) if anomalies else 0,
        mfa_verified=pr.mfa_confirmed,
        compliance_status=compliance.remediation if compliance else "Unknown",
        last_activity_at=now,
    )
    db.add(session)
    db.commit()

    session_id_str = bin_to_uuid(session.session_id)
    write_audit(
        db,
        action="VPN_SESSION_STARTED",
        user_id=bin_to_uuid(current_user.user_id),
        target_entity="vpn_session_log",
        target_entity_id=session_id_str,
        ip_address=source_ip,
        user_agent=_request_user_agent(request),
        new_payload={
            "vpn_ip": pr.assigned_ip_address,
            "anomalies": anomalies,
            "program_id": body.program_id,
            "client_telemetry": body.client_telemetry,
        },
    )
    db.commit()

    return {
        "session_id": session_id_str,
        "connected_at": now.isoformat(),
        "assigned_vpn_ip": pr.assigned_ip_address,
        "anomalies": anomalies,
        "message": "Session logged." + (" ⚠ Anomalies detected — security team has been alerted." if anomalies else ""),
    }


@router.post("/vpn/disconnect")
def vpn_disconnect(body: DisconnectRequest, request: Request = None, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.RESEARCHER)
    session = db.query(VPN_Session_Log).filter(
        VPN_Session_Log.session_id == uuid_to_bin(body.session_id),
        VPN_Session_Log.user_id == current_user.user_id,
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")
    if session.disconnected_at:
        return {"message": "Session already closed.", "session_id": body.session_id}

    now = datetime.now(timezone.utc)
    session.disconnected_at = now
    if body.bytes_transferred is not None:
        session.bytes_transferred = body.bytes_transferred
    if body.bytes_uploaded is not None:
        session.bytes_uploaded = body.bytes_uploaded
    if body.bytes_downloaded is not None:
        session.bytes_downloaded = body.bytes_downloaded
    session.last_activity_at = now
    if session.connected_at:
        delta = now - session.connected_at.replace(tzinfo=timezone.utc)
        session.duration_seconds = int(delta.total_seconds())

    if session.bytes_transferred and session.bytes_transferred >= settings.VPN_HIGH_TRANSFER_BYTES:
        flags = list(session.anomaly_flags or [])
        flags.append({"rule": "HIGH_DATA_TRANSFER", "severity": "HIGH", "detail": f"Transferred {session.bytes_transferred / 1e9:.2f} GB"})
        session.anomaly_flags = flags
        session.anomaly_score = (session.anomaly_score or 0) + 1

    db.commit()
    write_audit(
        db,
        action="VPN_SESSION_ENDED",
        user_id=bin_to_uuid(current_user.user_id),
        target_entity="vpn_session_log",
        target_entity_id=body.session_id,
        ip_address=_request_ip(request),
        user_agent=_request_user_agent(request),
        new_payload={
            "duration_seconds": session.duration_seconds,
            "bytes_transferred": session.bytes_transferred,
            "bytes_uploaded": session.bytes_uploaded,
            "bytes_downloaded": session.bytes_downloaded,
            "client_telemetry": body.client_telemetry,
        },
    )
    db.commit()

    return {
        "session_id": body.session_id,
        "duration_seconds": session.duration_seconds,
        "bytes_transferred": session.bytes_transferred,
        "message": "Session closed and logged.",
    }


@router.get("/vpn/credentials/{credential_id}/qr")
def get_credential_qr(credential_id: str, program_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.RESEARCHER)
    program, researcher, pr = _researcher_context(db, current_user, program_id)
    raise_if_researcher_not_ready(db, current_user, researcher)
    assert_vpn_access_eligible(pr, current_user)

    credential = _researcher_credential(db, credential_id, program, researcher)
    payload = decrypt_payload(credential.encrypted_payload)

    import qrcode

    # Determine QR content: WireGuard config if available, otherwise TOTP URI or raw payload
    qr_content = payload.get("file_content") or payload.get("config")
    if not qr_content and pr.testing_totp_secret:
        qr_content = get_totp_uri(pr.testing_totp_secret, pr.vpn_username or "researcher", program.title if program else None)
    if not qr_content:
        qr_content = jsonish(payload)

    img = qrcode.make(qr_content)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return Response(content=buf.getvalue(), media_type="image/png")


@router.post("/admin/vpn/revoke")
def admin_revoke_credential(body: AdminRevokeRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_role(current_user, UserType.ADMIN)
    if body.credential_id:
        credential = db.query(VPN_Credential).filter(VPN_Credential.credential_id == uuid_to_bin(body.credential_id)).first()
        if not credential:
            raise HTTPException(404, "Credential not found")
        credential.revoked_at = datetime.now(timezone.utc)
        write_audit(db, "VPN_CREDENTIAL_REVOKED_ADMIN", bin_to_uuid(current_user.user_id), "vpn_credential", body.credential_id)
        db.commit()
        return {"message": "Credential revoked", "credential_id": body.credential_id}

    if body.program_researcher_id:
        from app.services.vpn_service import revoke_access
        result = revoke_access(body.program_researcher_id, db)
        db.commit()
        write_audit(db, "VPN_ACCESS_REVOKED_ADMIN", bin_to_uuid(current_user.user_id), "program_researcher", body.program_researcher_id, new_payload=result)
        db.commit()
        return result

    raise HTTPException(400, "Provide credential_id or program_researcher_id")
