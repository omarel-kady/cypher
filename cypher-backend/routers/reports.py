"""
Vulnerability Reports router: submit, list, update, triage (AI), dispute.
"""
import uuid
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from database import get_db
from models.vulnerability_report import VulnerabilityReport, Attachment, ReportStateTransition
from models.bug import Bug, Triage
from models.researcher import Researcher
from models.dispute import Dispute
from models.user import User
from middleware.deps import get_current_user, require_role, write_audit_log
from services.ai_service import analyze_report
from services.ws_manager import manager

router = APIRouter(prefix="/reports", tags=["Reports"])

ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".pdf", ".txt", ".zip"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


class ReportCreate(BaseModel):
    program_id: str
    title: str
    overview: str
    bug_title: str
    bug_type: str
    bug_description: str
    affected_component: Optional[str] = None
    reproduction_steps: Optional[str] = None
    reported_severity: str = "MEDIUM"


class DisputeCreate(BaseModel):
    reason: str


class TriageUpdate(BaseModel):
    triage_comment: Optional[str] = None
    triage_decision: Optional[str] = None
    final_severity: Optional[str] = None
    final_cvss_score: Optional[float] = None


def _report_dict(r: VulnerabilityReport, include_bugs: bool = False) -> dict:
    d = {
        "report_id": str(uuid.UUID(bytes=r.report_id)),
        "program_id": str(uuid.UUID(bytes=r.program_id)),
        "researcher_id": str(uuid.UUID(bytes=r.researcher_id)),
        "title": r.title,
        "overview": r.overview,
        "status": r.status,
        "created_at": r.created_at,
        "submitted_at": r.submitted_at,
    }
    return d


