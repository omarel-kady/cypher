import os
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType, Researcher
from app.models.verification import Verification_Document, DocumentType, VerificationStatus
from app.models.report import Vulnerability_Report
from app.models.report import Bug, BugStatus
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.config import settings

router = APIRouter(prefix="/users", tags=["Users"])


class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = None
    username: Optional[str] = None
    phone_number: Optional[str] = None
    alias: Optional[str] = None
    bio: Optional[str] = None
    expertise_area: Optional[str] = None
    profile_pic_url: Optional[str] = None
    notification_preference: Optional[str] = None
    # NOTE: password changes are handled by POST /auth/change-password


@router.get("/me")
def get_my_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user_uuid = bin_to_uuid(current_user.user_id)
    profile = {
        "user_id": user_uuid,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "username": current_user.username,
        "phone_number": current_user.phone_number,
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
                "alias": researcher.alias,
                "bio": researcher.bio,
                "country": researcher.country,
                "profile_pic_url": researcher.profile_pic_url,
                "expertise_area": researcher.expertise_area,
                "reputation_score": researcher.reputation_score,
                "total_earnings": str(researcher.total_earnings),
            }
    return profile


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
        current_user.phone_number = body.phone_number
    if body.notification_preference:
        current_user.notification_preference = body.notification_preference

    # Researcher-specific fields
    if current_user.user_type == UserType.RESEARCHER:
        researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
        if researcher:
            if body.alias:
                researcher.alias = body.alias
            if body.bio is not None:
                researcher.bio = body.bio
            if body.expertise_area is not None:
                researcher.expertise_area = body.expertise_area
            if body.profile_pic_url is not None:
                researcher.profile_pic_url = body.profile_pic_url

    current_user.updated_at = datetime.now(timezone.utc)
    db.commit()

    user_uuid = bin_to_uuid(current_user.user_id)
    write_audit(db, action="PROFILE_UPDATED", user_id=user_uuid,
                target_entity="user", target_entity_id=user_uuid,
                old_payload=old, new_payload={"full_name": current_user.full_name})
    db.commit()
    return {"message": "Profile updated successfully"}


@router.post("/me/documents", status_code=201)
async def upload_document(
    document_type: DocumentType,
    file: UploadFile = File(...),
    description: Optional[str] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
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
    
    # Trigger Gemini Document AI Task
    from app.tasks.doc_tasks import process_org_document
    process_org_document.delay(doc.document_id)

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

    pic_url = f"{settings.UPLOAD_BASE_URL}/profile_pics/{file_name}"

    if current_user.user_type == UserType.RESEARCHER:
        researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
        if researcher:
            researcher.profile_pic_url = pic_url
            db.commit()

    return {"profile_pic_url": pic_url}


@router.get("/me/documents")
def get_my_documents(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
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
            Vulnerability_Report.status == "ACCEPTED",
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
                "alias": researcher.alias,
                "expertise_area": researcher.expertise_area,
                "reputation_score": researcher.reputation_score,
                "country": researcher.country,
            }
    return profile
