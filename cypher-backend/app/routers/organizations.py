import secrets
import string
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel, EmailStr

from app.database import get_db
from app.dependencies import get_current_user, require_role
from app.config import settings
from app.models.user import User, UserType
from app.models.org import Organization, Organization_Member, Org_Invitation, InvitationStatus, OrgVerifiedStatus, OrganizationDocument
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.constants.currency import DEFAULT_CURRENCY_CODE, DEFAULT_CURRENCY_NAME, DEFAULT_CURRENCY_SYMBOL

router = APIRouter(prefix="/organizations", tags=["Organizations"])


# ── Schemas ────────────────────────────────────────────────────────────────────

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


class OrgOnboardingRequest(BaseModel):
    # Company identity
    logo_url: Optional[str] = None
    website: Optional[str] = None
    industry: Optional[str] = None
    description: Optional[str] = None
    country: Optional[str] = None
    # Legal & KYC
    legal_company_name: Optional[str] = None
    registration_number: Optional[str] = None
    registered_address: Optional[str] = None
    legal_representative_name: Optional[str] = None
    # Financial
    billing_contact_email: Optional[str] = None
    tax_id: Optional[str] = None


class InviteByEmailRequest(BaseModel):
    recipient_email: EmailStr
    role: str = "MEMBER"


class GenerateHexCodeRequest(BaseModel):
    role: str = "MEMBER"


class JoinOrgRequest(BaseModel):
    invitation_code: str


class AdminVerifyRequest(BaseModel):
    approved: bool
    feedback: Optional[str] = None


# ── Helpers ────────────────────────────────────────────────────────────────────

def _is_org_member(db: Session, org_id: bytes, user_id: bytes) -> Organization_Member | None:
    return db.query(Organization_Member).filter(
        Organization_Member.organization_id == org_id,
        Organization_Member.user_id == user_id,
        Organization_Member.is_active == True,
    ).first()


def _is_org_owner(db: Session, org_id: bytes, user_id: bytes) -> bool:
    m = _is_org_member(db, org_id, user_id)
    return m is not None and m.is_owner


def _get_member_org(db: Session, user_id: bytes) -> Organization_Member | None:
    return db.query(Organization_Member).filter(
        Organization_Member.user_id == user_id,
        Organization_Member.is_active == True,
    ).first()


def _generate_hex_code(length: int = 10) -> str:
    chars = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(chars) for _ in range(length))


def _serialize_org(org: Organization) -> dict:
    return {
        "organization_id": bin_to_uuid(org.organization_id),
        "name": org.name,
        "legal_company_name": org.legal_company_name,
        "description": org.description,
        "website": org.website,
        "industry": org.industry,
        "country": org.country,
        "logo_url": org.logo_url,
        "billing_contact_email": org.billing_contact_email,
        "tax_id": org.tax_id,
        "registration_number": org.registration_number,
        "registered_address": org.registered_address,
        "legal_representative_name": org.legal_representative_name,
        "reputation_score": str(org.reputation_score),
        "verified_status": org.verified_status,
        "onboarding_completed": org.onboarding_completed,
        "created_at": org.created_at,
    }


