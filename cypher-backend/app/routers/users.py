import os
import re
from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field, field_validator

from app.database import get_db
from app.dependencies import get_current_user, require_role
from app.models.user import User, UserType, Researcher
from app.models.verification import Verification_Document, DocumentType, VerificationStatus
from app.models.report import Vulnerability_Report
from app.models.report import Bug, BugStatus
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.phone import normalize_phone
from app.utils.search import fuzzy_filter_items
from app.utils.audit import write_audit
from app.config import settings
from app.database import get_redis_client

router = APIRouter(prefix="/users", tags=["Users"])


class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = None
    username: Optional[str] = None
    phone_number: Optional[str] = None
    bio: Optional[str] = None
    expertise_area: Optional[str] = None
    profile_pic_url: Optional[str] = None
    notification_preference: Optional[str] = None
    onboarding_completed: Optional[bool] = None

    @field_validator("full_name")
    def name_validation(cls, v):
        if v is not None:
            v = v.strip()
            if len(v) < 1:
                raise ValueError("Full identity name is required")
        return v

    @field_validator("username")
    def username_validation(cls, v):
        if v is not None:
            v = v.strip()
            if len(v) < 3:
                raise ValueError("Codename must be at least 3 characters")
        return v
    # NOTE: password changes are handled by POST /auth/change-password


HACKING_ACTIVITY_OPTIONS = {"Full-time", "Part-time", "Occasionally"}
EXPERIENCE_LEVEL_OPTIONS = {"Novice", "Starter", "Advanced", "Expert", "Legend"}
OPPORTUNITY_TYPE_OPTIONS = {
    "Capture the Flag (CTF)",
    "Vulnerability Disclosure Program (VDP)",
    "Bug Bounty Programs (BBP)",
    "Challenge",
    "Pentest",
    "Code Audit",
    "Reconnaissance",
}
GENERAL_SKILL_OPTIONS = {
    "Web Security",
    "API Security",
    "Mobile Security",
    "Network Security",
    "Cloud Security",
    "Cryptography",
    "Pentesting",
    "Reverse Engineering",
    "Reconnaissance",
    "Code Audit",
    "Smart Contracts",
    "AI Security",
}
TECHNOLOGY_SKILL_OPTIONS = {
    "HTML",
    "JavaScript",
    "React",
    "Angular",
    "Vue",
    "PHP",
    "Laravel",
    "Node.js",
    "Django",
    "ASP.NET",
    "REST API",
    "GraphQL",
    "Android",
    "iOS",
    "APK",
    "IPA",
    "C",
    "C++",
    "Assembly",
    "Reverse Engineering",
    "AWS",
    "Azure",
    "GCP",
    "Docker",
    "Kubernetes",
    "Web Security",
    "Network Security",
    "Cryptography",
    "Pentesting",
    "Smart Contracts",
    "Solidity",
    "AI Models",
    "Machine Learning",
}
PROFICIENCY_OPTIONS = {"Beginner", "Novice", "Intermediate", "Expert"}
ASSET_TYPE_OPTIONS = {
    "Web Application",
    "Mobile Application",
    "API",
    "Source Code",
    "Executable",
    "IoT Device",
    "Smart Contract",
    "AI Model",
    "AWS Account",
    "Azure Account",
    "Windows Application",
    "Linux System",
    "Wildcard",
    "Domain",
    "URL",
    "IP Address",
    "CIDR",
    "iOS: App Store",
    "iOS: Testflight",
    "iOS: .ipa",
    "Android: Play Store",
    "Android: .apk",
    "Windows: Microsoft Store",
    "Source code",
    "Hardware/IoT",
    "Smart contract",
}
VULNERABILITY_TYPE_OPTIONS = {
    "XSS",
    "SQL Injection",
    "CSRF",
    "SSRF",
    "RCE",
    "File Inclusion",
    "IDOR",
    "Privilege Escalation",
    "Broken Auth",
    "Race Condition",
    "Deserialization",
    "Buffer Overflow",
    "Misconfigured S3",
    "IAM Issues",
    "Reentrancy",
    "Integer Overflow",
}
MONTH_VALUE_PATTERN = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


def _normalize_string_list(items: list[str]) -> list[str]:
    normalized = []
    seen = set()
    for item in items:
        trimmed = item.strip()
        if trimmed and trimmed not in seen:
            normalized.append(trimmed)
            seen.add(trimmed)
    return normalized


