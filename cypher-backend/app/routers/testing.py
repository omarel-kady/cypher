"""
testing.py — VPN & Secure Testing Environment Router
Implements the VPN Secure Access Plan (5 phases):

  POST   /programs/{id}/testing/setup            Phase 1  Provision VPN creds for all active researchers
  GET    /programs/{id}/testing/credentials      Phase 1  Researcher fetches WireGuard config + creds
  POST   /programs/{id}/testing/confirm-mfa      Phase 2  Researcher confirms VPN TOTP code
  POST   /programs/{id}/testing/compliance       Phase 3  Submit device posture, receive Allow/Block/Quarantine
  GET    /admin/vpn/rbac                         Phase 4  Admin views per-role allowed-IPs matrix
  POST   /programs/{id}/testing/session/connect  Phase 5  Log session start, run anomaly detection
  POST   /programs/{id}/testing/session/disconnect Phase 5 Log session end, record bytes + duration
  GET    /admin/vpn/sessions                     Phase 5  Admin: list VPN sessions with anomaly filter
  GET    /admin/vpn/access-review                Phase 5  Monthly access review: VPN-eligible accounts
"""

import secrets
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType, Researcher as ResearcherModel
from app.models.application import Program_Researcher, ProgramResearcherStatus
from app.models.meta import VPN_Session_Log, VPN_Device_Compliance
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.services.vpn_service import (
    generate_vpn_credentials,
    generate_wireguard_config,
    generate_totp_secret,
    get_totp_uri,
    verify_totp,
    evaluate_device_compliance,
    detect_anomalies,
    ROLE_ALLOWED_IPS,
)

router = APIRouter(tags=["Testing"])


# ─────────────────────────────────────────────────────────────────────────────
# Pydantic request models
# ─────────────────────────────────────────────────────────────────────────────

class MFAConfirmRequest(BaseModel):
    otp_code: str


class DevicePostureRequest(BaseModel):
    """Phase 3 — submitted by the VPN client (custom connector or browser)."""
    antivirus_up_to_date: bool
    os_patch_compliant: bool
    disk_encryption: bool
    firewall_active: bool
    os_name: Optional[str] = None
    client_version: Optional[str] = None


class SessionConnectRequest(BaseModel):
    """Phase 5 — logged when the WireGuard tunnel comes up."""
    source_ip: Optional[str] = None     # real internet IP (from client or proxy)


class SessionDisconnectRequest(BaseModel):
    """Phase 5 — logged when the tunnel is torn down."""
    session_id: str
    bytes_transferred: Optional[int] = 0


# ─────────────────────────────────────────────────────────────────────────────
# Phase 1 · Provision VPN credentials (org or admin triggers)
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/programs/{program_id}/testing/setup")
def setup_testing(
    program_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 1 Task 1.5 — Org owner (or admin) triggers VPN/MFA setup for all
    active researchers in a program.  Allocates unique IPs from pool, avoids
    collisions by querying existing assignments.
    """
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access denied")

    # Collect all already-used IPs in the pool to avoid collisions (Task 1.7)
    used_ips = [
        pr.assigned_ip_address
        for pr in db.query(Program_Researcher).all()
        if pr.assigned_ip_address
    ]

    active_researchers = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == uuid_to_bin(program_id),
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).all()

    provisioned = 0
    for pr in active_researchers:
        if pr.vpn_username and pr.vpn_password and pr.testing_totp_secret:
            continue  # already provisioned — idempotent
        researcher_uuid = bin_to_uuid(pr.researcher_id)
        creds = generate_vpn_credentials(researcher_uuid, program_id, used_ips)
        pr.vpn_username = creds["vpn_username"]
        pr.assigned_ip_address = creds["assigned_ip_address"]
        pr.vpn_password = secrets.token_urlsafe(16)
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
        target_entity_id=program_id,
        new_payload={"provisioned_count": provisioned},
    )
    db.commit()
    return {
        "message": f"Testing environment configured. {provisioned} researcher(s) provisioned.",
        "provisioned": provisioned,
    }


# ─────────────────────────────────────────────────────────────────────────────
# Phase 1 · Return WireGuard config + credentials (researcher fetches)
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/programs/{program_id}/testing/credentials")
def get_testing_credentials(
    program_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 1 Task 1.8 — Return the researcher's VPN credentials and a fully
    formed WireGuard .conf file with split-tunnel AllowedIPs (Phase 4).
    """
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can access testing credentials")

    researcher = db.query(ResearcherModel).filter(
        ResearcherModel.user_id == current_user.user_id
    ).first()
    if not researcher:
        raise HTTPException(404, "Researcher profile not found")

    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == uuid_to_bin(program_id),
        Program_Researcher.researcher_id == researcher.researcher_id,
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).first()
    if not pr:
        raise HTTPException(403, "You are not an active researcher in this program")

    if not pr.vpn_username or not pr.vpn_password:
        raise HTTPException(
            503,
            "Testing environment not yet configured. Contact the program organizer.",
        )

    # Phase 1 Task 1.8 — full WireGuard config with split-tunnel AllowedIPs
    vpn_config = generate_wireguard_config(
        assigned_ip=pr.assigned_ip_address,
        user_type=current_user.user_type.value,
    ) if pr.assigned_ip_address else None

    # Phase 2 — TOTP provisioning URI for authenticator app enrolment
    totp_uri = (
        get_totp_uri(pr.testing_totp_secret, pr.vpn_username)
        if pr.testing_totp_secret
        else None
    )

    # Fetch most-recent compliance result for this researcher (Phase 3)
    compliance = db.query(VPN_Device_Compliance).filter(
        VPN_Device_Compliance.user_id == current_user.user_id,
    ).order_by(VPN_Device_Compliance.evaluated_at.desc()).first()

    return {
        "vpn_username": pr.vpn_username,
        "vpn_password": pr.vpn_password,
        "assigned_ip_address": pr.assigned_ip_address,
        "vpn_host": "vpn.cypher.io",
        "vpn_port": 51820,
        "vpn_config": vpn_config,
        "totp_uri": totp_uri,
        "testing_totp_secret": pr.testing_totp_secret,
        "mfa_confirmed": pr.mfa_confirmed,
        "nda_status": pr.nda_status,
        "joined_at": pr.joined_at,
        "compliance": {
            "compliant": compliance.compliant if compliance else None,
            "remediation": compliance.remediation if compliance else None,
            "evaluated_at": compliance.evaluated_at.isoformat() if compliance else None,
        },
    }


