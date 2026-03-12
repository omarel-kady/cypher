"""
Programs router: CRUD for programs, scopes, and settings.
"""
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from pydantic import BaseModel
from typing import Optional, List

from database import get_db
from models.program import Program, Scope
from models.organization import Organization
from models.user import User
from middleware.deps import get_current_user, require_role, write_audit_log

router = APIRouter(prefix="/programs", tags=["Programs"])


# ── Schemas ──────────────────────────────────────────────────────────────────

class ProgramCreate(BaseModel):
    title: str
    description: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: str = "DRAFT"
    visibility: str = "PRIVATE"
    organization_id: str


class ScopeItem(BaseModel):
    asset_identifier: str
    instruction_notes: Optional[str] = None
    is_in_scope: bool = True


class ProgramUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    visibility: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


# ── Helpers ──────────────────────────────────────────────────────────────────

def _prog_to_dict(p: Program) -> dict:
    return {
        "program_id": str(uuid.UUID(bytes=p.program_id)),
        "organization_id": str(uuid.UUID(bytes=p.organization_id)),
        "title": p.title,
        "description": p.description,
        "status": p.status,
        "visibility": p.visibility,
        "start_date": p.start_date,
        "end_date": p.end_date,
        "created_at": p.created_at,
    }


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("")
async def list_programs(
    status: Optional[str] = None,
    visibility: str = "PUBLIC",
    skip: int = 0,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
):
    query = select(Program).where(Program.deleted_at == None)
    if visibility:
        query = query.where(Program.visibility == visibility)
    if status:
        query = query.where(Program.status == status)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    programs = result.scalars().all()
    return [_prog_to_dict(p) for p in programs]


@router.get("/{program_id}")
async def get_program(program_id: str, db: AsyncSession = Depends(get_db)):
    pid = uuid.UUID(program_id).bytes
    result = await db.execute(select(Program).where(Program.program_id == pid))
    prog = result.scalar_one_or_none()
    if not prog:
        raise HTTPException(404, "Program not found")
    data = _prog_to_dict(prog)
    # Include scopes
    scope_res = await db.execute(select(Scope).where(Scope.program_id == pid))
    data["scopes"] = [
        {"scope_id": str(uuid.UUID(bytes=s.scope_id)),
         "asset_identifier": s.asset_identifier,
         "instruction_notes": s.instruction_notes,
         "is_in_scope": s.is_in_scope}
        for s in scope_res.scalars().all()
    ]
    return data


@router.post("", status_code=201)
async def create_program(
    body: ProgramCreate,
    current_user: User = Depends(require_role("Organization", "Admin")),
    db: AsyncSession = Depends(get_db),
):
    org_id = uuid.UUID(body.organization_id).bytes
    prog = Program(
        organization_id=org_id,
        title=body.title,
        description=body.description,
        start_date=body.start_date,
        end_date=body.end_date,
        status=body.status,
        visibility=body.visibility,
    )
    db.add(prog)
    await db.flush()
    await write_audit_log(db, current_user, "PROGRAM_CREATED", "program", prog.program_id)
    return {"program_id": str(uuid.UUID(bytes=prog.program_id)), "message": "Program created"}


@router.patch("/{program_id}")
async def update_program(
    program_id: str,
    body: ProgramUpdate,
    current_user: User = Depends(require_role("Organization", "Admin")),
    db: AsyncSession = Depends(get_db),
):
    pid = uuid.UUID(program_id).bytes
    result = await db.execute(select(Program).where(Program.program_id == pid))
    prog = result.scalar_one_or_none()
    if not prog:
        raise HTTPException(404, "Program not found")
    for field, val in body.model_dump(exclude_none=True).items():
        setattr(prog, field, val)
    await write_audit_log(db, current_user, "PROGRAM_UPDATED", "program", prog.program_id)
    return {"message": "Updated"}


@router.post("/{program_id}/scope", status_code=201)
async def add_scope(
    program_id: str,
    body: ScopeItem,
    current_user: User = Depends(require_role("Organization", "Admin")),
    db: AsyncSession = Depends(get_db),
):
    pid = uuid.UUID(program_id).bytes
    scope = Scope(program_id=pid, **body.model_dump())
    db.add(scope)
    await db.flush()
    return {"scope_id": str(uuid.UUID(bytes=scope.scope_id))}


@router.delete("/{program_id}")
async def delete_program(
    program_id: str,
    current_user: User = Depends(require_role("Organization", "Admin")),
    db: AsyncSession = Depends(get_db),
):
    pid = uuid.UUID(program_id).bytes
    result = await db.execute(select(Program).where(Program.program_id == pid))
    prog = result.scalar_one_or_none()
    if not prog:
        raise HTTPException(404, "Not found")
    prog.deleted_at = datetime.utcnow()
    prog.status = "CLOSED"
    return {"message": "Program closed"}