# ── Org CRUD ───────────────────────────────────────────────────────────────────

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
        onboarding_completed=False,
        verified_status=OrgVerifiedStatus.PENDING,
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

    # Create org wallet in the platform settlement currency.
    currency = db.query(Currency).filter(Currency.currency_code == DEFAULT_CURRENCY_CODE).first()
    if not currency:
        currency = Currency(
            currency_code=DEFAULT_CURRENCY_CODE,
            name=DEFAULT_CURRENCY_NAME,
            symbol=DEFAULT_CURRENCY_SYMBOL,
        )
        db.add(currency)
        db.flush()

    wallet = Wallet(
        wallet_id=generate_uuid_bin(),
        organization_id=org.organization_id,
        current_balance=0.00,
        currency_code=DEFAULT_CURRENCY_CODE,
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


@router.get("/my")
def get_my_organization(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get the organization the current user belongs to."""
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only ORG_MEMBER users have an organization")

    membership = _get_member_org(db, current_user.user_id)
    if not membership:
        raise HTTPException(404, "No organization membership found")

    org = db.query(Organization).filter(
        Organization.organization_id == membership.organization_id,
        Organization.deleted_at == None,
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")

    return {
        **_serialize_org(org),
        "is_owner": membership.is_owner,
    }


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


@router.get("/{org_id}/dashboard-stats")
def get_org_dashboard_stats(
    org_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return aggregated dashboard stats for a specific organization. Org member or admin only."""
    from app.models.program import Program, ProgramStatus
    from app.models.application import Program_Researcher, ProgramResearcherStatus
    from app.models.report import Vulnerability_Report, ReportStatus
    from app.models.finance import Invoice, InvoiceStatus
    from sqlalchemy import func

    org_id_bin = uuid_to_bin(org_id)
    org = db.query(Organization).filter(
        Organization.organization_id == org_id_bin,
        Organization.deleted_at == None,
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")

    # Check access: must be an active member of this org OR be an admin
    is_member = _is_org_member(db, org_id_bin, current_user.user_id)
    if not is_member and current_user.user_type != UserType.ADMIN:
        raise HTTPException(403, "You are not a member of this organization")

    programs = db.query(Program).filter(Program.organization_id == org_id_bin).all()
    program_ids = [p.program_id for p in programs]
    program_count = len(program_ids)

    active_program_count = sum(
        1 for p in programs if p.status == ProgramStatus.PUBLISHED
    )

    if not program_ids:
        return {
            "program_count": program_count,
            "active_program_count": active_program_count,
            "total_researchers": 0,
            "open_reports": 0,
            "resolved_reports": 0,
            "total_bounties_paid": 0.0,
            "avg_resolution_days": None,
        }

    # Unique researchers across all programs
    total_researchers = (
        db.query(Program_Researcher.researcher_id)
        .filter(
            Program_Researcher.program_id.in_(program_ids),
            Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
        )
        .distinct()
        .count()
    )

    open_reports = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.program_id.in_(program_ids),
        Vulnerability_Report.status.in_([
            ReportStatus.SUBMITTED, ReportStatus.IN_REVIEW, ReportStatus.NEEDS_INFO,
        ]),
    ).count()

    resolved_reports = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.program_id.in_(program_ids),
        Vulnerability_Report.status == ReportStatus.RESOLVED,
    ).count()

    total_bounties_paid = db.query(func.sum(Invoice.total_bounty_amount)).filter(
        Invoice.program_id.in_(program_ids),
        Invoice.status == InvoiceStatus.PAID,
    ).scalar() or 0

    # Average resolution days: (resolved_at or updated_at) - submitted_at for RESOLVED reports
    resolved_rows = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.program_id.in_(program_ids),
        Vulnerability_Report.status == ReportStatus.RESOLVED,
        Vulnerability_Report.submitted_at != None,
    ).all()

    avg_resolution_days = None
    if resolved_rows:
        total_seconds = 0.0
        count = 0
        for r in resolved_rows:
            end_time = r.updated_at or r.submitted_at
            if r.submitted_at and end_time:
                diff = (end_time - r.submitted_at).total_seconds()
                if diff >= 0:
                    total_seconds += diff
                    count += 1
        if count > 0:
            avg_resolution_days = round(total_seconds / count / 86400, 2)

    return {
        "program_count": program_count,
        "active_program_count": active_program_count,
        "total_researchers": total_researchers,
        "open_reports": open_reports,
        "resolved_reports": resolved_reports,
        "total_bounties_paid": float(total_bounties_paid),
        "avg_resolution_days": avg_resolution_days,
    }


