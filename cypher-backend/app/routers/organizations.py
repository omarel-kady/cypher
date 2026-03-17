import secrets
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel, EmailStr

from app.database import get_db
from app.dependencies import get_current_user, require_role
from app.models.user import User, UserType
from app.models.org import Organization, Organization_Member, Org_Invitation, InvitationStatus
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit

router = APIRouter(prefix="/organizations", tags=["Organizations"])


class CreateOrgRequest(BaseModel):
    name: str
    description: Optional[str] = None
    website: Optional[str] = None
    industry: Optional[str] = None
    country: Optional[str] = None


class UpdateOrgRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    website: Optional[str] = None
    industry: Optional[str] = None
    country: Optional[str] = None


class InviteRequest(BaseModel):
    recipient_email: EmailStr


class JoinOrgRequest(BaseModel):
    invitation_code: str


def _is_org_member(db: Session, org_id: bytes, user_id: bytes) -> Organization_Member | None:
    return db.query(Organization_Member).filter(
        Organization_Member.organization_id == org_id,
        Organization_Member.user_id == user_id,
        Organization_Member.is_active == True,
    ).first()


def _is_org_owner(db: Session, org_id: bytes, user_id: bytes) -> bool:
    m = _is_org_member(db, org_id, user_id)
    return m is not None and m.is_owner


@router.post("", status_code=201)
def create_organization(
    body: CreateOrgRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only ORG_MEMBER users can create organizations")

    from app.models.finance import Wallet
    from app.models.withdrawal import Currency

    org = Organization(
        organization_id=generate_uuid_bin(),
        owner_id=current_user.user_id,
        name=body.name,
        description=body.description,
        website=body.website,
        industry=body.industry,
        country=body.country,
    )
    db.add(org)
    db.flush()

    member = Organization_Member(
        organization_id=org.organization_id,
        user_id=current_user.user_id,
        is_owner=True,
        is_active=True,
    )
    db.add(member)

    # Create org wallet
    usd = db.query(Currency).filter(Currency.currency_code == "USD").first()
    if not usd:
        usd = Currency(currency_code="USD", name="US Dollar", symbol="$")
        db.add(usd)
        db.flush()

    wallet = Wallet(
        wallet_id=generate_uuid_bin(),
        organization_id=org.organization_id,
        current_balance=0.00,
        currency_code="USD",
        last_updated_at=datetime.now(timezone.utc),
        is_active=True,
    )
    db.add(wallet)
    db.commit()

    org_uuid = bin_to_uuid(org.organization_id)
    write_audit(db, action="ORG_CREATED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="organization", target_entity_id=org_uuid,
                new_payload={"name": body.name})
    db.commit()
    return {"message": "Organization created", "organization_id": org_uuid}


@router.get("/stats")
def get_org_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only organization members can access org stats")

    from app.models.program import Program, ProgramStatus
    from app.models.application import Application, ApplicationStatus, Program_Researcher, ProgramResearcherStatus
    from app.models.report import Vulnerability_Report, ReportStatus
    from app.models.finance import Invoice, InvoiceStatus

    member = db.query(Organization_Member).filter(
        Organization_Member.user_id == current_user.user_id,
        Organization_Member.is_active == True,
    ).first()
    if not member:
        raise HTTPException(404, "No active organization membership found")

    org_id = member.organization_id
    programs = db.query(Program).filter(Program.organization_id == org_id).all()
    program_ids = [p.program_id for p in programs]

    if not program_ids:
        return {
            "active_programs": 0,
            "open_reports": 0,
            "total_payouts": 0.0,
            "active_researchers": 0,
            "recent_applications": [],
            "recent_reports": [],
        }

    active_programs = db.query(Program).filter(
        Program.organization_id == org_id,
        Program.status == ProgramStatus.PUBLISHED,
    ).count()

    open_reports = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.program_id.in_(program_ids),
        Vulnerability_Report.status.in_([ReportStatus.SUBMITTED, ReportStatus.IN_REVIEW, ReportStatus.ACCEPTED]),
    ).count()

    total_payouts = db.query(func.sum(Invoice.total_bounty_amount)).filter(
        Invoice.program_id.in_(program_ids),
        Invoice.status == InvoiceStatus.PAID,
    ).scalar() or 0

    active_researchers = db.query(Program_Researcher).filter(
        Program_Researcher.program_id.in_(program_ids),
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).count()

    recent_apps_rows = db.query(Application).filter(
        Application.program_id.in_(program_ids),
    ).order_by(Application.created_at.desc()).limit(5).all()

    recent_applications = []
    for a in recent_apps_rows:
        prog = db.query(Program).filter(Program.program_id == a.program_id).first()
        recent_applications.append({
            "application_id": bin_to_uuid(a.application_id),
            "status": a.status,
            "program_title": prog.title if prog else None,
            "created_at": a.created_at,
        })

    recent_report_rows = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.program_id.in_(program_ids),
        Vulnerability_Report.status.in_([ReportStatus.ACCEPTED, ReportStatus.RESOLVED]),
    ).order_by(Vulnerability_Report.submitted_at.desc()).limit(5).all()

    recent_reports = [
        {
            "report_id": bin_to_uuid(r.report_id),
            "title": r.title,
            "status": r.status,
            "submitted_at": r.submitted_at,
        }
        for r in recent_report_rows
    ]

    return {
        "active_programs": active_programs,
        "open_reports": open_reports,
        "total_payouts": float(total_payouts),
        "active_researchers": active_researchers,
        "recent_applications": recent_applications,
        "recent_reports": recent_reports,
    }


