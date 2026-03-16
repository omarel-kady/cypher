from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType, Researcher as ResearcherModel
from app.models.program import Program
from app.models.application import Application, Program_Researcher, ApplicationStatus, ProgramResearcherStatus, NDAStatus
from app.models.org import Organization, Organization_Member
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.services.vpn_service import generate_vpn_credentials

router = APIRouter(tags=["Applications"])


class ApplyRequest(BaseModel):
    cover_letter: Optional[str] = None


class ReviewApplicationRequest(BaseModel):
    notes: Optional[str] = None


def _get_researcher(db: Session, user: User) -> ResearcherModel:
    r = db.query(ResearcherModel).filter(ResearcherModel.user_id == user.user_id).first()
    if not r:
        raise HTTPException(404, "Researcher profile not found")
    return r


def _get_org_for_user(db: Session, user: User) -> Optional[Organization]:
    m = db.query(Organization_Member).filter(
        Organization_Member.user_id == user.user_id,
        Organization_Member.is_active == True,
    ).first()
    if not m:
        return None
    return db.query(Organization).filter(Organization.organization_id == m.organization_id).first()


# POST /programs/{id}/apply
@router.post("/programs/{program_id}/apply", status_code=201)
def apply_to_program(
    program_id: str,
    body: ApplyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can apply to programs")

    researcher = _get_researcher(db, current_user)
    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")
    if program.status.value not in ["PUBLISHED"]:
        raise HTTPException(400, "Program is not accepting applications")

    # Private programs: researcher must have a valid invitation
    from app.models.program import ProgramVisibility, ProgramInvitation
    from app.models.org import InvitationStatus
    if program.visibility == ProgramVisibility.PRIVATE:
        invitation = db.query(ProgramInvitation).filter(
            ProgramInvitation.program_id == program.program_id,
            ProgramInvitation.invited_researcher_id == researcher.researcher_id,
            ProgramInvitation.status == InvitationStatus.PENDING,
            ProgramInvitation.expires_at > datetime.now(timezone.utc),
        ).first()
        if not invitation:
            raise HTTPException(403, "You need a valid invitation to apply to this private program")

    existing = db.query(Application).filter(
        Application.program_id == program.program_id,
        Application.researcher_id == researcher.researcher_id,
        Application.status != ApplicationStatus.WITHDRAWN,
    ).first()
    if existing:
        raise HTTPException(400, "You have already applied to this program")

    app = Application(
        application_id=generate_uuid_bin(),
        program_id=program.program_id,
        researcher_id=researcher.researcher_id,
        status=ApplicationStatus.PENDING,
        cover_letter=body.cover_letter,
        created_at=datetime.now(timezone.utc),
    )
    db.add(app)
    db.commit()

    write_audit(db, action="APPLICATION_SUBMITTED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="application", target_entity_id=bin_to_uuid(app.application_id))
    db.commit()
    return {"message": "Application submitted", "application_id": bin_to_uuid(app.application_id)}


# GET /programs/{id}/applications (org only, anonymised)
@router.get("/programs/{program_id}/applications")
def list_applications(
    program_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access denied")

    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    if current_user.user_type == UserType.ORG_MEMBER:
        org = _get_org_for_user(db, current_user)
        if not org or org.organization_id != program.organization_id:
            raise HTTPException(403, "You do not own this program")

    apps = db.query(Application).filter(Application.program_id == program.program_id).all()
    result = []
    for a in apps:
        researcher = db.query(ResearcherModel).filter(ResearcherModel.researcher_id == a.researcher_id).first()
        # IDENTITY MASKING: NEVER return name, email, phone, profile_pic_url
        result.append({
            "application_id": bin_to_uuid(a.application_id),
            "status": a.status,
            "created_at": a.created_at,
            # Anonymised researcher profile only
            "researcher": {
                "researcher_id": bin_to_uuid(researcher.researcher_id) if researcher else None,
                "reputation_score": researcher.reputation_score if researcher else 0,
                "expertise_area": researcher.expertise_area if researcher else None,
                "country": researcher.country if researcher else None,
                # NO alias, bio, profile_pic_url, or any user identity fields
            } if researcher else None,
        })
    return result


# POST /applications/{app_id}/select
@router.post("/applications/{application_id}/select")
def select_application(
    application_id: str,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access denied")

    app = db.query(Application).filter(Application.application_id == uuid_to_bin(application_id)).first()
    if not app:
        raise HTTPException(404, "Application not found")
    if app.status != ApplicationStatus.PENDING:
        raise HTTPException(400, f"Application is already {app.status}")

    program = db.query(Program).filter(Program.program_id == app.program_id).first()
    if current_user.user_type == UserType.ORG_MEMBER:
        org = _get_org_for_user(db, current_user)
        if not org or org.organization_id != program.organization_id:
            raise HTTPException(403, "Access denied")

    app.status = ApplicationStatus.SELECTED
    app.reviewed_at = datetime.now(timezone.utc)
    app.reviewed_by_user_id = current_user.user_id
    db.flush()

    # Create Program_Researcher record with NDA SENT
    pr = Program_Researcher(
        program_researcher_id=generate_uuid_bin(),
        program_id=app.program_id,
        researcher_id=app.researcher_id,
        status=ProgramResearcherStatus.PENDING,
        nda_status=NDAStatus.SENT,
    )
    db.add(pr)
    db.commit()

    # Notify researcher
    researcher_user = (
        db.query(User)
        .join(ResearcherModel, ResearcherModel.user_id == User.user_id)
        .filter(ResearcherModel.researcher_id == app.researcher_id)
        .first()
    )
    if researcher_user:
        bg.add_task(
            _notify_selection, researcher_user.email, program.title
        )

    write_audit(db, action="APPLICATION_SELECTED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="application", target_entity_id=application_id)
    db.commit()
    return {"message": "Researcher selected and NDA sent"}


def _notify_selection(email: str, program_title: str):
    from app.tasks.email_tasks import send_selection_notification
    send_selection_notification.delay(researcher_email=email, program_title=program_title)


# POST /applications/{app_id}/accept (researcher signs NDA)
@router.post("/applications/{application_id}/accept")
def accept_selection(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can accept selections")

    researcher = _get_researcher(db, current_user)
    app = db.query(Application).filter(Application.application_id == uuid_to_bin(application_id)).first()
    if not app:
        raise HTTPException(404, "Application not found")
    if app.researcher_id != researcher.researcher_id:
        raise HTTPException(403, "Access denied")
    if app.status != ApplicationStatus.SELECTED:
        raise HTTPException(400, "Application is not in SELECTED state")

    # Sign NDA and activate Program_Researcher
    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == app.program_id,
        Program_Researcher.researcher_id == researcher.researcher_id,
    ).first()
    if pr:
        pr.nda_status = NDAStatus.SIGNED
        pr.nda_signed_at = datetime.now(timezone.utc)
        pr.status = ProgramResearcherStatus.ACTIVE

        # Generate VPN credentials
        creds = generate_vpn_credentials(
            bin_to_uuid(researcher.researcher_id),
            bin_to_uuid(app.program_id),
        )
        pr.vpn_username = creds["vpn_username"]
        pr.assigned_ip_address = creds["assigned_ip_address"]

    db.commit()
    write_audit(db, action="NDA_SIGNED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="application", target_entity_id=application_id)
    db.commit()
    return {"message": "NDA signed. You are now an active researcher in this program."}


# POST /applications/{app_id}/reject
@router.post("/applications/{application_id}/reject")
def reject_application(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    app = db.query(Application).filter(Application.application_id == uuid_to_bin(application_id)).first()
    if not app:
        raise HTTPException(404, "Application not found")

    if current_user.user_type == UserType.RESEARCHER:
        researcher = _get_researcher(db, current_user)
        if app.researcher_id != researcher.researcher_id:
            raise HTTPException(403, "Access denied")
        app.status = ApplicationStatus.WITHDRAWN
    elif current_user.user_type in [UserType.ORG_MEMBER, UserType.ADMIN]:
        app.status = ApplicationStatus.REJECTED
        app.reviewed_at = datetime.now(timezone.utc)
        app.reviewed_by_user_id = current_user.user_id
    else:
        raise HTTPException(403, "Access denied")

    db.commit()
    return {"message": "Application rejected/withdrawn"}


# GET /researcher/applications (my applications)
@router.get("/researcher/applications")
def my_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")
    researcher = _get_researcher(db, current_user)
    apps = db.query(Application).filter(Application.researcher_id == researcher.researcher_id).all()
    result = []
    for a in apps:
        program = db.query(Program).filter(Program.program_id == a.program_id).first()
        result.append({
            "application_id": bin_to_uuid(a.application_id),
            "program_id": bin_to_uuid(a.program_id),
            "program_title": program.title if program else None,
            "status": a.status,
            "cover_letter": a.cover_letter,
            "created_at": a.created_at,
            "reviewed_at": a.reviewed_at,
        })
    return result
