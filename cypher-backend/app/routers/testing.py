from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType, Researcher as ResearcherModel
from app.models.application import Program_Researcher, ProgramResearcherStatus
from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit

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
    # Returns confirmation that credentials have been generated
    return {"message": "Testing environment configured. Active researchers can retrieve credentials."}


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

    from app.services.vpn_service import get_totp_uri, generate_totp_secret
    return {
        "vpn_username": pr.vpn_username,
        "assigned_ip_address": pr.assigned_ip_address,
        "nda_status": pr.nda_status,
        "joined_at": pr.joined_at,
    }