@router.get("/{org_id}")
def get_organization(org_id: str, db: Session = Depends(get_db)):
    org = db.query(Organization).filter(
        Organization.organization_id == uuid_to_bin(org_id),
        Organization.deleted_at == None,
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")
    return {
        "organization_id": org_id,
        "name": org.name,
        "description": org.description,
        "website": org.website,
        "industry": org.industry,
        "country": org.country,
        "reputation_score": str(org.reputation_score),
        "verified_status": org.verified_status,
        "created_at": org.created_at,
    }


@router.patch("/{org_id}")
def update_organization(
    org_id: str,
    body: UpdateOrgRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    org = db.query(Organization).filter(
        Organization.organization_id == uuid_to_bin(org_id),
        Organization.deleted_at == None,
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")
    if not _is_org_owner(db, org.organization_id, current_user.user_id) and current_user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Only the organization owner or admin can edit this")

    if body.name: org.name = body.name
    if body.description is not None: org.description = body.description
    if body.website is not None: org.website = body.website
    if body.industry is not None: org.industry = body.industry
    if body.country is not None: org.country = body.country
    org.updated_at = datetime.now(timezone.utc)
    db.commit()
    return {"message": "Organization updated"}


@router.post("/{org_id}/invite", status_code=201)
def invite_member(
    org_id: str,
    body: InviteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not _is_org_owner(db, uuid_to_bin(org_id), current_user.user_id):
        raise HTTPException(403, "Only the org owner can send invitations")

    code = secrets.token_hex(16)
    inv = Org_Invitation(
        invitation_id=generate_uuid_bin(),
        organization_id=uuid_to_bin(org_id),
        recipient_email=body.recipient_email,
        invitation_code=code,
        status=InvitationStatus.PENDING,
        expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db.add(inv)
    db.commit()
    return {"message": "Invitation created", "invitation_code": code, "expires_in_days": 7}


@router.post("/join")
def join_organization(
    body: JoinOrgRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only ORG_MEMBER users can join organizations")

    inv = db.query(Org_Invitation).filter(
        Org_Invitation.invitation_code == body.invitation_code,
        Org_Invitation.status == InvitationStatus.PENDING,
    ).first()
    if not inv:
        raise HTTPException(400, "Invalid or expired invitation code")
    if inv.expires_at < datetime.now(timezone.utc):
        inv.status = InvitationStatus.EXPIRED
        db.commit()
        raise HTTPException(400, "Invitation has expired")

    existing = _is_org_member(db, inv.organization_id, current_user.user_id)
    if existing:
        raise HTTPException(400, "Already a member of this organization")

    member = Organization_Member(
        organization_id=inv.organization_id,
        user_id=current_user.user_id,
        is_owner=False,
        is_active=True,
    )
    db.add(member)
    inv.status = InvitationStatus.ACCEPTED
    db.commit()
    return {"message": "Joined organization", "organization_id": bin_to_uuid(inv.organization_id)}


@router.get("/{org_id}/members")
def list_members(
    org_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not _is_org_member(db, uuid_to_bin(org_id), current_user.user_id) and current_user.user_type != UserType.ADMIN:
        raise HTTPException(403, "You are not a member of this organization")

    members = db.query(Organization_Member).filter(
        Organization_Member.organization_id == uuid_to_bin(org_id),
        Organization_Member.is_active == True,
    ).all()
    result = []
    for m in members:
        user = db.query(User).filter(User.user_id == m.user_id).first()
        result.append({
            "member_id": m.member_id,
            "user_id": bin_to_uuid(m.user_id),
            "username": user.username if user else None,
            "is_owner": m.is_owner,
            "joined_at": m.joined_at,
        })
    return result