def _validate_allowed_list(items: list[str], allowed: set[str], field_name: str) -> list[str]:
    normalized = _normalize_string_list(items)
    invalid = [item for item in normalized if item not in allowed]
    if invalid:
        raise ValueError(f"Invalid {field_name}: {', '.join(invalid)}")
    return normalized


def _validate_optional_month(value: Optional[str]) -> Optional[str]:
    if value in (None, ""):
        return ""
    if not MONTH_VALUE_PATTERN.match(value):
        raise ValueError("Month values must use YYYY-MM format")
    return value


class SkillsInterestsGeneralRequest(BaseModel):
    hackingActivityFrequency: Optional[str] = ""
    experienceLevel: Optional[str] = ""
    opportunityTypes: list[str] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    bio: Optional[str] = ""
    openToCollaboration: Optional[bool] = None

    @field_validator("hackingActivityFrequency")
    @classmethod
    def validate_hacking_activity_frequency(cls, value: Optional[str]):
        if value in (None, ""):
            return ""
        if value not in HACKING_ACTIVITY_OPTIONS:
            raise ValueError("Invalid hacking activity frequency")
        return value

    @field_validator("experienceLevel")
    @classmethod
    def validate_experience_level(cls, value: Optional[str]):
        if value in (None, ""):
            return ""
        if value not in EXPERIENCE_LEVEL_OPTIONS:
            raise ValueError("Invalid experience level")
        return value

    @field_validator("opportunityTypes")
    @classmethod
    def validate_opportunity_types(cls, value: list[str]):
        normalized = _validate_allowed_list(value, OPPORTUNITY_TYPE_OPTIONS, "opportunity type")
        if len(normalized) > 3:
            raise ValueError("You can select up to 3 opportunity types")
        return normalized

    @field_validator("skills")
    @classmethod
    def validate_general_skills(cls, value: list[str]):
        return _validate_allowed_list(value, GENERAL_SKILL_OPTIONS, "skill")


class TechnologySkillItem(BaseModel):
    name: str
    proficiency: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str):
        trimmed = value.strip()
        if trimmed not in TECHNOLOGY_SKILL_OPTIONS:
            raise ValueError("Invalid technology skill")
        return trimmed

    @field_validator("proficiency")
    @classmethod
    def validate_proficiency(cls, value: str):
        if value not in PROFICIENCY_OPTIONS:
            raise ValueError("Invalid proficiency level")
        return value


class SkillsInterestsExperienceRequest(BaseModel):
    technologySkills: list[TechnologySkillItem] = Field(default_factory=list)
    assetTypes: list[str] = Field(default_factory=list)
    vulnerabilityTypes: list[str] = Field(default_factory=list)

    @field_validator("technologySkills")
    @classmethod
    def validate_technology_skills(cls, value: list[TechnologySkillItem]):
        seen = set()
        for item in value:
            if item.name in seen:
                raise ValueError(f"Duplicate technology skill: {item.name}")
            seen.add(item.name)
        return value

    @field_validator("assetTypes")
    @classmethod
    def validate_asset_types(cls, value: list[str]):
        return _validate_allowed_list(value, ASSET_TYPE_OPTIONS, "asset type")

    @field_validator("vulnerabilityTypes")
    @classmethod
    def validate_vulnerability_types(cls, value: list[str]):
        return _validate_allowed_list(value, VULNERABILITY_TYPE_OPTIONS, "vulnerability type")


class CertificationItem(BaseModel):
    id: Optional[str] = None
    name: str
    organization: str
    issueDate: str
    expirationDate: Optional[str] = ""
    certificationId: Optional[str] = ""
    certificationUrl: Optional[str] = ""
    fileUrl: Optional[str] = ""

    @field_validator("name", "organization")
    @classmethod
    def validate_required_text(cls, value: str):
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("This field is required")
        return trimmed

    @field_validator("issueDate")
    @classmethod
    def validate_issue_month(cls, value: str):
        if not MONTH_VALUE_PATTERN.match(value):
            raise ValueError("Issue Month + Year must use YYYY-MM format")
        return value

    @field_validator("expirationDate")
    @classmethod
    def validate_expiration_month(cls, value: Optional[str]):
        return _validate_optional_month(value)


class SkillsInterestsUpdateRequest(BaseModel):
    general: SkillsInterestsGeneralRequest = Field(default_factory=SkillsInterestsGeneralRequest)
    experience: SkillsInterestsExperienceRequest = Field(default_factory=SkillsInterestsExperienceRequest)
    certifications: list[CertificationItem] = Field(default_factory=list)