@router.get("/{org_id}")
def get_organization(org_id: str, db: Session = Depends(get_db)):
    org = db.query(Organization).filter(
        Organization.organization_id == uuid_to_bin(org_id),
        Organization.deleted_at == None,
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")
    return _serialize_org(org)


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


# ── Onboarding Wizard ──────────────────────────────────────────────────────────

@router.patch("/{org_id}/onboarding")
def complete_org_onboarding(
    org_id: str,
    body: OrgOnboardingRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Complete the organization profile onboarding wizard."""
    org = db.query(Organization).filter(
        Organization.organization_id == uuid_to_bin(org_id),
        Organization.deleted_at == None,
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")
    if not _is_org_owner(db, org.organization_id, current_user.user_id):
        raise HTTPException(403, "Only the organization owner can complete onboarding")

    # Update all provided fields
    if body.logo_url is not None: org.logo_url = body.logo_url
    if body.website is not None: org.website = body.website
    if body.industry is not None: org.industry = body.industry
    if body.description is not None: org.description = body.description
    if body.country is not None: org.country = body.country
    if body.legal_company_name is not None: org.legal_company_name = body.legal_company_name
    if body.registration_number is not None: org.registration_number = body.registration_number
    if body.registered_address is not None: org.registered_address = body.registered_address
    if body.legal_representative_name is not None: org.legal_representative_name = body.legal_representative_name
    if body.billing_contact_email is not None: org.billing_contact_email = body.billing_contact_email
    if body.tax_id is not None: org.tax_id = body.tax_id

    org.onboarding_completed = True
    org.updated_at = datetime.now(timezone.utc)
    db.commit()

    write_audit(db, action="ORG_ONBOARDING_COMPLETED",
                user_id=bin_to_uuid(current_user.user_id),
                target_entity="organization", target_entity_id=org_id)
    db.commit()
    return {"message": "Organization profile completed", "org": _serialize_org(org)}


@router.post("/{org_id}/verify-documents", status_code=201)
def submit_verification_documents(
    org_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    file: UploadFile = File(...),
):
    """Upload corporate verification documents (Certificate of Incorporation, Business License, etc.)."""
    import os, uuid, shutil
    from app.config import settings

    org = db.query(Organization).filter(
        Organization.organization_id == uuid_to_bin(org_id),
        Organization.deleted_at == None,
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")
    if not _is_org_owner(db, org.organization_id, current_user.user_id):
        raise HTTPException(403, "Only the organization owner can submit documents")

    # Basic file validation
    allowed_types = {"application/pdf", "image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed_types:
        raise HTTPException(400, "Only PDF and image files are accepted")

    max_size_bytes = 10 * 1024 * 1024  # 10 MB
    contents = file.file.read()
    if len(contents) > max_size_bytes:
        raise HTTPException(400, "File size must not exceed 10 MB")

    # Save file to uploads dir
    upload_dir = getattr(settings, "ORG_DOCS_PATH", "uploads/org_docs")
    os.makedirs(upload_dir, exist_ok=True)
    ext = os.path.splitext(file.filename or "doc")[1] or ".pdf"
    filename = f"{org_id}_{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(upload_dir, filename)
    with open(file_path, "wb") as f:
        f.write(contents)

    file_url = f"/uploads/org_docs/{filename}"

    # Update org status to SUBMITTED
    org.verified_status = OrgVerifiedStatus.SUBMITTED
    org.updated_at = datetime.now(timezone.utc)
    db.commit()

    write_audit(db, action="ORG_DOC_SUBMITTED",
                user_id=bin_to_uuid(current_user.user_id),
                target_entity="organization", target_entity_id=org_id,
                new_payload={"file_url": file_url})
    db.commit()
    return {"message": "Documents submitted for review", "file_url": file_url, "verified_status": OrgVerifiedStatus.SUBMITTED}


# ── Organization Documents (Multi-Upload) ─────────────────────────────────────

@router.post("/{org_id}/documents", status_code=201)
def upload_org_documents(
    org_id: str,
    document_types: List[str] = Form(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    files: List[UploadFile] = File(...),
):
    """Upload multiple corporate verification documents."""
    import os, uuid

    org = db.query(Organization).filter(
        Organization.organization_id == uuid_to_bin(org_id),
        Organization.deleted_at == None,
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")
    if not _is_org_owner(db, org.organization_id, current_user.user_id):
        raise HTTPException(403, "Only the organization owner can submit documents")

    if len(files) != len(document_types):
        raise HTTPException(400, "Number of files and document types must match")

    allowed_types = {"application/pdf", "image/jpeg", "image/png", "image/webp"}
    max_size_bytes = 10 * 1024 * 1024  # 10 MB
    upload_dir = getattr(settings, "ORG_DOCS_PATH", "uploads/org_docs")
    os.makedirs(upload_dir, exist_ok=True)

    uploaded_docs = []

    for file, doc_type in zip(files, document_types):
        if file.content_type not in allowed_types:
            raise HTTPException(400, f"Only PDF and image files are accepted: {file.filename}")

        contents = file.file.read()
        if len(contents) > max_size_bytes:
            raise HTTPException(400, f"File size must not exceed 10 MB: {file.filename}")

        ext = os.path.splitext(file.filename or "doc")[1] or ".pdf"
        filename = f"{org_id}_{uuid.uuid4().hex}{ext}"
        file_path = os.path.join(upload_dir, filename)
        with open(file_path, "wb") as f:
            f.write(contents)

        file_url = f"/uploads/org_docs/{filename}"

        doc = OrganizationDocument(
            document_id=generate_uuid_bin(),
            organization_id=org.organization_id,
            file_path=file_url,
            document_type=doc_type,
            verified_status=OrgVerifiedStatus.PENDING,
        )
        db.add(doc)
        uploaded_docs.append({"document_id": bin_to_uuid(doc.document_id), "file_url": file_url, "type": doc_type})

    org.verified_status = OrgVerifiedStatus.SUBMITTED
    org.updated_at = datetime.now(timezone.utc)
    db.commit()

    write_audit(db, action="ORG_DOCS_SUBMITTED",
                user_id=bin_to_uuid(current_user.user_id),
                target_entity="organization", target_entity_id=org_id,
                new_payload={"count": len(uploaded_docs), "documents": uploaded_docs})
    db.commit()

    return {"message": "Documents submitted for review", "documents": uploaded_docs, "verified_status": OrgVerifiedStatus.SUBMITTED}


@router.get("/{org_id}/documents")
def list_org_documents(
    org_id: str,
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
        raise HTTPException(403, "Only the organization owner or an admin can view documents")

    docs = db.query(OrganizationDocument).filter(
        OrganizationDocument.organization_id == uuid_to_bin(org_id),
    ).order_by(OrganizationDocument.uploaded_at.desc()).all()

    return {
        "documents": [
            {
                "document_id": bin_to_uuid(d.document_id),
                "file_path": d.file_path,
                "document_type": d.document_type,
                "uploaded_at": d.uploaded_at.isoformat() if d.uploaded_at else None,
                "verified_status": d.verified_status.value,
                "admin_feedback": d.admin_feedback,
            }
            for d in docs
        ]
    }


@router.delete("/{org_id}/documents/{doc_id}", status_code=200)
def delete_org_document(
    org_id: str,
    doc_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    org = db.query(Organization).filter(
        Organization.organization_id == uuid_to_bin(org_id),
        Organization.deleted_at == None,
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")
    if not _is_org_owner(db, org.organization_id, current_user.user_id):
        raise HTTPException(403, "Only the organization owner can delete documents")

    doc = db.query(OrganizationDocument).filter(
        OrganizationDocument.document_id == uuid_to_bin(doc_id),
        OrganizationDocument.organization_id == uuid_to_bin(org_id),
    ).first()
    if not doc:
        raise HTTPException(404, "Document not found")

    db.delete(doc)
    db.commit()

    return {"message": "Document deleted"}


# ── Invitation Engine ──────────────────────────────────────────────────────────

@router.post("/{org_id}/invite/email", status_code=201)
def invite_by_email(
    org_id: str,
    body: InviteByEmailRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Invite a user by email with a magic link."""
    if not _is_org_owner(db, uuid_to_bin(org_id), current_user.user_id):
        raise HTTPException(403, "Only the org owner can send invitations")

    # Block inviting emails that are already registered on the platform
    existing_user = db.query(User).filter(User.email == body.recipient_email).first()
    if existing_user:
        raise HTTPException(
            400,
            "This email address already has a Cypher account. "
            "Share an invite code instead so they can join your organization directly."
        )

    # Block duplicate pending invitations to the same email
    existing_invite = db.query(Org_Invitation).filter(
        Org_Invitation.organization_id == uuid_to_bin(org_id),
        Org_Invitation.recipient_email == body.recipient_email,
        Org_Invitation.status == InvitationStatus.PENDING,
    ).first()
    if existing_invite:
        raise HTTPException(400, "A pending invitation already exists for this email address.")

    org = db.query(Organization).filter(
        Organization.organization_id == uuid_to_bin(org_id),
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")

    token = secrets.token_hex(32)
    inv = Org_Invitation(
        invitation_id=generate_uuid_bin(),
        organization_id=uuid_to_bin(org_id),
        recipient_email=body.recipient_email,
        token=token,
        role_assigned=body.role,
        status=InvitationStatus.PENDING,
        expires_at=datetime.now(timezone.utc) + timedelta(days=7),
        created_by=current_user.user_id,
    )
    db.add(inv)
    db.commit()

    magic_link = f"{settings.FRONTEND_URL}/register?token={token}&email={body.recipient_email}"

    # Fire invitation email via Celery (non-blocking)
    try:
        from app.tasks.email_tasks import send_org_invitation_email
        send_org_invitation_email.delay(
            recipient_email=body.recipient_email,
            org_name=org.name,
            inviter_name=current_user.full_name or current_user.username,
            role=body.role,
            magic_link=magic_link,
        )
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f"Could not queue invitation email: {e}")

    return {
        "message": "Invitation sent",
        "magic_link": magic_link,
        "expires_in_days": 7,
    }



@router.post("/{org_id}/invite/code", status_code=201)
def generate_invite_code(
    org_id: str,
    body: GenerateHexCodeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate a shareable hex invite code (no email required)."""
    if not _is_org_owner(db, uuid_to_bin(org_id), current_user.user_id):
        raise HTTPException(403, "Only the org owner can generate invite codes")

    # generate unique hex code
    for _ in range(10):
        code = _generate_hex_code()
        if not db.query(Org_Invitation).filter(Org_Invitation.hex_code == code).first():
            break
    else:
        raise HTTPException(500, "Could not generate a unique code, try again")

    inv = Org_Invitation(
        invitation_id=generate_uuid_bin(),
        organization_id=uuid_to_bin(org_id),
        recipient_email=None,
        hex_code=code,
        role_assigned=body.role,
        status=InvitationStatus.PENDING,
        expires_at=datetime.now(timezone.utc) + timedelta(days=30),
        created_by=current_user.user_id,
    )
    db.add(inv)
    db.commit()
    return {"message": "Invite code generated", "hex_code": code, "expires_in_days": 30}


@router.get("/{org_id}/invitations")
def list_invitations(
    org_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all active invitations for the org."""
    if not _is_org_owner(db, uuid_to_bin(org_id), current_user.user_id):
        raise HTTPException(403, "Only the org owner can view invitations")

    invitations = db.query(Org_Invitation).filter(
        Org_Invitation.organization_id == uuid_to_bin(org_id),
    ).order_by(Org_Invitation.created_at.desc()).all()

    return [
        {
            "invitation_id": bin_to_uuid(inv.invitation_id),
            "recipient_email": inv.recipient_email,
            "hex_code": inv.hex_code,
            "has_magic_link": inv.token is not None,
            "role_assigned": inv.role_assigned,
            "status": inv.status,
            "expires_at": inv.expires_at,
            "created_at": inv.created_at,
        }
        for inv in invitations
    ]


@router.delete("/{org_id}/invitations/{invitation_id}", status_code=200)
def revoke_invitation(
    org_id: str,
    invitation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Revoke an active invitation."""
    if not _is_org_owner(db, uuid_to_bin(org_id), current_user.user_id):
        raise HTTPException(403, "Only the org owner can revoke invitations")

    inv = db.query(Org_Invitation).filter(
        Org_Invitation.invitation_id == uuid_to_bin(invitation_id),
        Org_Invitation.organization_id == uuid_to_bin(org_id),
    ).first()
    if not inv:
        raise HTTPException(404, "Invitation not found")

    inv.status = InvitationStatus.REVOKED
    db.commit()
    return {"message": "Invitation revoked"}


@router.post("/join")
def join_organization(
    body: JoinOrgRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only ORG_MEMBER users can join organizations")

    code_lookup = body.invitation_code.strip().upper()
    inv = db.query(Org_Invitation).filter(
        Org_Invitation.hex_code == code_lookup,
        Org_Invitation.status == InvitationStatus.PENDING,
    ).first()
    if not inv:
        raise HTTPException(400, "Invalid or expired invitation code")
    expires_at = inv.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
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



# ── Member Management ──────────────────────────────────────────────────────────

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
    ).all()
    result = []
    for m in members:
        user = db.query(User).filter(User.user_id == m.user_id).first()
        result.append({
            "member_id": m.member_id,
            "user_id": bin_to_uuid(m.user_id),
            "full_name": user.full_name if user else None,
            "username": user.username if user else None,
            "email": user.email if user else None,
            "is_owner": m.is_owner,
            "is_active": m.is_active,
            "joined_at": m.joined_at,
            "last_login": user.last_login if user else None,
        })
    return result


@router.delete("/{org_id}/members/{member_user_id}", status_code=200)
def remove_member(
    org_id: str,
    member_user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Remove a member from the organization (Owner only)."""
    if not _is_org_owner(db, uuid_to_bin(org_id), current_user.user_id):
        raise HTTPException(403, "Only the org owner can remove members")

    target_uid = uuid_to_bin(member_user_id)
    # prevent owner from removing themselves
    if target_uid == current_user.user_id:
        raise HTTPException(400, "You cannot remove yourself as the owner")

    member = db.query(Organization_Member).filter(
        Organization_Member.organization_id == uuid_to_bin(org_id),
        Organization_Member.user_id == target_uid,
    ).first()
    if not member:
        raise HTTPException(404, "Member not found")

    member.is_active = False
    db.commit()
    return {"message": "Member removed"}


# ── Admin: Document Review ─────────────────────────────────────────────────────

@router.get("/admin/pending-verification")
def list_pending_verifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """[Admin] List organizations awaiting document verification."""
    if current_user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Admin only")

    orgs = db.query(Organization).filter(
        Organization.verified_status == OrgVerifiedStatus.SUBMITTED,
        Organization.deleted_at == None,
    ).all()

    return [_serialize_org(o) for o in orgs]


@router.post("/admin/{org_id}/verify")
def admin_verify_organization(
    org_id: str,
    body: AdminVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """[Admin] Approve or Reject an organization's verification documents."""
    if current_user.user_type != UserType.ADMIN:
        raise HTTPException(403, "Admin only")

    org = db.query(Organization).filter(
        Organization.organization_id == uuid_to_bin(org_id),
        Organization.deleted_at == None,
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")

    if body.approved:
        org.verified_status = OrgVerifiedStatus.VERIFIED
        action = "ORG_VERIFIED"
        msg = "Organization approved"
    else:
        if not body.feedback:
            raise HTTPException(400, "Rejection feedback is required")
        org.verified_status = OrgVerifiedStatus.REJECTED
        action = "ORG_REJECTED"
        msg = "Organization rejected"

    org.updated_at = datetime.now(timezone.utc)
    db.commit()

    write_audit(db, action=action,
                user_id=bin_to_uuid(current_user.user_id),
                target_entity="organization", target_entity_id=org_id,
                new_payload={"feedback": body.feedback})
    db.commit()
    return {"message": msg, "verified_status": org.verified_status}


# ── D2: Org Security Benchmark ─────────────────────────────────────────────────

@router.get("/{org_id}/benchmark")
def get_org_benchmark(
    org_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the latest benchmark score for an organization, computing on-the-fly if needed."""
    from app.models.benchmark import OrgBenchmark
    from app.models.program import Program, ProgramStatus
    from app.models.report import Vulnerability_Report, ReportStatus
    from app.models.finance import Invoice, InvoiceStatus
    from app.models.review import Review
    from sqlalchemy import func
    from datetime import date

    org_id_bin = uuid_to_bin(org_id)
    org = db.query(Organization).filter(
        Organization.organization_id == org_id_bin,
        Organization.deleted_at == None,
    ).first()
    if not org:
        raise HTTPException(404, "Organization not found")

    # Access check
    is_member = _is_org_member(db, org_id_bin, current_user.user_id)
    if not is_member and current_user.user_type not in (UserType.ADMIN, UserType.STAFF):
        raise HTTPException(403, "Access denied")

    # Try to find existing benchmark for this month
    today = date.today()
    period_start = date(today.year, today.month, 1)
    existing = db.query(OrgBenchmark).filter(
        OrgBenchmark.organization_id == org_id_bin,
        OrgBenchmark.period == period_start,
    ).first()
    if existing:
        return {
            "grade": existing.grade,
            "overall_score": existing.overall_score,
            "mttr_score": existing.mttr_score,
            "program_count_score": existing.program_count_score,
            "bounty_pool_score": existing.bounty_pool_score,
            "researcher_satisfaction_score": existing.researcher_satisfaction_score,
            "period": str(existing.period),
            "computed_at": existing.computed_at.isoformat(),
        }

    # Compute on-the-fly
    programs = db.query(Program).filter(Program.organization_id == org_id_bin).all()
    program_ids = [p.program_id for p in programs]

    # Factor 1: program count score (0-25)
    prog_count = len(program_ids)
    program_count_score = min(prog_count * 5.0, 25.0)

    # Factor 2: MTTR score (0-25) — lower MTTR = higher score
    mttr_score = 0.0
    if program_ids:
        resolved_rows = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.program_id.in_(program_ids),
            Vulnerability_Report.status == ReportStatus.RESOLVED,
            Vulnerability_Report.submitted_at != None,
        ).all()
        if resolved_rows:
            deltas = []
            for r in resolved_rows:
                end = r.updated_at or r.submitted_at
                if r.submitted_at and end:
                    diff_days = (end - r.submitted_at).total_seconds() / 86400
                    if diff_days >= 0:
                        deltas.append(diff_days)
            if deltas:
                avg_mttr = sum(deltas) / len(deltas)
                # Score: 25 for ≤3 days, 0 for ≥30 days, linear in between
                mttr_score = max(0.0, 25.0 * (1 - (avg_mttr - 3) / 27)) if avg_mttr > 3 else 25.0

    # Factor 3: bounty pool score (0-25)
    bounty_pool_score = 0.0
    if program_ids:
        total_paid = db.query(func.sum(Invoice.total_bounty_amount)).filter(
            Invoice.program_id.in_(program_ids),
            Invoice.status == InvoiceStatus.PAID,
        ).scalar() or 0
        # Score: 0 EGP = 0, 500k EGP+ = 25
        bounty_pool_score = min(float(total_paid) / 20000.0, 25.0)

    # Factor 4: researcher satisfaction (0-25) from reviews
    satisfaction_score = 0.0
    try:
        if program_ids:
            avg_rating = db.query(func.avg(Review.rating)).filter(
                Review.target_id.in_(program_ids),
            ).scalar()
            if avg_rating:
                # Scale 1-5 to 0-25
                satisfaction_score = (float(avg_rating) - 1) / 4 * 25.0
    except Exception:
        pass

    overall = program_count_score + mttr_score + bounty_pool_score + satisfaction_score

    if overall >= 80:
        grade = "A"
    elif overall >= 60:
        grade = "B"
    elif overall >= 40:
        grade = "C"
    elif overall >= 20:
        grade = "D"
    else:
        grade = "F"

    from app.utils.uuid_helpers import generate_uuid_bin
    from datetime import datetime as _dt, timezone as _tz
    benchmark = OrgBenchmark(
        id=generate_uuid_bin(),
        organization_id=org_id_bin,
        period=period_start,
        grade=grade,
        mttr_score=round(mttr_score, 2),
        program_count_score=round(program_count_score, 2),
        bounty_pool_score=round(bounty_pool_score, 2),
        researcher_satisfaction_score=round(satisfaction_score, 2),
        overall_score=round(overall, 2),
        computed_at=_dt.now(_tz.utc),
    )
    db.add(benchmark)
    try:
        db.commit()
    except Exception:
        db.rollback()

    return {
        "grade": grade,
        "overall_score": round(overall, 2),
        "mttr_score": round(mttr_score, 2),
        "program_count_score": round(program_count_score, 2),
        "bounty_pool_score": round(bounty_pool_score, 2),
        "researcher_satisfaction_score": round(satisfaction_score, 2),
        "period": str(period_start),
        "computed_at": benchmark.computed_at.isoformat(),
    }