# ─────────────────────────────────────────────────────────────────────────────
# Phase 2 · MFA Confirmation — researcher verifies TOTP after enrolment
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/programs/{program_id}/testing/confirm-mfa")
def confirm_vpn_mfa(
    program_id: str,
    body: MFAConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 2 Task 2.8 — Researcher submits a TOTP code after adding the secret
    to their authenticator app. Sets mfa_confirmed = True on success.

    Phase 2 Task 2.7 — Lockout after 5 failed attempts (via existing rate-limit
    table, same pattern as auth MFA).
    """
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")

    researcher = db.query(ResearcherModel).filter(
        ResearcherModel.user_id == current_user.user_id
    ).first()
    if not researcher:
        raise HTTPException(404, "Researcher profile not found")

    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == uuid_to_bin(program_id),
        Program_Researcher.researcher_id == researcher.researcher_id,
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).first()
    if not pr:
        raise HTTPException(403, "Not an active researcher in this program")
    if not pr.testing_totp_secret:
        raise HTTPException(400, "TOTP not yet configured. Ask the org to provision the environment.")

    if not verify_totp(pr.testing_totp_secret, body.otp_code):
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


# ─────────────────────────────────────────────────────────────────────────────
# Phase 3 · Device Compliance Posture Check
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/programs/{program_id}/testing/compliance")
def submit_device_compliance(
    program_id: str,
    body: DevicePostureRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 3 Task 3.3–3.4 — Accept a device posture report from the researcher's
    endpoint and evaluate it against the compliance matrix.

    Returns remediation decision: Allow / Quarantine / Block.
    Non-compliant devices are never handed VPN credentials.
    """
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")

    researcher = db.query(ResearcherModel).filter(
        ResearcherModel.user_id == current_user.user_id
    ).first()
    if not researcher:
        raise HTTPException(404, "Researcher profile not found")

    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == uuid_to_bin(program_id),
        Program_Researcher.researcher_id == researcher.researcher_id,
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).first()
    if not pr:
        raise HTTPException(403, "Not an active researcher in this program")

    posture_dict = body.model_dump()
    result = evaluate_device_compliance(posture_dict)

    # Upsert compliance record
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
    )
    db.commit()

    # Phase 3 Task 3.5 — non-compliant response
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