def _build_profile_response(current_user: User, db: Session):
    user_uuid = bin_to_uuid(current_user.user_id)
    profile = {
        "user_id": user_uuid,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "username": current_user.username,
        "phone_number": current_user.phone_number,
        "phone_verified": current_user.phone_verified,
        "user_type": current_user.user_type,
        "mfa_enabled": current_user.mfa_enabled,
        "notification_preference": current_user.notification_preference,
        "is_active": current_user.is_active,
        "is_verified": current_user.is_verified,
        "abuse_score": current_user.abuse_score,
        "created_at": current_user.created_at,
        "last_login": current_user.last_login,
    }
    if current_user.user_type == UserType.RESEARCHER:
        researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
        if researcher:
            profile["researcher"] = {
                "researcher_id": bin_to_uuid(researcher.researcher_id),
                "bio": researcher.bio,
                "country": researcher.country,
                "profile_pic_url": researcher.profile_pic_url,
                "expertise_area": researcher.expertise_area,
                "reputation_score": researcher.reputation_score,
                "total_earnings": str(researcher.total_earnings),
                "onboarding_completed": researcher.onboarding_completed,
            }
    if current_user.user_type == UserType.ADMIN:
        from app.models.user import Admin
        admin_rec = db.query(Admin).filter(Admin.user_id == current_user.user_id).first()
        if admin_rec:
            profile["admin_level"] = admin_rec.admin_level.value
    if current_user.user_type == UserType.STAFF:
        from app.models.user import Staff
        staff_rec = db.query(Staff).filter(Staff.user_id == current_user.user_id).first()
        if staff_rec:
            profile["staff"] = {
                "staff_id": bin_to_uuid(staff_rec.staff_id),
                "staff_type": staff_rec.staff_type.value if staff_rec.staff_type else None,
                "team_id": bin_to_uuid(staff_rec.team_id) if staff_rec.team_id else None,
                "role": staff_rec.role.value if staff_rec.role else None,
                "permission_level": staff_rec.permission_level.value if staff_rec.permission_level else None,
                "is_active": staff_rec.is_active,
                "current_load": staff_rec.current_load,
                "total_reviewed": staff_rec.total_reviewed,
            }
    return profile


def _get_researcher_or_404(current_user: User, db: Session) -> Researcher:
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Skills & interests are only available for researchers")

    researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
    if not researcher:
        raise HTTPException(404, "Researcher profile not found")
    return researcher


def _build_skills_interests_response(researcher: Researcher):
    technology_skills = researcher.technology_skills or []
    certifications = []
    for cert in researcher.certifications or []:
        if not isinstance(cert, dict):
            continue
        certifications.append({
            "id": cert.get("id") or str(uuid4()),
            "name": cert.get("name", ""),
            "organization": cert.get("organization", ""),
            "issueDate": cert.get("issueDate", ""),
            "expirationDate": cert.get("expirationDate", "") or "",
            "certificationId": cert.get("certificationId", "") or "",
            "certificationUrl": cert.get("certificationUrl", "") or "",
            "fileUrl": cert.get("fileUrl", "") or "",
        })

    return {
        "general": {
            "hackingActivityFrequency": researcher.hacking_activity_frequency or "",
            "experienceLevel": researcher.experience_level or "",
            "opportunityTypes": _normalize_string_list(researcher.opportunity_types or []),
            "skills": _normalize_string_list(researcher.skills_json or []),
            "bio": researcher.skills_bio or "",
            "openToCollaboration": researcher.open_to_collaboration,
        },
        "experience": {
            "technologySkills": [
                {
                    "name": item.get("name", ""),
                    "proficiency": item.get("proficiency", "Beginner"),
                }
                for item in technology_skills
                if isinstance(item, dict) and item.get("name")
            ],
            "assetTypes": _normalize_string_list(researcher.asset_types or []),
            "vulnerabilityTypes": _normalize_string_list(researcher.vulnerability_types or []),
        },
        "certifications": certifications,
    }


@router.get("/me")
def get_my_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _build_profile_response(current_user, db)


@router.get("/online")
def get_online_users(
    db: Session = Depends(get_db),
    current_user: User = require_role(UserType.ADMIN, UserType.STAFF),
):
    try:
        redis_client = get_redis_client()
        keys = redis_client.keys("user:online:*")
        user_ids = [key.split(":")[-1] for key in keys]
        users = []
        for uid in user_ids:
            u = db.query(User).filter(User.user_id == uuid_to_bin(uid)).first()
            if u:
                users.append({
                    "user_id": uid,
                    "username": u.username,
                    "full_name": u.full_name,
                    "email": u.email,
                    "user_type": u.user_type.value if u.user_type else None,
                })
        return {"online_users": users}
    except Exception:
        return {"online_users": []}


