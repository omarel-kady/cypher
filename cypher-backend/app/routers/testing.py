import secrets
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType, Researcher as ResearcherModel
from app.models.application import Program_Researcher, ProgramResearcherStatus
from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.services.vpn_service import generate_vpn_credentials, generate_totp_secret, get_totp_uri

router = APIRouter(prefix="/programs", tags=["Testing"])


@router.post("/{program_id}/testing/setup")
def setup_testing(
    program_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Org owner triggers VPN/MFA setup for all active researchers in a program."""
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access denied")

    active_researchers = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == uuid_to_bin(program_id),
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).all()

    provisioned = 0
    for pr in active_researchers:
        if pr.vpn_username and pr.vpn_password and pr.testing_totp_secret:
            continue  # already provisioned
        researcher_uuid = bin_to_uuid(pr.researcher_id)
        creds = generate_vpn_credentials(researcher_uuid, program_id)
        pr.vpn_username = creds["vpn_username"]
        pr.assigned_ip_address = creds["assigned_ip_address"]
        pr.vpn_password = secrets.token_urlsafe(16)
        pr.testing_totp_secret = generate_totp_secret()
        pr.mfa_confirmed = False
        provisioned += 1

    db.commit()
    return {"message": f"Testing environment configured. {provisioned} researcher(s) provisioned."}


@router.get("/{program_id}/testing/credentials")
def get_testing_credentials(
    program_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return VPN credentials only to the ACTIVE researcher for this program."""
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can access testing credentials")

    researcher = db.query(ResearcherModel).filter(ResearcherModel.user_id == current_user.user_id).first()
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
        raise HTTPException(503, "Testing environment not yet configured. Contact the program organizer.")

    totp_uri = get_totp_uri(pr.testing_totp_secret, pr.vpn_username) if pr.testing_totp_secret else None
    vpn_config = (
        f"[Interface]\n"
        f"PrivateKey = <your-private-key>\n"
        f"Address = {pr.assigned_ip_address}/24\n\n"
        f"[Peer]\n"
        f"PublicKey = <server-public-key>\n"
        f"Endpoint = vpn.cypher.io:51820\n"
        f"AllowedIPs = 10.100.0.0/16\n"
    ) if pr.assigned_ip_address else None

    return {
        "vpn_username": pr.vpn_username,
        "vpn_password": pr.vpn_password,
        "assigned_ip_address": pr.assigned_ip_address,
        "vpn_host": "vpn.cypher.io",
        "vpn_config": vpn_config,
        "totp_uri": totp_uri,
        "testing_totp_secret": pr.testing_totp_secret,
        "mfa_confirmed": pr.mfa_confirmed,
        "nda_status": pr.nda_status,
        "joined_at": pr.joined_at,
    }