@router.post("", status_code=201)
async def submit_report(
    body: ReportCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Find researcher profile
    res = await db.execute(select(Researcher).where(Researcher.user_id == current_user.user_id))
    researcher = res.scalar_one_or_none()
    if not researcher:
        raise HTTPException(403, "Must be a researcher to submit reports")

    prog_id = uuid.UUID(body.program_id).bytes
    report = VulnerabilityReport(
        researcher_id=researcher.researcher_id,
        program_id=prog_id,
        title=body.title,
        overview=body.overview,
        submitted_at=datetime.utcnow(),
        status="NEW",
    )
    db.add(report)
    await db.flush()

    bug = Bug(
        report_id=report.report_id,
        bug_title=body.bug_title,
        bug_type=body.bug_type,
        bug_description=body.bug_description,
        affected_component=body.affected_component,
        reproduction_steps=body.reproduction_steps,
        reported_severity=body.reported_severity,
    )
    db.add(bug)
    await db.flush()

    # AI triage
    ai_result = await analyze_report(
        title=body.bug_title,
        description=body.bug_description,
        bug_type=body.bug_type,
    )

    triage = Triage(
        bug_id=bug.bug_id,
        ai_severity=ai_result.get("severity", "MEDIUM"),
        ai_cvss=ai_result.get("cvss", 5.0),
        ai_similarity=0.0,
        ai_summary=ai_result.get("notes", ""),
        review_status="PENDING",
    )
    db.add(triage)

    # Audit
    await write_audit_log(db, current_user, "REPORT_SUBMITTED", "vulnerability_report", report.report_id)

    # Notify via WebSocket
    await manager.send_to_user(current_user.get_uuid(), {
        "type": "REPORT_SUBMITTED",
        "report_id": str(uuid.UUID(bytes=report.report_id)),
        "ai_analysis": ai_result,
    })

    return {
        "report_id": str(uuid.UUID(bytes=report.report_id)),
        "bug_id": str(uuid.UUID(bytes=bug.bug_id)),
        "ai_analysis": ai_result,
        "message": "Report submitted successfully",
    }


@router.get("")
async def list_reports(
    status: Optional[str] = None,
    program_id: Optional[str] = None,
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from middleware.deps import get_user_roles
    roles = await get_user_roles(current_user, db)
    query = select(VulnerabilityReport).where(VulnerabilityReport.deleted_at == None)
    
    if "Researcher" in roles and "Admin" not in roles and "Triage" not in roles:
        res = await db.execute(select(Researcher).where(Researcher.user_id == current_user.user_id))
        researcher = res.scalar_one_or_none()
        if researcher:
            query = query.where(VulnerabilityReport.researcher_id == researcher.researcher_id)

    if status:
        query = query.where(VulnerabilityReport.status == status)
    if program_id:
        query = query.where(VulnerabilityReport.program_id == uuid.UUID(program_id).bytes)

    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    return [_report_dict(r) for r in result.scalars().all()]


@router.get("/{report_id}")
async def get_report(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rid = uuid.UUID(report_id).bytes
    result = await db.execute(select(VulnerabilityReport).where(VulnerabilityReport.report_id == rid))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(404, "Report not found")
    
    data = _report_dict(report)
    # Include bugs + triage
    bug_res = await db.execute(select(Bug).where(Bug.report_id == rid))
    bugs = bug_res.scalars().all()
    data["bugs"] = []
    for bug in bugs:
        bug_data = {
            "bug_id": str(uuid.UUID(bytes=bug.bug_id)),
            "bug_title": bug.bug_title,
            "bug_type": bug.bug_type,
            "reported_severity": bug.reported_severity,
            "final_severity": bug.final_severity,
            "status": bug.status,
        }
        if bug.triage:
            bug_data["triage"] = {
                "ai_severity": bug.triage.ai_severity,
                "ai_cvss": float(bug.triage.ai_cvss) if bug.triage.ai_cvss else None,
                "ai_summary": bug.triage.ai_summary,
                "review_status": bug.triage.review_status,
            }
        data["bugs"].append(bug_data)
    return data


@router.patch("/{report_id}/triage")
async def triage_report(
    report_id: str,
    body: TriageUpdate,
    current_user: User = Depends(require_role("Triage", "Admin")),
    db: AsyncSession = Depends(get_db),
):
    rid = uuid.UUID(report_id).bytes
    result = await db.execute(select(VulnerabilityReport).where(VulnerabilityReport.report_id == rid))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(404, "Not found")

    report.status = "TRIAGED"
    db.add(ReportStateTransition(
        report_id=report.report_id,
        previous_state="NEW",
        new_state="TRIAGED",
        changed_by_user_id=current_user.user_id,
        reason=body.triage_comment,
    ))

    # Update bug/triage
    bug_res = await db.execute(select(Bug).where(Bug.report_id == rid))
    for bug in bug_res.scalars().all():
        if body.final_severity:
            bug.final_severity = body.final_severity
        if body.final_cvss_score:
            bug.final_cvss_score = body.final_cvss_score
        if bug.triage and body.triage_comment:
            bug.triage.triage_comment = body.triage_comment
        if bug.triage and body.triage_decision:
            bug.triage.triage_decision = body.triage_decision
            bug.triage.review_status = "REVIEWED"
            bug.triage.reviewed_at = datetime.utcnow()

    await write_audit_log(db, current_user, "REPORT_TRIAGED", "vulnerability_report", report.report_id)
    return {"message": "Report triaged"}


@router.patch("/{report_id}/accept")
async def accept_report(
    report_id: str,
    current_user: User = Depends(require_role("Organization", "Admin")),
    db: AsyncSession = Depends(get_db),
):
    rid = uuid.UUID(report_id).bytes
    result = await db.execute(select(VulnerabilityReport).where(VulnerabilityReport.report_id == rid))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(404, "Not found")
    prev = report.status
    report.status = "ACCEPTED"
    db.add(ReportStateTransition(
        report_id=report.report_id, previous_state=prev, new_state="ACCEPTED",
        changed_by_user_id=current_user.user_id,
    ))
    return {"message": "Report accepted"}


@router.patch("/{report_id}/resolve")
async def resolve_report(
    report_id: str,
    current_user: User = Depends(require_role("Organization", "Admin")),
    db: AsyncSession = Depends(get_db),
):
    rid = uuid.UUID(report_id).bytes
    result = await db.execute(select(VulnerabilityReport).where(VulnerabilityReport.report_id == rid))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(404, "Not found")
    prev = report.status
    report.status = "RESOLVED"
    db.add(ReportStateTransition(
        report_id=report.report_id, previous_state=prev, new_state="RESOLVED",
        changed_by_user_id=current_user.user_id,
    ))
    return {"message": "Report resolved"}


@router.post("/{report_id}/dispute", status_code=201)
async def raise_dispute(
    report_id: str,
    body: DisputeCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rid = uuid.UUID(report_id).bytes
    dispute = Dispute(
        created_by_user_id=current_user.user_id,
        report_id=rid,
        reason=body.reason,
        status="OPEN",
    )
    db.add(dispute)
    await db.flush()
    await write_audit_log(db, current_user, "DISPUTE_OPENED", "dispute", dispute.dispute_id)
    return {"dispute_id": str(uuid.UUID(bytes=dispute.dispute_id)), "message": "Dispute raised"}