@router.patch("/me")
def update_profile(
    body: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    old = {"full_name": current_user.full_name, "username": current_user.username}

    if body.full_name:
        current_user.full_name = body.full_name
    if body.username:
        existing = db.query(User).filter(User.username == body.username).first()
        if existing and existing.user_id != current_user.user_id:
            raise HTTPException(400, "Username already taken")
        current_user.username = body.username
    if body.phone_number is not None:
        normalized_phone = normalize_phone(body.phone_number)
        if normalized_phone != current_user.phone_number:
            if normalized_phone:
                existing = db.query(User).filter(User.phone_number == normalized_phone).first()
                if existing and existing.user_id != current_user.user_id:
                    raise HTTPException(400, "Phone number already registered")
                current_user.phone_number = normalized_phone
                current_user.phone_verified = None  # re-verify on number change
            else:
                current_user.phone_number = None
                current_user.phone_verified = None
    if body.notification_preference:
        current_user.notification_preference = body.notification_preference

    # Researcher-specific fields
    if current_user.user_type == UserType.RESEARCHER:
        researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
        if researcher:
            if body.bio is not None:
                researcher.bio = body.bio
            if body.expertise_area is not None:
                researcher.expertise_area = body.expertise_area
            if body.profile_pic_url is not None:
                researcher.profile_pic_url = body.profile_pic_url
            if body.onboarding_completed is not None:
                researcher.onboarding_completed = body.onboarding_completed

    current_user.updated_at = datetime.now(timezone.utc)
    db.commit()

    user_uuid = bin_to_uuid(current_user.user_id)
    write_audit(db, action="PROFILE_UPDATED", user_id=user_uuid,
                target_entity="user", target_entity_id=user_uuid,
                old_payload=old, new_payload={"full_name": current_user.full_name})
    db.commit()
    return {
        "message": "Settings updated successfully",
        "user": _build_profile_response(current_user, db),
    }


class UpdateSettingsRequest(BaseModel):
    profile_is_public: Optional[bool] = None
    hall_of_fame_opt_in: Optional[bool] = None


@router.patch("/me/settings")
def update_researcher_settings(
    body: UpdateSettingsRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update researcher privacy/visibility settings."""
    researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
    if not researcher:
        raise HTTPException(403, "Only researchers can update these settings")
    if body.profile_is_public is not None:
        researcher.profile_is_public = body.profile_is_public
    if body.hall_of_fame_opt_in is not None:
        researcher.hall_of_fame_opt_in = body.hall_of_fame_opt_in
    db.commit()
    return {"message": "Settings updated", "profile_is_public": researcher.profile_is_public,
            "hall_of_fame_opt_in": researcher.hall_of_fame_opt_in}


@router.get("/me/skills-interests")
def get_my_skills_interests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    researcher = _get_researcher_or_404(current_user, db)
    return _build_skills_interests_response(researcher)


@router.patch("/me/skills-interests")
def update_my_skills_interests(
    body: SkillsInterestsUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    researcher = _get_researcher_or_404(current_user, db)
    old_payload = _build_skills_interests_response(researcher)

    researcher.hacking_activity_frequency = body.general.hackingActivityFrequency or None
    researcher.experience_level = body.general.experienceLevel or None
    researcher.opportunity_types = body.general.opportunityTypes
    researcher.skills_json = body.general.skills
    researcher.skills_bio = body.general.bio or None
    if body.general.openToCollaboration is not None:
        researcher.open_to_collaboration = body.general.openToCollaboration
    researcher.technology_skills = [item.model_dump() for item in body.experience.technologySkills]
    researcher.asset_types = body.experience.assetTypes
    researcher.vulnerability_types = body.experience.vulnerabilityTypes
    researcher.certifications = [
        {
            **item.model_dump(),
            "id": item.id or str(uuid4()),
        }
        for item in body.certifications
    ]

    current_user.updated_at = datetime.now(timezone.utc)
    db.commit()

    new_payload = _build_skills_interests_response(researcher)
    user_uuid = bin_to_uuid(current_user.user_id)
    write_audit(
        db,
        action="RESEARCHER_SKILLS_INTERESTS_UPDATED",
        user_id=user_uuid,
        target_entity="researcher",
        target_entity_id=bin_to_uuid(researcher.researcher_id),
        old_payload=old_payload,
        new_payload=new_payload,
    )
    db.commit()

    return {
        "message": "Skills & interests updated successfully",
        "data": new_payload,
    }


@router.post("/me/documents", status_code=201)
async def upload_document(
    document_type: DocumentType,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    description: Optional[str] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from app.models.org import Organization_Member
    org_member = db.query(Organization_Member).filter(
        Organization_Member.user_id == current_user.user_id,
        Organization_Member.is_active == True
    ).first()
    if org_member and not org_member.is_owner:
        raise HTTPException(403, "Only the organization owner is allowed to upload verification documents")

    allowed_types = ["image/jpeg", "image/png", "application/pdf"]
    if file.content_type not in allowed_types:
        raise HTTPException(400, f"Unsupported file type: {file.content_type}. Allowed: jpeg, png, pdf")

    max_size = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    contents = await file.read()
    if len(contents) > max_size:
        raise HTTPException(400, f"File too large. Maximum size is {settings.MAX_UPLOAD_SIZE_MB} MB")

    upload_dir = os.path.join(settings.UPLOAD_DIR, "documents")
    os.makedirs(upload_dir, exist_ok=True)
    file_id = bin_to_uuid(generate_uuid_bin())
    ext = file.filename.rsplit(".", 1)[-1] if "." in file.filename else "bin"
    file_path = os.path.join(upload_dir, f"{file_id}.{ext}")

    with open(file_path, "wb") as f:
        f.write(contents)

    from app.models.file_storage import FileStorage
    db_file = FileStorage(
        path=f"documents/{file_id}.{ext}",
        content_type=file.content_type,
        file_data=contents
    )
    db.add(db_file)

    doc = Verification_Document(
        document_id=generate_uuid_bin(),
        user_id=current_user.user_id,
        file_path=file_path,
        document_type=document_type,
        submitted_at=datetime.now(timezone.utc),
        verification_status=VerificationStatus.PENDING,
        user_description=description,
    )
    db.add(doc)
    db.commit()

    # Automatically submit organization for verification if status is PENDING or REJECTED
    from app.models.org import Organization, Organization_Member, OrgVerifiedStatus
    org_member = db.query(Organization_Member).filter(Organization_Member.user_id == current_user.user_id).first()
    if org_member:
        org = db.query(Organization).filter(
            Organization.organization_id == org_member.organization_id,
            Organization.deleted_at == None
        ).first()
        if org and org.verified_status in (OrgVerifiedStatus.PENDING, OrgVerifiedStatus.REJECTED):
            org.verified_status = OrgVerifiedStatus.SUBMITTED
            org.updated_at = datetime.now(timezone.utc)
            db.commit()
    
    # Trigger NIM Document AI Task — pass string UUID (bytes can't be JSON-serialized by Celery)
    from app.tasks.doc_tasks import process_org_document
    from app.utils.tasks import enqueue_task_safely
    enqueue_task_safely(
        process_org_document,
        bin_to_uuid(doc.document_id),
        background_tasks=background_tasks
    )

    return {"message": "Document submitted for verification", "document_id": bin_to_uuid(doc.document_id)}



@router.post("/me/profile-picture")
async def upload_profile_picture(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    allowed_types = {"image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed_types:
        raise HTTPException(400, "Only JPEG, PNG, and WebP images are allowed")

    contents = await file.read()
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(400, "Image too large. Maximum size is 5 MB")

    upload_dir = os.path.join(settings.UPLOAD_DIR, "profile_pics")
    os.makedirs(upload_dir, exist_ok=True)
    file_id = bin_to_uuid(generate_uuid_bin())
    ext = file.filename.rsplit(".", 1)[-1] if "." in file.filename else "jpg"
    file_name = f"{file_id}.{ext}"
    file_path = os.path.join(upload_dir, file_name)

    with open(file_path, "wb") as f:
        f.write(contents)

    from app.models.file_storage import FileStorage
    db_file = FileStorage(
        path=f"profile_pics/{file_name}",
        content_type=file.content_type,
        file_data=contents
    )
    db.add(db_file)

    pic_url = f"{settings.UPLOAD_BASE_URL}/profile_pics/{file_name}"

    if current_user.user_type == UserType.RESEARCHER:
        researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
        if researcher:
            researcher.profile_pic_url = pic_url

    db.commit()

    return {"profile_pic_url": pic_url}


@router.post("/me/certifications/upload")
async def upload_certification_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can upload certificate files")

    allowed_types = {"image/jpeg", "image/png", "image/webp", "application/pdf"}
    if file.content_type not in allowed_types:
        raise HTTPException(400, "Only JPEG, PNG, WebP images and PDF files are allowed")

    contents = await file.read()
    if len(contents) > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(400, f"File too large. Maximum size is {settings.MAX_UPLOAD_SIZE_MB} MB")

    upload_dir = os.path.join(settings.UPLOAD_DIR, "certificates")
    os.makedirs(upload_dir, exist_ok=True)
    file_id = bin_to_uuid(generate_uuid_bin())
    ext = file.filename.rsplit(".", 1)[-1] if "." in file.filename else "bin"
    file_name = f"{file_id}.{ext}"
    file_path = os.path.join(upload_dir, file_name)

    with open(file_path, "wb") as f:
        f.write(contents)

    from app.models.file_storage import FileStorage
    db_file = FileStorage(
        path=f"certificates/{file_name}",
        content_type=file.content_type,
        file_data=contents
    )
    db.add(db_file)
    db.commit()

    file_url = f"{settings.UPLOAD_BASE_URL}/certificates/{file_name}"
    return {"file_url": file_url}


@router.get("/me/documents")
def get_my_documents(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from app.models.org import Organization_Member
    org_member = db.query(Organization_Member).filter(
        Organization_Member.user_id == current_user.user_id,
        Organization_Member.is_active == True
    ).first()
    
    if org_member:
        member_ids = db.query(Organization_Member.user_id).filter(
            Organization_Member.organization_id == org_member.organization_id,
            Organization_Member.is_active == True
        ).all()
        member_ids = [m[0] for m in member_ids]
        docs = db.query(Verification_Document).filter(
            Verification_Document.user_id.in_(member_ids)
        ).order_by(Verification_Document.submitted_at.desc()).all()
    else:
        docs = db.query(Verification_Document).filter(
            Verification_Document.user_id == current_user.user_id
        ).order_by(Verification_Document.submitted_at.desc()).all()

    return [
        {
            "document_id":        bin_to_uuid(d.document_id),
            "document_type":      d.document_type,
            "submitted_at":       d.submitted_at,
            "verification_status": d.verification_status,
            "admin_feedback":     d.admin_feedback,
            "user_description":   d.user_description,
            "ai_analysis_score":  d.ai_analysis_score,
            "ai_analysis_feedback": d.ai_analysis_feedback,
            "file_path":          d.file_path,
        }
        for d in docs
    ]


@router.post("/me/documents/{document_id}/retrigger")
def retrigger_document_analysis(
    document_id: str,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Re-trigger AI analysis for a specific document owned by the current user or their organization."""
    from app.models.org import Organization_Member
    org_member = db.query(Organization_Member).filter(
        Organization_Member.user_id == current_user.user_id,
        Organization_Member.is_active == True
    ).first()
    
    if org_member:
        member_ids = db.query(Organization_Member.user_id).filter(
            Organization_Member.organization_id == org_member.organization_id,
            Organization_Member.is_active == True
        ).all()
        member_ids = [m[0] for m in member_ids]
        doc = db.query(Verification_Document).filter(
            Verification_Document.document_id == uuid_to_bin(document_id),
            Verification_Document.user_id.in_(member_ids),
        ).first()
    else:
        doc = db.query(Verification_Document).filter(
            Verification_Document.document_id == uuid_to_bin(document_id),
            Verification_Document.user_id == current_user.user_id,
        ).first()

    if not doc:
        raise HTTPException(404, "Document not found")

    # Reset AI fields so the UI shows "analysing..." state
    doc.ai_analysis_score = None
    doc.ai_analysis_feedback = None
    db.commit()

    # Re-dispatch the Celery AI task
    from app.tasks.doc_tasks import process_org_document
    from app.utils.tasks import enqueue_task_safely
    enqueue_task_safely(
        process_org_document,
        bin_to_uuid(doc.document_id),
        background_tasks=background_tasks
    )

    return {"message": "AI analysis retriggered", "document_id": document_id}


@router.get("/researchers/top")
def get_top_researchers(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Anonymized leaderboard of researchers, sorted by reputation. Org/Admin only."""
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access restricted to organizations and admins")

    total = db.query(Researcher).count()
    researchers = (
        db.query(Researcher)
        .order_by(Researcher.reputation_score.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    def _hacker_alias(researcher_id) -> str:
        rid = str(researcher_id).replace("-", "")
        num = int(rid[:6], 16) % 9000 + 1000
        return f"Hacker #{num}"

    def _bugs_found(rid: str) -> int:
        reports = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.researcher_id == rid
        ).all()
        total_bugs = 0
        for r in reports:
            total_bugs += db.query(Bug).filter(
                Bug.report_id == r.report_id,
                Bug.status == BugStatus.CONFIRMED,
            ).count()
        return total_bugs

    def _accuracy_pct(rid: str) -> Optional[float]:
        count = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.researcher_id == rid
        ).count()
        if count == 0:
            return None
        accepted = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.researcher_id == rid,
            Vulnerability_Report.status.in_(["ACCEPTED", "RESOLVED"]),
        ).count()
        return round(accepted / count * 100, 1)

    items = []
    for r in researchers:
        rid = bin_to_uuid(r.researcher_id) if not isinstance(r.researcher_id, str) else r.researcher_id
        items.append({
            "researcher_id": rid,
            "hacker_alias": _hacker_alias(rid),
            "reputation_score": r.reputation_score,
            "expertise_area": r.expertise_area,
            "country": r.country,
            "bugs_found": _bugs_found(rid),
            "cvss_accuracy_pct": _accuracy_pct(rid),
        })

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.get("/{user_id}/profile")
def get_user_profile(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type not in [UserType.ORG_MEMBER, UserType.ADMIN]:
        raise HTTPException(403, "Access restricted to organizations and admins")

    target = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
    if not target:
        raise HTTPException(404, "User not found")

    profile = {"user_id": user_id, "username": target.username, "user_type": target.user_type}
    if target.user_type == UserType.RESEARCHER:
        researcher = db.query(Researcher).filter(Researcher.user_id == target.user_id).first()
        if researcher:
            profile["researcher"] = {
                "expertise_area": researcher.expertise_area,
                "reputation_score": researcher.reputation_score,
                "country": researcher.country,
            }
    return profile


# ── Public leaderboard ────────────────────────────────────────────────────────

@router.get("/leaderboard")
def get_leaderboard(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    period: str = Query("all_time", pattern="^(monthly|quarterly|all_time)$"),
    db: Session = Depends(get_db),
):
    """Public leaderboard — paginated, ranked by reputation score. period: monthly/quarterly/all_time."""
    from app.services.scoring_service import get_leaderboard as _lb
    return _lb(db, limit=limit, offset=offset, period=period)


@router.get("/me/score")
def get_my_score(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the current researcher's full scoring breakdown."""
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")

    researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
    if not researcher:
        raise HTTPException(404, "Researcher profile not found")

    from app.models.report import Vulnerability_Report, ReportStatus
    from app.services.scoring_service import _accuracy_multiplier
    from app.utils.uuid_helpers import bin_to_uuid

    total = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.researcher_id == researcher.researcher_id,
        Vulnerability_Report.status.in_([ReportStatus.ACCEPTED, ReportStatus.RESOLVED, ReportStatus.REJECTED]),
    ).count()
    accepted = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.researcher_id == researcher.researcher_id,
        Vulnerability_Report.status.in_([ReportStatus.ACCEPTED, ReportStatus.RESOLVED]),
    ).count()

    accuracy = round((accepted / total * 100) if total else 0, 1)
    acc_mult = round(_accuracy_multiplier(accepted, total), 3)

    return {
        "researcher_id":    str(bin_to_uuid(researcher.researcher_id)),
        "reputation_score": round(float(researcher.reputation_score or 0), 2),
        "accuracy_rate":    accuracy,
        "accuracy_multiplier": acc_mult,
        "total_submitted":  total,
        "total_accepted":   accepted,
        "streak_weeks":     getattr(researcher, "streak_weeks", 0) or 0,
    }


@router.get("/me/researcher-stats")
def get_my_researcher_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return comprehensive stats for the authenticated researcher."""
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")

    researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
    if not researcher:
        raise HTTPException(404, "Researcher profile not found")

    from app.models.report import Vulnerability_Report, ReportStatus
    from app.models.application import Program_Researcher, ProgramResearcherStatus
    from app.models.finance import Wallet, Ledger_Entry, LedgerEntryType
    from app.services.scoring_service import _badge_tier

    reports_submitted = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.researcher_id == researcher.researcher_id,
        Vulnerability_Report.status != ReportStatus.DRAFT,
    ).count()

    reports_accepted = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.researcher_id == researcher.researcher_id,
        Vulnerability_Report.status.in_([ReportStatus.ACCEPTED, ReportStatus.RESOLVED]),
    ).count()

    reports_rejected = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.researcher_id == researcher.researcher_id,
        Vulnerability_Report.status == ReportStatus.REJECTED,
    ).count()

    active_programs = db.query(Program_Researcher).filter(
        Program_Researcher.researcher_id == researcher.researcher_id,
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).count()

    # Wallet totals: total earnings from CREDIT entries, pending from held/uninvoiced
    wallet = db.query(Wallet).filter(Wallet.user_id == current_user.user_id).first()
    total_earnings_wallet = 0.0
    pending_earnings = 0.0
    if wallet:
        from sqlalchemy import func as _func
        total_credits = db.query(_func.sum(Ledger_Entry.amount)).filter(
            Ledger_Entry.wallet_id == wallet.wallet_id,
            Ledger_Entry.entry_type == LedgerEntryType.CREDIT,
        ).scalar() or 0
        total_debits = db.query(_func.sum(Ledger_Entry.amount)).filter(
            Ledger_Entry.wallet_id == wallet.wallet_id,
            Ledger_Entry.entry_type == LedgerEntryType.DEBIT,
        ).scalar() or 0
        total_earnings_wallet = float(total_credits)
        pending_earnings = max(0.0, float(total_credits) - float(total_debits))

    reputation_score = round(float(researcher.reputation_score or 0), 2)

    return {
        "total_earnings": total_earnings_wallet or float(researcher.total_earnings or 0),
        "pending_earnings": pending_earnings,
        "reports_submitted": reports_submitted,
        "reports_accepted": reports_accepted,
        "reports_rejected": reports_rejected,
        "active_programs": active_programs,
        "reputation_score": reputation_score,
        "badge_tier": _badge_tier(reputation_score),
    }


# ── D3: Researcher Certifications ─────────────────────────────────────────────

@router.get("/researchers/{researcher_id}/certifications")
def get_researcher_certifications(
    researcher_id: str,
    db: Session = Depends(get_db),
):
    """Public endpoint — list earned certifications for a researcher."""
    from app.models.certification import ResearcherCertification

    certs = (
        db.query(ResearcherCertification)
        .filter(ResearcherCertification.researcher_id == uuid_to_bin(researcher_id))
        .order_by(ResearcherCertification.earned_at.desc())
        .all()
    )
    return [
        {
            "cert_id": str(bin_to_uuid(c.cert_id)),
            "certification_type": c.certification_type,
            "earned_at": c.earned_at.isoformat() if c.earned_at else None,
            "report_count": c.report_count,
        }
        for c in certs
    ]


@router.get("/researchers/{researcher_id}/public")
def get_public_researcher_profile(
    researcher_id: str,
    db: Session = Depends(get_db),
):
    """Public researcher profile — only returned if profile_is_public is True."""
    researcher = db.query(Researcher).filter(
        Researcher.researcher_id == uuid_to_bin(researcher_id)
    ).first()
    if not researcher:
        raise HTTPException(404, "Researcher not found")
    if not getattr(researcher, "profile_is_public", False):
        raise HTTPException(403, "Profile is private")

    user = db.query(User).filter(User.user_id == researcher.user_id).first()
    score = float(researcher.reputation_score or 0)
    from app.services.scoring_service import _badge_tier
    return {
        "researcher_id": str(bin_to_uuid(researcher.researcher_id)),
        "username": user.username if user else "Anonymous",
        "country": researcher.country,
        "expertise_area": researcher.expertise_area,
        "reputation_score": score,
        "badge_tier": _badge_tier(score),
        "total_earnings": str(researcher.total_earnings or "0.00"),
        "bio": researcher.bio,
        "profile_pic_url": researcher.profile_pic_url,
        "skills": researcher.skills_json or [],
        "vulnerability_types": researcher.vulnerability_types or [],
        "hall_of_fame_opt_in": getattr(researcher, "hall_of_fame_opt_in", True),
    }


@router.get("/researchers/search")
def search_researchers(
    q: str = Query(..., min_length=2),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Search for researchers by username, name, skills, or profile metadata."""
    rows = db.query(User, Researcher).join(
        Researcher, User.user_id == Researcher.user_id
    ).filter(
        User.user_type == UserType.RESEARCHER,
    ).limit(200).all()

    results = fuzzy_filter_items(
        rows,
        q,
        lambda row: [
            row[0].username,
            row[0].full_name,
            row[0].email,
            row[1].country,
            row[1].expertise_area,
            row[1].skills_json,
            row[1].vulnerability_types,
        ],
    )[:10]

    output = []
    for u, r in results:
        output.append({
            "researcher_id": str(bin_to_uuid(r.researcher_id)),
            "username": u.username,
            "full_name": u.full_name,
            "profile_pic_url": r.profile_pic_url,
            "badge_tier": "Bronze", # Optional: could compute real badge here
        })
    return output
