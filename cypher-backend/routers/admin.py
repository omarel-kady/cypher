"""
Admin router: user management, document verification, disputes, audit logs,
withdrawal queue, and dashboard statistics.
"""
import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel

from database import get_db
from models.user import User
from models.dispute import Dispute
from models.audit_log import AuditLog
from models.withdrawal import Withdrawal
from models.program import Program
from models.vulnerability_report import VulnerabilityReport
from models.researcher import Researcher
from models.organization import Organization
from models.verification import VerificationDocument
from middleware.deps import require_role, write_audit_log

router = APIRouter(prefix="/admin", tags=["Admin"])


class DisputeVerdict(BaseModel):
    verdict: str
    status: str = "RESOLVED"


class DocumentDecision(BaseModel):
    verification_status: str  # APPROVED | REJECTED


@router.get("/stats")
async def dashboard_stats(
    current_user: User = Depends(require_role("Admin")),
    db: AsyncSession = Depends(get_db),
):
    users_count = (await db.execute(select(func.count(User.user_id)))).scalar()
    programs_count = (await db.execute(select(func.count(Program.program_id)))).scalar()
    reports_count = (await db.execute(select(func.count(VulnerabilityReport.report_id)))).scalar()
    orgs_count = (await db.execute(select(func.count(Organization.organization_id)))).scalar()
    researchers_count = (await db.execute(select(func.count(Researcher.researcher_id)))).scalar()
    pending_withdrawals = (await db.execute(
        select(func.count(Withdrawal.withdrawal_id)).where(Withdrawal.status == "PENDING")
    )).scalar()
    open_disputes = (await db.execute(
        select(func.count(Dispute.dispute_id)).where(
            Dispute.status.in_(["OPEN", "UNDER_REVIEW"]) & (Dispute.deleted_at == None)
        )
    )).scalar()

    return {
        "total_users": users_count,
        "total_programs": programs_count,
        "total_reports": reports_count,
        "total_organizations": orgs_count,
        "total_researchers": researchers_count,
        "pending_withdrawals": pending_withdrawals,
        "open_disputes": open_disputes,
    }


@router.get("/users")
async def list_users(
    role: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(require_role("Admin")),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).offset(skip).limit(limit))
    users = result.scalars().all()
    return [
        {
            "user_id": u.get_uuid(),
            "email": u.email,
            "full_name": u.full_name,
            "username": u.username,
            "is_active": u.is_active,
            "is_verified": u.is_verified,
            "abuse_score": u.abuse_score,
            "created_at": u.created_at,
        }
        for u in users
    ]


@router.patch("/users/{user_id}/deactivate")
async def deactivate_user(
    user_id: str,
    current_user: User = Depends(require_role("Admin")),
    db: AsyncSession = Depends(get_db),
):
    uid = uuid.UUID(user_id).bytes
    result = await db.execute(select(User).where(User.user_id == uid))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(404, "User not found")
    user.is_active = False
    await write_audit_log(db, current_user, "USER_DEACTIVATED", "user", user.user_id)
    return {"message": "User deactivated"}


@router.get("/documents")
async def list_pending_documents(
    current_user: User = Depends(require_role("Admin")),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(VerificationDocument).where(VerificationDocument.verification_status == "PENDING")
    )
    docs = result.scalars().all()
    return [
        {
            "document_id": str(uuid.UUID(bytes=d.document_id)),
            "user_id": str(uuid.UUID(bytes=d.user_id)),
            "document_type": d.document_type,
            "file_path": d.file_path,
            "submitted_at": d.submitted_at,
            "verification_status": d.verification_status,
        }
        for d in docs
    ]


@router.patch("/documents/{document_id}")
async def decide_document(
    document_id: str,
    body: DocumentDecision,
    current_user: User = Depends(require_role("Admin")),
    db: AsyncSession = Depends(get_db),
):
    did = uuid.UUID(document_id).bytes
    result = await db.execute(select(VerificationDocument).where(VerificationDocument.document_id == did))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(404, "Document not found")
    doc.verification_status = body.verification_status
    doc.verified_at = datetime.utcnow()
    doc.verified_by_user_id = current_user.user_id
    await write_audit_log(db, current_user, "USER_VERIFIED", "verification_document", doc.document_id)
    return {"message": f"Document {body.verification_status.lower()}"}


@router.get("/disputes")
async def list_disputes(
    status: Optional[str] = None,
    current_user: User = Depends(require_role("Admin")),
    db: AsyncSession = Depends(get_db),
):
    query = select(Dispute).where(Dispute.deleted_at == None)
    if status:
        query = query.where(Dispute.status == status)
    result = await db.execute(query)
    disputes = result.scalars().all()
    return [
        {
            "dispute_id": str(uuid.UUID(bytes=d.dispute_id)),
            "report_id": str(uuid.UUID(bytes=d.report_id)),
            "reason": d.reason,
            "status": d.status,
            "created_at": d.created_at,
        }
        for d in disputes
    ]


@router.patch("/disputes/{dispute_id}/resolve")
async def resolve_dispute(
    dispute_id: str,
    body: DisputeVerdict,
    current_user: User = Depends(require_role("Admin")),
    db: AsyncSession = Depends(get_db),
):
    did = uuid.UUID(dispute_id).bytes
    result = await db.execute(select(Dispute).where(Dispute.dispute_id == did))
    dispute = result.scalar_one_or_none()
    if not dispute:
        raise HTTPException(404, "Dispute not found")
    dispute.admin_verdict = body.verdict
    dispute.status = body.status
    dispute.resolved_at = datetime.utcnow()
    dispute.resolved_by_user_id = current_user.user_id
    await write_audit_log(db, current_user, "DISPUTE_RESOLVED", "dispute", dispute.dispute_id)
    return {"message": "Dispute resolved"}


@router.get("/audit-logs")
async def get_audit_logs(
    entity: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(require_role("Admin")),
    db: AsyncSession = Depends(get_db),
):
    query = select(AuditLog).order_by(AuditLog.timestamp.desc())
    if entity:
        query = query.where(AuditLog.target_entity == entity)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    logs = result.scalars().all()
    return [
        {
            "log_id": str(uuid.UUID(bytes=l.log_id)),
            "user_id": str(uuid.UUID(bytes=l.user_id)) if l.user_id else None,
            "action": l.action,
            "target_entity": l.target_entity,
            "ip_address": l.ip_address,
            "timestamp": l.timestamp,
        }
        for l in logs
    ]


@router.get("/withdrawals/pending")
async def pending_withdrawals(
    current_user: User = Depends(require_role("Admin")),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Withdrawal).where(Withdrawal.status.in_(["PENDING", "PROCESSING"]))
    )
    wds = result.scalars().all()
    return [
        {
            "withdrawal_id": str(uuid.UUID(bytes=w.withdrawal_id)),
            "wallet_id": str(uuid.UUID(bytes=w.wallet_id)),
            "amount": float(w.amount),
            "method": w.method,
            "status": w.status,
            "created_at": w.created_at,
        }
        for w in wds
    ]