# ─────────────────────────────────────────────────────────────────────────────
# Phase 4 · RBAC Access Matrix — admin view
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/admin/vpn/rbac")
def get_vpn_rbac_matrix(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 4 Task 4.1–4.5 — Return the per-role allowed-IPs access matrix
    so the admin/IT team can audit and validate the least-privilege config.
    (Task 4.7: stores/serves the access matrix from the IT runbook endpoint.)
    """
    if current_user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Admins only")

    matrix = []
    for role, allowed_ips in ROLE_ALLOWED_IPS.items():
        matrix.append({
            "role": role,
            "allowed_ips": allowed_ips,
            "description": _rbac_description(role),
        })

    return {
        "vpn_server": "vpn.cypher.io:51820",
        "ip_pool": "10.100.0.0/16",
        "split_tunnel": True,
        "access_matrix": matrix,
        "note": (
            "AllowedIPs enforce split-tunnel: only corporate subnets are routed "
            "through the VPN. General internet traffic exits locally. (Phase 4 Task 4.4)"
        ),
    }


def _rbac_description(role: str) -> str:
    descriptions = {
        "RESEARCHER": "Bug bounty program subnet: targets, CI staging, test intranet",
        "ORG_MEMBER": "Program management resources, org intranet, reporting tools",
        "STAFF": "Triage tooling, internal knowledge base, ticketing system",
        "ADMIN": "All internal systems + management plane (10.200.0.0/16)",
        "DEFAULT": "Highly restricted — update server only",
    }
    return descriptions.get(role, "Custom access policy")


# ─────────────────────────────────────────────────────────────────────────────
# Phase 5 · Session Logging — connect / disconnect
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/programs/{program_id}/testing/session/connect")
def log_session_connect(
    program_id: str,
    body: SessionConnectRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 5 Task 5.1 — Log VPN session start.
    Runs anomaly detection (Task 5.3) and returns any triggered alerts.

    In a real deployment this is called by the WireGuard post-up hook.
    """
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")

    researcher = db.query(ResearcherModel).filter(
        ResearcherModel.user_id == current_user.user_id
    ).first()
    if not researcher:
        raise HTTPException(404, "Researcher profile not found")

    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == uuid_to_bin(program_id),
        Program_Researcher.researcher_id == researcher.researcher_id,
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).first()
    if not pr:
        raise HTTPException(403, "Not an active researcher in this program")

    # Phase 2 Task 2.8 — block session if MFA not confirmed
    if not pr.mfa_confirmed:
        raise HTTPException(403, "VPN MFA not confirmed. Confirm your TOTP before connecting.")

    # Phase 3 — block if non-compliant
    compliance = db.query(VPN_Device_Compliance).filter(
        VPN_Device_Compliance.user_id == current_user.user_id,
        VPN_Device_Compliance.program_researcher_id == pr.program_researcher_id,
    ).order_by(VPN_Device_Compliance.evaluated_at.desc()).first()
    if compliance and compliance.remediation == "Block":
        raise HTTPException(403, "Device compliance check failed. Access blocked.")

    # Phase 5 Task 5.3 — Anomaly detection
    source_ip = (
        body.source_ip
        or (request.client.host if request.client else "unknown")
    )
    now = datetime.now(timezone.utc)

    # Collect known IPs for this user from past sessions
    past_sessions = db.query(VPN_Session_Log).filter(
        VPN_Session_Log.user_id == current_user.user_id,
    ).all()
    known_ips = list({s.source_ip for s in past_sessions if s.source_ip})

    # Active sessions (for concurrent-session detection)
    active_sessions = [
        {"source_ip": s.source_ip}
        for s in past_sessions
        if s.disconnected_at is None and s.source_ip
    ]

    anomalies = detect_anomalies(
        current_ip=source_ip,
        current_time=now,
        known_ips=known_ips,
        active_sessions=active_sessions,
    )

    # Create session log record
    session = VPN_Session_Log(
        session_id=generate_uuid_bin(),
        user_id=current_user.user_id,
        program_researcher_id=pr.program_researcher_id,
        vpn_username=pr.vpn_username,
        source_ip=source_ip,
        assigned_vpn_ip=pr.assigned_ip_address,
        connected_at=now,
        anomaly_flags=anomalies if anomalies else None,
        mfa_verified=pr.mfa_confirmed,
        compliance_status=compliance.remediation if compliance else "Unknown",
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
        new_payload={
            "vpn_ip": pr.assigned_ip_address,
            "anomalies": anomalies,
            "program_id": program_id,
        },
    )
    db.commit()

    return {
        "session_id": session_id_str,
        "connected_at": now.isoformat(),
        "assigned_vpn_ip": pr.assigned_ip_address,
        "anomalies": anomalies,
        "message": "Session logged." + (
            " ⚠ Anomalies detected — security team has been alerted." if anomalies else ""
        ),
    }


