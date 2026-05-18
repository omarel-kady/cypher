from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Request
from sqlalchemy.orm import Session
import hashlib
import re
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType, Researcher as ResearcherModel
from app.models.program import Program, Program_Setting, Program_Reward_Config
from app.models.application import Application, Program_Researcher, ApplicationStatus, ProgramResearcherStatus, NDAStatus
from app.models.org import Organization, Organization_Member
from app.models.report import Vulnerability_Report, Bug, BugStatus
from app.models.finance import Invoice, InvoiceStatus
from app.services.researcher_readiness import (
    raise_if_researcher_not_ready,
    researcher_missing_readiness_step,
)
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.services.vpn_service import generate_vpn_credentials, revoke_access
from app.config import settings
from app.constants.currency import DEFAULT_CURRENCY_CODE, format_money

router = APIRouter(tags=["Applications"])


class ApplyRequest(BaseModel):
    cover_letter: Optional[str] = None


class SignNDARequest(BaseModel):
    agreed: bool  # must be True to sign


class DirectInviteRequest(BaseModel):
    researcher_id: str


def _get_researcher(db: Session, user: User) -> ResearcherModel:
    r = db.query(ResearcherModel).filter(ResearcherModel.user_id == user.user_id).first()
    if not r:
        raise HTTPException(404, "Researcher profile not found")
    return r


def _get_org_for_user(db: Session, user: User) -> Optional[Organization]:
    """Return the user's first active org (kept for backward compat)."""
    m = db.query(Organization_Member).filter(
        Organization_Member.user_id == user.user_id,
        Organization_Member.is_active == True,
    ).first()
    if not m:
        return None
    return db.query(Organization).filter(Organization.organization_id == m.organization_id).first()


def _user_owns_program(db: Session, user: User, program: Program) -> bool:
    """True if the user is an active member of the org that owns the program.
    Handles users who belong to multiple organisations."""
    return db.query(Organization_Member).filter(
        Organization_Member.user_id == user.user_id,
        Organization_Member.organization_id == program.organization_id,
        Organization_Member.is_active == True,
    ).first() is not None


def _hacker_alias(researcher_id) -> str:
    """Generate a stable, anonymous display alias from the researcher ID (string or bytes)."""
    rid = str(researcher_id).replace("-", "")
    num = int(rid[:6], 16) % 9000 + 1000
    return f"Hacker #{num}"


def _bugs_found_count(db: Session, researcher_id) -> int:
    """Count total confirmed bugs across all reports by this researcher."""
    rid = bin_to_uuid(researcher_id) if not isinstance(researcher_id, str) else researcher_id
    reports = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.researcher_id == rid
    ).all()
    total = 0
    for r in reports:
        total += db.query(Bug).filter(
            Bug.report_id == r.report_id,
            Bug.status == BugStatus.CONFIRMED,
        ).count()
    return total


def _accepted_reports_pct(db: Session, researcher_id) -> Optional[float]:
    """Percentage of submitted reports that were accepted — used as CVSS accuracy proxy."""
    rid = bin_to_uuid(researcher_id) if not isinstance(researcher_id, str) else researcher_id
    total = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.researcher_id == rid
    ).count()
    if total == 0:
        return None
    accepted = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.researcher_id == rid,
        Vulnerability_Report.status.in_(["ACCEPTED", "RESOLVED"]),
    ).count()
    return round(accepted / total * 100, 1)


def _bounty_summary(reward_config: Optional[Program_Reward_Config]) -> dict:
    if not reward_config:
        return {}
    return {
        "low": [str(reward_config.low_bounty_min), str(reward_config.low_bounty_max)],
        "medium": [str(reward_config.medium_bounty_min), str(reward_config.medium_bounty_max)],
        "high": [str(reward_config.high_bounty_min), str(reward_config.high_bounty_max)],
        "critical": [str(reward_config.critical_bounty_min), str(reward_config.critical_bounty_max)],
    }


_CONTACT_PATTERNS = [
    re.compile(r"[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}", re.IGNORECASE),
    re.compile(r"(?:\+?\d[\d\s().-]{7,}\d)"),
    re.compile(r"\b(?:whatsapp|telegram|signal|discord|skype|gmail|outlook|hotmail|protonmail)\b", re.IGNORECASE),
    re.compile(r"\b(?:contact me|email me|message me|dm me|reach me|call me|text me)\b", re.IGNORECASE),
]


def _validate_application_cover_letter(cover_letter: Optional[str]) -> None:
    if not cover_letter:
        return

    for pattern in _CONTACT_PATTERNS:
        if pattern.search(cover_letter):
            raise HTTPException(
                400,
                "Cover letters cannot include email addresses, phone numbers, or external contact details. Keep all coordination inside Cypher.",
            )


