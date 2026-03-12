"""
Organizations router: create org, members, list.
"""
import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from database import get_db
from models.organization import Organization, OrganizationMember
from models.wallet import Wallet
from models.role import Role, UserRole
from models.user import User
from middleware.deps import get_current_user, require_role, write_audit_log

router = APIRouter(prefix="/organizations", tags=["Organizations"])


class OrgCreate(BaseModel):
    name: str
    description: Optional[str] = None
    website: Optional[str] = None
    industry: Optional[str] = None
    country: Optional[str] = None


class OrgUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    website: Optional[str] = None
    industry: Optional[str] = None
    country: Optional[str] = None


def _org_dict(o: Organization) -> dict:
    return {
        "organization_id": str(uuid.UUID(bytes=o.organization_id)),
        "name": o.name,
        "description": o.description,
        "website": o.website,
        "industry": o.industry,
        "country": o.country,
        "verified_status": o.verified_status,
        "reputation_score": float(o.reputation_score or 0),
        "created_at": o.created_at,
    }


@router.get("")
async def list_organizations(
    skip: int = 0,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Organization)
        .where(Organization.deleted_at == None)
        .offset(skip).limit(limit)
    )
    return [_org_dict(o) for o in result.scalars().all()]


@router.get("/{org_id}")
async def get_organization(org_id: str, db: AsyncSession = Depends(get_db)):
    oid = uuid.UUID(org_id).bytes
    result = await db.execute(select(Organization).where(Organization.organization_id == oid))
    org = result.scalar_one_or_none()
    if not org:
        raise HTTPException(404, "Organization not found")
    return _org_dict(org)


@router.post("", status_code=201)
async def create_organization(
    body: OrgCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    org = Organization(
        owner_id=current_user.user_id,
        name=body.name,
        description=body.description,
        website=body.website,
        industry=body.industry,
        country=body.country,
        verified_status="PENDING",
    )
    db.add(org)
    await db.flush()

    # Create org wallet
    db.add(Wallet(organization_id=org.organization_id))

    # Add owner as member
    db.add(OrganizationMember(user_id=current_user.user_id, organization_id=org.organization_id))

    # Assign Organization role
    role_res = await db.execute(select(Role).where(Role.name == "Organization"))
    org_role = role_res.scalar_one_or_none()
    if org_role:
        existing = await db.execute(
            select(UserRole).where(
                (UserRole.user_id == current_user.user_id) &
                (UserRole.role_id == org_role.role_id)
            )
        )
        if not existing.scalar_one_or_none():
            db.add(UserRole(user_id=current_user.user_id, role_id=org_role.role_id))

    await write_audit_log(db, current_user, "ORGANIZATION_CREATED", "organization", org.organization_id)
    return {"organization_id": str(uuid.UUID(bytes=org.organization_id)), "message": "Organization created"}


@router.patch("/{org_id}")
async def update_organization(
    org_id: str,
    body: OrgUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    oid = uuid.UUID(org_id).bytes
    result = await db.execute(select(Organization).where(Organization.organization_id == oid))
    org = result.scalar_one_or_none()
    if not org:
        raise HTTPException(404, "Not found")
    if org.owner_id != current_user.user_id:
        raise HTTPException(403, "Not owner")
    for field, val in body.model_dump(exclude_none=True).items():
        setattr(org, field, val)
    return {"message": "Updated"}


@router.patch("/{org_id}/verify")
async def verify_organization(
    org_id: str,
    current_user: User = Depends(require_role("Admin")),
    db: AsyncSession = Depends(get_db),
):
    oid = uuid.UUID(org_id).bytes
    result = await db.execute(select(Organization).where(Organization.organization_id == oid))
    org = result.scalar_one_or_none()
    if not org:
        raise HTTPException(404, "Not found")
    org.verified_status = "VERIFIED"
    await write_audit_log(db, current_user, "ORGANIZATION_VERIFIED", "organization", org.organization_id)
    return {"message": "Organization verified"}