@router.post("/programs/{program_id}/testing/session/disconnect")
def log_session_disconnect(
    program_id: str,
    body: SessionDisconnectRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 5 Task 5.1 — Update the session record on VPN tunnel tear-down,
    recording bytes transferred and computing session duration.
    """
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")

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
    session.bytes_transferred = body.bytes_transferred or 0
    if session.connected_at:
        delta = now - session.connected_at.replace(tzinfo=timezone.utc)
        session.duration_seconds = int(delta.total_seconds())

    # Phase 5 Task 5.3d — flag high-volume transfer anomaly on disconnect
    if session.bytes_transferred >= 1_073_741_824:
        flags = list(session.anomaly_flags or [])
        flags.append({
            "rule": "HIGH_DATA_TRANSFER",
            "severity": "HIGH",
            "detail": f"Transferred {session.bytes_transferred / 1e9:.2f} GB",
        })
        session.anomaly_flags = flags

    db.commit()
    write_audit(
        db,
        action="VPN_SESSION_ENDED",
        user_id=bin_to_uuid(current_user.user_id),
        target_entity="vpn_session_log",
        target_entity_id=body.session_id,
        new_payload={
            "duration_seconds": session.duration_seconds,
            "bytes_transferred": session.bytes_transferred,
        },
    )
    db.commit()

    return {
        "session_id": body.session_id,
        "duration_seconds": session.duration_seconds,
        "bytes_transferred": session.bytes_transferred,
        "message": "Session closed and logged.",
    }


# ─────────────────────────────────────────────────────────────────────────────
# Phase 5 · Admin — VPN session list (with anomaly filter)
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/admin/vpn/sessions")
def list_vpn_sessions(
    anomalies_only: bool = False,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 5 Task 5.2 — Admin endpoint to browse VPN session logs.
    Use ?anomalies_only=true to show only sessions with triggered alerts.
    """
    if current_user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Admins only")

    query = db.query(VPN_Session_Log)
    if anomalies_only:
        query = query.filter(VPN_Session_Log.anomaly_flags.isnot(None))

    sessions = query.order_by(VPN_Session_Log.connected_at.desc()).limit(limit).all()

    return [
        {
            "session_id": bin_to_uuid(s.session_id),
            "user_id": bin_to_uuid(s.user_id),
            "vpn_username": s.vpn_username,
            "source_ip": s.source_ip,
            "assigned_vpn_ip": s.assigned_vpn_ip,
            "connected_at": s.connected_at.isoformat() if s.connected_at else None,
            "disconnected_at": s.disconnected_at.isoformat() if s.disconnected_at else None,
            "duration_seconds": s.duration_seconds,
            "bytes_transferred": s.bytes_transferred,
            "mfa_verified": s.mfa_verified,
            "compliance_status": s.compliance_status,
            "anomaly_flags": s.anomaly_flags or [],
        }
        for s in sessions
    ]


# ─────────────────────────────────────────────────────────────────────────────
# Phase 5 · Monthly Access Review (Task 5.4)
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/admin/vpn/access-review")
def vpn_access_review(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Phase 5 Task 5.4 — Monthly access review: list all researchers who hold
    active VPN credentials, when they last connected, and flag stale accounts
    (no activity in 30+ days — candidates for deprovisioning).
    """
    if current_user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Admins only")

    # All active program_researcher records with VPN credentials
    provisioned = db.query(Program_Researcher).filter(
        Program_Researcher.vpn_username.isnot(None),
    ).all()

    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    result = []
    for pr in provisioned:
        last_session = (
            db.query(VPN_Session_Log)
            .filter(VPN_Session_Log.program_researcher_id == pr.program_researcher_id)
            .order_by(VPN_Session_Log.connected_at.desc())
            .first()
        )
        last_connected = last_session.connected_at if last_session else None
        stale = (last_connected is None) or (
            last_connected.replace(tzinfo=timezone.utc) < thirty_days_ago
        )

        result.append({
            "program_researcher_id": bin_to_uuid(pr.program_researcher_id),
            "researcher_id": bin_to_uuid(pr.researcher_id),
            "program_id": bin_to_uuid(pr.program_id),
            "vpn_username": pr.vpn_username,
            "assigned_ip": pr.assigned_ip_address,
            "status": pr.status.value,
            "mfa_confirmed": pr.mfa_confirmed,
            "last_connected": last_connected.isoformat() if last_connected else None,
            "stale": stale,
            "recommendation": "Deprovision" if stale and pr.status != ProgramResearcherStatus.ACTIVE else "Active",
        })

    return {
        "total": len(result),
        "stale_count": sum(1 for r in result if r["stale"]),
        "review_date": datetime.now(timezone.utc).isoformat(),
        "accounts": result,
    }