# ---------------------------------------------------------------------------
# Act 1 — The Application and The Mask
# ---------------------------------------------------------------------------

@router.post("/programs/{program_id}/apply", status_code=201)
def apply_to_program(
    program_id: str,
    body: ApplyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """1.0-1.4 Researcher applies; identity is masked from the moment of save."""
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can apply to programs")

    researcher = _get_researcher(db, current_user)
    raise_if_researcher_not_ready(db, current_user, researcher)

    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")
    if program.status.value not in ["PUBLISHED"]:
        raise HTTPException(400, "Program is not accepting applications")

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
        Application.status.notin_([ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN]),
    ).first()
    if existing:
        raise HTTPException(400, "You have already applied to this program")

    _validate_application_cover_letter(body.cover_letter)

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
    return {"message": "Application received", "application_id": bin_to_uuid(app.application_id)}


# ---------------------------------------------------------------------------
# Act 2 — The Blind Review (org fetches anonymised profiles)
# ---------------------------------------------------------------------------

@router.get("/programs/{program_id}/applications")
def list_applications(
    program_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """2.0-2.3 Return anonymised applicant stat-cards — NO PII ever exposed here."""
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access denied")

    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    if current_user.user_type == UserType.ORG_MEMBER:
        if not _user_owns_program(db, current_user, program):
            raise HTTPException(403, "You do not own this program")

    apps = db.query(Application).filter(Application.program_id == program.program_id).all()
    result = []
    for a in apps:
        researcher = db.query(ResearcherModel).filter(
            ResearcherModel.researcher_id == a.researcher_id
        ).first()

        pr = db.query(Program_Researcher).filter(
            Program_Researcher.program_id == a.program_id,
            Program_Researcher.researcher_id == a.researcher_id,
        ).first()

        # If identity has been revealed (NDA signed), include real name for org
        identity_revealed = pr.identity_revealed if pr else False
        researcher_user = None
        if identity_revealed and researcher:
            researcher_user = db.query(User).filter(
                User.user_id == researcher.user_id
            ).first()

        result.append({
            "application_id": bin_to_uuid(a.application_id),
            "status": a.status,
            "created_at": a.created_at,
            "cover_letter": a.cover_letter,
            "identity_revealed": identity_revealed,
            "researcher": {
                # Always safe — anonymous stats only (until identity_revealed)
                "hacker_alias": _hacker_alias(a.researcher_id),
                "reputation_score": researcher.reputation_score if researcher else 0,
                "expertise_area": researcher.expertise_area if researcher else None,
                "country": researcher.country if researcher else None,
                "bugs_found": _bugs_found_count(db, a.researcher_id),
                "cvss_accuracy_pct": _accepted_reports_pct(db, a.researcher_id),
                # Only populated after NDA is signed:
                "real_name": researcher_user.full_name if researcher_user else None,
                "real_email": researcher_user.email if researcher_user else None,
                "profile_pic_url": researcher.profile_pic_url if identity_revealed else None,
            } if researcher else None,
        })
    return result


# ---------------------------------------------------------------------------
# Road B — VIP Fast-Track: Org directly invites a researcher to a PRIVATE program
# ---------------------------------------------------------------------------

@router.post("/programs/{program_id}/direct-invite", status_code=201)
def direct_invite_researcher(
    program_id: str,
    body: DirectInviteRequest,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Road B: Org directly invites a researcher to a PRIVATE program, creating an Application
    at SELECTED status (bypassing PENDING). Researcher enters the same Accept/NDA flow."""
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access denied")

    program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")

    if current_user.user_type == UserType.ORG_MEMBER and not _user_owns_program(db, current_user, program):
        raise HTTPException(403, "You do not own this program")

    from app.models.program import ProgramVisibility
    if program.visibility != ProgramVisibility.PRIVATE:
        raise HTTPException(400, "Direct invitations are only for PRIVATE programs. Use public applications for PUBLIC programs.")

    if program.status.value != "PUBLISHED":
        raise HTTPException(400, "Program must be PUBLISHED to invite researchers")

    # Look up the researcher
    researcher = db.query(ResearcherModel).filter(
        ResearcherModel.researcher_id == uuid_to_bin(body.researcher_id)
    ).first()
    if not researcher:
        raise HTTPException(404, "Researcher not found")

    # Check no active application already exists
    existing = db.query(Application).filter(
        Application.program_id == program.program_id,
        Application.researcher_id == researcher.researcher_id,
        Application.status.notin_([ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN]),
    ).first()
    if existing:
        raise HTTPException(409, "This researcher already has an active application for this program")

    # Create Application directly at SELECTED
    app = Application(
        application_id=generate_uuid_bin(),
        program_id=program.program_id,
        researcher_id=researcher.researcher_id,
        status=ApplicationStatus.SELECTED,
        created_at=datetime.now(timezone.utc),
        reviewed_at=datetime.now(timezone.utc),
        reviewed_by_user_id=current_user.user_id,
    )
    db.add(app)
    db.flush()

    # Create Program_Researcher record
    pr = Program_Researcher(
        program_researcher_id=generate_uuid_bin(),
        program_id=program.program_id,
        researcher_id=researcher.researcher_id,
        status=ProgramResearcherStatus.PENDING,
        nda_status=NDAStatus.NOT_SENT,
        identity_revealed=False,
    )
    db.add(pr)
    db.commit()

    # Notify researcher by email
    researcher_user = db.query(User).filter(User.user_id == researcher.user_id).first()
    if researcher_user:
        bg.add_task(_notify_selection, researcher_user.email, program.title)

    write_audit(db, action="RESEARCHER_DIRECTLY_INVITED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="application", target_entity_id=bin_to_uuid(app.application_id),
                new_payload={"researcher_id": body.researcher_id, "program_id": program_id})
    db.commit()

    return {
        "message": "Researcher invited. Awaiting their decision.",
        "application_id": bin_to_uuid(app.application_id),
        "status": "SELECTED",
    }


# ---------------------------------------------------------------------------
# Act 2 → Act 3 — Org selects a researcher
# ---------------------------------------------------------------------------

@router.post("/applications/{application_id}/select")
def select_application(
    application_id: str,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """3.0-3.3 Org selects researcher → status becomes SELECTED (Pending Researcher Approval).
    Fires notification to researcher."""
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access denied")

    app = db.query(Application).filter(
        Application.application_id == uuid_to_bin(application_id)
    ).first()
    if not app:
        raise HTTPException(404, "Application not found")
    if app.status != ApplicationStatus.PENDING:
        raise HTTPException(400, f"Application is already {app.status.value}")

    program = db.query(Program).filter(Program.program_id == app.program_id).first()
    if current_user.user_type == UserType.ORG_MEMBER:
        if not _user_owns_program(db, current_user, program):
            raise HTTPException(403, "Access denied")

    app.status = ApplicationStatus.SELECTED
    app.reviewed_at = datetime.now(timezone.utc)
    app.reviewed_by_user_id = current_user.user_id
    db.flush()

    # Create Program_Researcher record with NDA_SENT so researcher knows docs are ready
    existing_pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == app.program_id,
        Program_Researcher.researcher_id == app.researcher_id,
    ).first()
    if not existing_pr:
        pr = Program_Researcher(
            program_researcher_id=generate_uuid_bin(),
            program_id=app.program_id,
            researcher_id=app.researcher_id,
            status=ProgramResearcherStatus.PENDING,
            nda_status=NDAStatus.SENT,
            identity_revealed=False,
        )
        db.add(pr)
    db.commit()

    # 4.0 Notify researcher of selection
    researcher_user = (
        db.query(User)
        .join(ResearcherModel, ResearcherModel.user_id == User.user_id)
        .filter(ResearcherModel.researcher_id == app.researcher_id)
        .first()
    )
    if researcher_user:
        bg.add_task(_notify_selection, researcher_user.email, program.title)

    write_audit(db, action="APPLICATION_SELECTED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="application", target_entity_id=application_id)
    db.commit()
    return {"message": "Researcher selected. Notification sent — awaiting their decision."}


# ---------------------------------------------------------------------------
# Org cancels a SELECTED application (researcher hasn't accepted yet)
# ---------------------------------------------------------------------------

@router.post("/applications/{application_id}/cancel-selection")
def cancel_selection(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Org withdraws their selection before the researcher accepts.
    Sets application back to PENDING and removes the Program_Researcher record."""
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access denied")

    app = db.query(Application).filter(
        Application.application_id == uuid_to_bin(application_id)
    ).first()
    if not app:
        raise HTTPException(404, "Application not found")
    if app.status != ApplicationStatus.SELECTED:
        raise HTTPException(400, f"Cannot cancel — application status is {app.status.value}, not SELECTED")

    program = db.query(Program).filter(Program.program_id == app.program_id).first()
    if current_user.user_type == UserType.ORG_MEMBER:
        if not _user_owns_program(db, current_user, program):
            raise HTTPException(403, "Access denied")

    # Reset application to PENDING so researcher can still be reconsidered
    app.status = ApplicationStatus.PENDING
    app.reviewed_at = None
    app.reviewed_by_user_id = None

    # Remove the Program_Researcher record created at selection time
    db.query(Program_Researcher).filter(
        Program_Researcher.program_id == app.program_id,
        Program_Researcher.researcher_id == app.researcher_id,
        Program_Researcher.status == ProgramResearcherStatus.PENDING,
    ).delete()
    db.commit()

    # Notify researcher that the selection was cancelled
    researcher_user = (
        db.query(User)
        .join(ResearcherModel, ResearcherModel.user_id == User.user_id)
        .filter(ResearcherModel.researcher_id == app.researcher_id)
        .first()
    )
    if researcher_user and program:
        try:
            from app.tasks.email_tasks import send_researcher_declined_notification
            send_researcher_declined_notification.delay(researcher_user.email, program.title)
        except Exception:
            pass

    write_audit(db, action="SELECTION_CANCELLED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="application", target_entity_id=application_id)
    db.commit()
    return {"message": "Selection cancelled. Application returned to pending."}


# ---------------------------------------------------------------------------
# Act 3 — Branch A: Researcher rejects
# ---------------------------------------------------------------------------

@router.post("/applications/{application_id}/reject")
def reject_application(
    application_id: str,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """6.0-6.3 Researcher declines selection → org is notified to pick another candidate.
    Also used by org to reject PENDING applicants."""
    app = db.query(Application).filter(
        Application.application_id == uuid_to_bin(application_id)
    ).first()
    if not app:
        raise HTTPException(404, "Application not found")

    if current_user.user_type == UserType.RESEARCHER:
        researcher = _get_researcher(db, current_user)
        if app.researcher_id != researcher.researcher_id:
            raise HTTPException(403, "Access denied")

        was_selected = app.status == ApplicationStatus.SELECTED
        app.status = ApplicationStatus.WITHDRAWN

        if was_selected:
            # 6.3 Notify org that researcher declined so they can pick another
            program = db.query(Program).filter(Program.program_id == app.program_id).first()
            org_user = _get_org_owner_user(db, program)
            if org_user:
                bg.add_task(_notify_org_researcher_declined, org_user.email, program.title)

    elif current_user.user_type in [UserType.ORG_MEMBER, UserType.ADMIN]:
        app.status = ApplicationStatus.REJECTED
        app.reviewed_at = datetime.now(timezone.utc)
        app.reviewed_by_user_id = current_user.user_id
    else:
        raise HTTPException(403, "Access denied")

    # G4 — revoke VPN access when researcher withdraws or is rejected
    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == app.program_id,
        Program_Researcher.researcher_id == app.researcher_id,
    ).first()
    if pr and pr.vpn_username:
        revoke_result = revoke_access(bin_to_uuid(pr.program_researcher_id), db)
        write_audit(
            db,
            action="VPN_ACCESS_REVOKED",
            user_id=bin_to_uuid(current_user.user_id),
            target_entity="program_researcher",
            target_entity_id=bin_to_uuid(pr.program_researcher_id),
            new_payload=revoke_result,
        )

    db.commit()
    return {"message": "Application rejected"}


# ---------------------------------------------------------------------------
# Act 3 — Branch B: Researcher accepts → served NDA docs
# ---------------------------------------------------------------------------

@router.post("/applications/{application_id}/accept")
def accept_selection(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """5.0-5.3 Researcher says 'Accept'. Status → ACCEPTED.
    Returns program policy, bounty structure, and NDA text for review."""
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can accept selections")

    researcher = _get_researcher(db, current_user)
    raise_if_researcher_not_ready(db, current_user, researcher)

    app = db.query(Application).filter(
        Application.application_id == uuid_to_bin(application_id)
    ).first()
    if not app:
        raise HTTPException(404, "Application not found")
    if app.researcher_id != researcher.researcher_id:
        raise HTTPException(403, "Access denied")
    if app.status != ApplicationStatus.SELECTED:
        raise HTTPException(400, "Application is not awaiting your decision")

    app.status = ApplicationStatus.ACCEPTED

    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == app.program_id,
        Program_Researcher.researcher_id == researcher.researcher_id,
    ).first()
    if pr and pr.nda_status != NDAStatus.SIGNED:
        pr.nda_status = NDAStatus.SENT

    db.commit()

    write_audit(db, action="APPLICATION_ACCEPTED_BY_RESEARCHER",
                user_id=bin_to_uuid(current_user.user_id),
                target_entity="application", target_entity_id=application_id)
    db.commit()

    # 5.3 Serve program policy, bounty structure, and NDA for researcher to review
    program = db.query(Program).filter(Program.program_id == app.program_id).first()
    setting = db.query(Program_Setting).filter(
        Program_Setting.program_id == program.program_id
    ).first()
    reward_config = db.query(Program_Reward_Config).filter(
        Program_Reward_Config.program_id == program.program_id
    ).first()

    return {
        "message": "Selection accepted. Please review the NDA and program terms before signing.",
        "application_id": application_id,
        "nda_documents": {
            "program_title": program.title,
            "program_description": program.description,
            "policy": {
                "disclosure_policy": setting.disclosure_policy if setting else None,
                "testing_limitations": setting.testing_limitation if setting else None,
                "allow_public_disclosure": setting.allow_public_disclosure if setting else False,
            },
            "bounty_structure": _bounty_summary(reward_config),
            "nda_text": _generate_nda_text(program.title),
        },
    }


# ---------------------------------------------------------------------------
# Act 4 — The Signature and The Unmasking
# ---------------------------------------------------------------------------

@router.post("/applications/{application_id}/sign-nda")
def sign_nda(
    application_id: str,
    body: SignNDARequest,
    bg: BackgroundTasks,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """5.4-5.7 + Invoice Trigger:
    • Stores timestamped NDA signature
    • Flips identity_revealed → True on Program_Researcher
    • Pushes org notification with researcher's real identity
    • Auto-generates initial down-payment invoice (DRAFT)
    """
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can sign NDAs")
    if not body.agreed:
        raise HTTPException(400, "You must agree to the NDA to sign it")

    researcher = _get_researcher(db, current_user)
    raise_if_researcher_not_ready(db, current_user, researcher)

    app = db.query(Application).filter(
        Application.application_id == uuid_to_bin(application_id)
    ).first()
    if not app:
        raise HTTPException(404, "Application not found")
    if app.researcher_id != researcher.researcher_id:
        raise HTTPException(403, "Access denied")
    if app.status != ApplicationStatus.ACCEPTED:
        raise HTTPException(400, "You must accept the selection before signing the NDA")

    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == app.program_id,
        Program_Researcher.researcher_id == researcher.researcher_id,
    ).first()
    if not pr:
        raise HTTPException(500, "Program researcher record not found")

    program = db.query(Program).filter(Program.program_id == app.program_id).first()
    if not program:
        raise HTTPException(404, "Program not found")

    existing_invoice = db.query(Invoice).filter(
        Invoice.organization_id == program.organization_id,
        Invoice.program_id == program.program_id,
        Invoice.researcher_id == researcher.researcher_id,
        Invoice.report_id == None,
        Invoice.status == InvoiceStatus.DRAFT,
    ).order_by(Invoice.issued_at.desc()).first()

    if pr.nda_status == NDAStatus.SIGNED:
        if pr.status == ProgramResearcherStatus.ACTIVE:
            return {
                "message": "NDA already signed. The engagement is active.",
                "invoice_id": bin_to_uuid(existing_invoice.invoice_id) if existing_invoice else None,
                "status": "ACTIVE",
            }
        if pr.status == ProgramResearcherStatus.PENDING_ESCROW and existing_invoice:
            return {
                "message": "NDA already signed. Waiting for the organization to secure escrow funds.",
                "invoice_id": bin_to_uuid(existing_invoice.invoice_id),
                "status": "PENDING_ESCROW",
            }

    # 5.5-5.6 Store signed NDA
    signed_at = datetime.now(timezone.utc)
    pr.nda_status = NDAStatus.SIGNED
    pr.nda_signed_at = signed_at
    pr.nda_file_path = f"nda/{bin_to_uuid(app.program_id)}/{bin_to_uuid(researcher.researcher_id)}.signed"
    pr.status = ProgramResearcherStatus.PENDING_ESCROW

    # Store Legal Audit Trail metadata
    pr.signer_ip = request.client.host if request and request.client else "unknown"
    nda_text = _generate_nda_text(program.title)
    pr.document_hash = hashlib.sha256(nda_text.encode('utf-8')).hexdigest()


    # 5.7 Identity unmasking deferred until escrow is funded (payments.py)
    # Notify org that NDA was signed (without revealing PII yet)

    # Notify org with researcher's real identity
    org_user = _get_org_owner_user(db, program)
    if org_user:
        bg.add_task(
            _notify_nda_signed,
            org_user.email,
            program.title,
            _hacker_alias(researcher.researcher_id)
        )

    # Auto-generate initial down-payment invoice (DRAFT) so billing is ready
    invoice = existing_invoice
    if not invoice:
        invoice = _create_down_payment_invoice(db, program, researcher.researcher_id)
        db.add(invoice)
    db.commit()

    write_audit(db, action="NDA_SIGNED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="application", target_entity_id=application_id,
                new_payload={"signed_at": signed_at.isoformat(), "invoice_id": bin_to_uuid(invoice.invoice_id)})
    db.commit()

    # Inform Org Billing via Email (Mock)
    if org_user:
        bg.add_task(
            _mock_billing_email,
            org_user.email,
            program.title,
            invoice.total_bounty_amount
        )

    # Note: VPN credentials and ACTIVE state are deferred until payment holds

    return {
        "message": "NDA signed successfully. Your identity will be revealed and testing access will be granted after the organization secures escrow funds.",
        "invoice_id": bin_to_uuid(invoice.invoice_id),
        "status": "PENDING_ESCROW"
    }


# ---------------------------------------------------------------------------
# Back-out scenario: Org cancels escrow before paying
# ---------------------------------------------------------------------------
@router.post("/applications/{application_id}/cancel-escrow")
def cancel_escrow(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """3.0 The Back-out Scenario: If the Org refuses to pay after identity reveal, they can cancel."""
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access denied")

    app = db.query(Application).filter(
        Application.application_id == uuid_to_bin(application_id)
    ).first()
    if not app:
        raise HTTPException(404, "Application not found")

    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == app.program_id,
        Program_Researcher.researcher_id == app.researcher_id,
    ).first()

    if not pr or pr.status != ProgramResearcherStatus.PENDING_ESCROW:
        raise HTTPException(400, "Application is not in PENDING_ESCROW state")

    program = db.query(Program).filter(Program.program_id == app.program_id).first()
    if current_user.user_type == UserType.ORG_MEMBER:
        if not _user_owns_program(db, current_user, program):
            raise HTTPException(403, "Access denied")

    # Expire the pending escrow invoice
    invoice = db.query(Invoice).filter(
        Invoice.program_id == app.program_id,
        Invoice.researcher_id == app.researcher_id,
        Invoice.organization_id == program.organization_id,
        Invoice.status == InvoiceStatus.DRAFT,
        Invoice.report_id == None
    ).first()
    
    if invoice:
        invoice.status = InvoiceStatus.CANCELLED
        
    # Reset application and PR state
    app.status = ApplicationStatus.WITHDRAWN # Or REJECTED
    pr.status = ProgramResearcherStatus.SUSPENDED
    
    db.commit()

    write_audit(db, action="ESCROW_CANCELLED_BY_ORG", user_id=bin_to_uuid(current_user.user_id),
                target_entity="application", target_entity_id=application_id)
    db.commit()

    return {"message": "Escrow hold cancelled and application withdrawn."}



# ---------------------------------------------------------------------------
# GET NDA details for an ACCEPTED application (researcher re-fetch after page reload)
# ---------------------------------------------------------------------------

@router.get("/applications/{application_id}/nda-details")
def get_nda_details(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return NDA docs for an ACCEPTED application so the researcher can review before signing."""
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")

    researcher = _get_researcher(db, current_user)
    app = db.query(Application).filter(
        Application.application_id == uuid_to_bin(application_id)
    ).first()
    if not app or app.researcher_id != researcher.researcher_id:
        raise HTTPException(404, "Application not found")
    if app.status != ApplicationStatus.ACCEPTED:
        raise HTTPException(400, "NDA is only available for accepted applications")

    program = db.query(Program).filter(Program.program_id == app.program_id).first()
    setting = db.query(Program_Setting).filter(
        Program_Setting.program_id == program.program_id
    ).first()
    reward_config = db.query(Program_Reward_Config).filter(
        Program_Reward_Config.program_id == program.program_id
    ).first()

    return {
        "program_title": program.title,
        "program_description": program.description,
        "policy": {
            "disclosure_policy": setting.disclosure_policy if setting else None,
            "testing_limitations": setting.testing_limitation if setting else None,
            "allow_public_disclosure": setting.allow_public_disclosure if setting else False,
        },
        "bounty_structure": _bounty_summary(reward_config),
        "nda_text": _generate_nda_text(program.title),
    }


# ---------------------------------------------------------------------------
# GET /org/applications — all applications across every org program
# ---------------------------------------------------------------------------

@router.get("/org/applications")
def list_all_org_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all applications across every program owned by the current org user."""
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access denied")

    # Collect all program IDs owned by this user's orgs
    memberships = db.query(Organization_Member).filter(
        Organization_Member.user_id == current_user.user_id,
        Organization_Member.is_active == True,
    ).all()
    org_ids = [m.organization_id for m in memberships]
    if not org_ids:
        return []

    programs = db.query(Program).filter(Program.organization_id.in_(org_ids)).all()
    program_map = {p.program_id: p for p in programs}
    program_ids = list(program_map.keys())
    if not program_ids:
        return []

    apps = db.query(Application).filter(Application.program_id.in_(program_ids)).all()
    result = []
    for a in apps:
        program = program_map.get(a.program_id)
        invoice = None
        researcher = db.query(ResearcherModel).filter(
            ResearcherModel.researcher_id == a.researcher_id
        ).first()
        pr = db.query(Program_Researcher).filter(
            Program_Researcher.program_id == a.program_id,
            Program_Researcher.researcher_id == a.researcher_id,
        ).first()
        identity_revealed = pr.identity_revealed if pr else False
        researcher_user = None
        if identity_revealed and researcher:
            researcher_user = db.query(User).filter(
                User.user_id == researcher.user_id
            ).first()

        # Resolve displayed status (merge PENDING_ESCROW from pr if applicable)
        displayed_status = a.status
        if pr and a.status == ApplicationStatus.ACCEPTED and pr.nda_status == NDAStatus.SIGNED:
            displayed_status = pr.status

        if program and displayed_status == ProgramResearcherStatus.PENDING_ESCROW:
            invoice = db.query(Invoice).filter(
                Invoice.organization_id == program.organization_id,
                Invoice.program_id == a.program_id,
                Invoice.researcher_id == a.researcher_id,
                Invoice.report_id == None,
                Invoice.status == InvoiceStatus.DRAFT,
            ).order_by(Invoice.issued_at.desc()).first()

        result.append({
            "application_id": bin_to_uuid(a.application_id),
            "program_id": bin_to_uuid(a.program_id),
            "invoice_id": bin_to_uuid(invoice.invoice_id) if invoice else None,
            "program_title": program.title if program else None,
            "status": displayed_status,
            "created_at": a.created_at,
            "cover_letter": a.cover_letter,
            "identity_revealed": identity_revealed,
            "researcher": {
                "hacker_alias": _hacker_alias(a.researcher_id),
                "reputation_score": researcher.reputation_score if researcher else 0,
                "bugs_found": _bugs_found_count(db, a.researcher_id),
                "cvss_accuracy_pct": _accepted_reports_pct(db, a.researcher_id),
                "real_name": researcher_user.full_name if researcher_user else None,
                "real_email": researcher_user.email if researcher_user else None,
                "profile_pic_url": researcher.profile_pic_url if identity_revealed else None,
            } if researcher else None,
        })
    return result


# ---------------------------------------------------------------------------
# GET /researcher/applications — researcher's own application list
# ---------------------------------------------------------------------------

@router.get("/researcher/applications")
def my_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")
    researcher = _get_researcher(db, current_user)
    apps = db.query(Application).filter(
        Application.researcher_id == researcher.researcher_id
    ).all()
    result = []
    for a in apps:
        program = db.query(Program).filter(Program.program_id == a.program_id).first()
        pr = db.query(Program_Researcher).filter(
            Program_Researcher.program_id == a.program_id,
            Program_Researcher.researcher_id == researcher.researcher_id,
        ).first()
        
        org_name = None
        if program:
            org = db.query(Organization).filter(Organization.organization_id == program.organization_id).first()
            if org:
                org_name = org.name

        # Merge application status and program_researcher status for the frontend
        rendered_status = a.status
        if pr and a.status == ApplicationStatus.ACCEPTED and pr.nda_status == NDAStatus.SIGNED:
            rendered_status = pr.status
            
        result.append({
            "application_id": bin_to_uuid(a.application_id),
            "program_id": bin_to_uuid(a.program_id),
            "program_title": program.title if program else None,
            "organization_name": org_name,
            "vpn_mode": program.vpn_mode.value if program and program.vpn_mode else "NONE",
            "end_date": program.end_date.isoformat() if program and program.end_date else None,
            "status": rendered_status,
            "missing_step": None if not (missing := researcher_missing_readiness_step(db, current_user, researcher)) else {
                "code": missing.code,
                "userMessage": missing.user_message,
            },
            "cover_letter": a.cover_letter,
            "created_at": a.created_at,
            "reviewed_at": a.reviewed_at,
            "nda_status": pr.nda_status if pr else None,
        })
    return result


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _get_org_owner_user(db: Session, program: Program) -> Optional[User]:
    """Return a User record for an owner/active member of the org that owns this program."""
    member = db.query(Organization_Member).filter(
        Organization_Member.organization_id == program.organization_id,
        Organization_Member.is_owner == True,
        Organization_Member.is_active == True,
    ).first()
    if not member:
        member = db.query(Organization_Member).filter(
            Organization_Member.organization_id == program.organization_id,
            Organization_Member.is_active == True,
        ).first()
    if not member:
        return None
    return db.query(User).filter(User.user_id == member.user_id).first()


def _create_down_payment_invoice(db: Session, program: Program, researcher_id: Optional[str] = None) -> Invoice:
    """Auto-generate a DRAFT down-payment invoice (no report yet — pre-engagement retainer)."""
    reward_config = db.query(Program_Reward_Config).filter(
        Program_Reward_Config.program_id == program.program_id
    ).first()

    down_amount = 0.0

    if reward_config:
        midpoints = {}
        if reward_config.low_bounty_max and reward_config.low_bounty_max > 0:
            midpoints["low"] = (float(reward_config.low_bounty_min) + float(reward_config.low_bounty_max)) / 2
        if reward_config.medium_bounty_max and reward_config.medium_bounty_max > 0:
            midpoints["medium"] = (float(reward_config.medium_bounty_min) + float(reward_config.medium_bounty_max)) / 2
        if reward_config.high_bounty_max and reward_config.high_bounty_max > 0:
            midpoints["high"] = (float(reward_config.high_bounty_min) + float(reward_config.high_bounty_max)) / 2
        if reward_config.critical_bounty_max and reward_config.critical_bounty_max > 0:
            midpoints["critical"] = (float(reward_config.critical_bounty_min) + float(reward_config.critical_bounty_max)) / 2

        critical_midpoint = midpoints.get("critical", 0.0)
        
        # Cascading Bottom Selection
        if "low" in midpoints:
            bottom_midpoint = midpoints["low"]
        elif "medium" in midpoints:
            bottom_midpoint = midpoints["medium"]
        elif "high" in midpoints:
            bottom_midpoint = midpoints["high"]
        else:
            bottom_midpoint = critical_midpoint
            
        down_amount = (critical_midpoint + bottom_midpoint) / 2
    else:
        down_amount = 10000.0  # EGP fallback

    down_amount = round(down_amount, 2)

    return Invoice(
        invoice_id=generate_uuid_bin(),
        organization_id=program.organization_id,
        program_id=program.program_id,
        researcher_id=researcher_id,
        report_id=None,  # Pre-engagement
        total_bug_count=0,
        accepted_bug_count=0,
        total_bounty_amount=down_amount,
        researcher_bounty_amount=down_amount, # No platform fees
        currency=DEFAULT_CURRENCY_CODE,
        status=InvoiceStatus.DRAFT,
        issued_at=datetime.now(timezone.utc),
    )

def _mock_billing_email(email: str, program_title: str, amount: float):
    print(f"EMAIL SENT TO {email}: Escrow Funding Required for '{program_title}' - Amount: {format_money(amount)}. Please proceed to InitialPayment.jsx to secure funds.")



def _generate_nda_text(program_title: str) -> str:
    return (
        f"NON-DISCLOSURE AGREEMENT\n\n"
        f"This Non-Disclosure Agreement ('Agreement') is entered into between the Organization "
        f"('Disclosing Party') and the Researcher ('Receiving Party') for participation in the "
        f"security program titled: '{program_title}'.\n\n"
        f"1. CONFIDENTIALITY: The Researcher agrees to keep all information about the program, "
        f"its systems, vulnerabilities discovered, and the identity of the organization strictly "
        f"confidential during and after the engagement.\n\n"
        f"2. SCOPE OF WORK: The Researcher agrees to test only the assets explicitly listed "
        f"within the program scope and to immediately cease testing if requested.\n\n"
        f"3. RESPONSIBLE DISCLOSURE: All discovered vulnerabilities must be reported exclusively "
        f"through the Cypher platform. Public disclosure is prohibited without written consent.\n\n"
        f"4. NO MALICIOUS USE: The Researcher agrees not to exploit vulnerabilities beyond "
        f"proof-of-concept demonstration or to use discovered information for personal gain.\n\n"
        f"5. DURATION: This agreement remains in effect for 2 years following the end of "
        f"the engagement.\n\n"
        f"6. EGP SETTLEMENT: All platform rewards, fees, escrow holds, invoices, "
        f"withdrawals, and related transactions for this engagement are legally "
        f"denominated and settled exclusively in Egyptian Pounds (EGP).\n\n"
        f"By signing, the Researcher acknowledges they have read, understood, and agree "
        f"to be bound by all terms of this Agreement."
    )


def _notify_selection(email: str, program_title: str):
    from app.tasks.email_tasks import send_selection_notification
    send_selection_notification.delay(researcher_email=email, program_title=program_title)


def _notify_org_researcher_declined(org_email: str, program_title: str):
    from app.tasks.email_tasks import send_researcher_declined_notification
    send_researcher_declined_notification.delay(org_email=org_email, program_title=program_title)


def _notify_org_identity_revealed(
    org_email: str, program_title: str, researcher_name: str, researcher_email: str
):
    from app.tasks.email_tasks import send_identity_reveal_notification
    send_identity_reveal_notification.delay(
        org_email=org_email,
        program_title=program_title,
        researcher_name=researcher_name,
        researcher_email=researcher_email,
    )


def _notify_nda_signed(org_email: str, program_title: str, hacker_alias: str):
    try:
        from app.services.email_service import send_email
        send_email(
            to=org_email,
            subject=f"NDA Signed: {program_title}",
            body=(
                f"A researcher ({hacker_alias}) has signed the NDA for your program '{program_title}'.\n\n"
                f"Their identity will be revealed, and engagement will begin, once you have "
                f"successfully funded the initial escrow pool.\n\n"
                f"Please visit your dashboard to complete the payment."
            )
        )
    except Exception:
        pass
