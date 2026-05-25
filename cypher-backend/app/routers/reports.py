import os
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks, Query, Response
import re
import jinja2
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field, field_validator

from app.database import get_db, get_redis_client
from app.dependencies import get_current_user
from app.models.user import User, UserType, Researcher as ResearcherModel
from app.models.program import Program, ProgramStatus, Scope
from app.models.application import Program_Researcher, ProgramResearcherStatus
from app.models.collaborator import ReportCollaborator
from app.models.report import Vulnerability_Report, Bug, Attachment, Report_Comment, CommentAudience, ReportStatus, BugStatus, Severity
from app.models.finance import Bounty_Payout, Invoice, InvoiceStatus, PaymentStatus
from app.services.researcher_readiness import (
    raise_if_not_active_engagement,
    raise_if_researcher_not_ready,
)
from app.services import triage_service
from app.services.bounty_payout import (
    get_invoice_payment,
    get_latest_report_invoice,
    prepare_report_bounty_invoice,
    release_report_bounty_payout,
)
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.config import settings

router = APIRouter(prefix="/reports", tags=["Reports"])


class BugRequest(BaseModel):
    bug_title: Optional[str] = None # Will be auto-populated if missing
    bug_type: Optional[str] = None
    bug_summary: Optional[str] = None
    bug_description: Optional[str] = None
    asset_domain: Optional[str] = None
    affected_component: Optional[str] = None
    vulnerable_parameter: Optional[str] = None
    reproduction_steps: Optional[str] = None
    poc_details: Optional[str] = None
    impact: Optional[str] = None
    recommendation: Optional[str] = None
    reported_severity: Optional[Severity] = None
    cwe_type: Optional[str] = None
    endpoint_url: Optional[str] = None
    asset_identifier: Optional[str] = None

    @field_validator("bug_title")
    def populate_title(cls, v, values):
         # If no title, use bug type + asset
         if not v:
             b_type = values.data.get("bug_type", "Unknown Bug")
             asset = values.data.get("asset_identifier", "Unknown Asset")
             return f"{b_type} on {asset}"
         return v


class EditPermissionRequestBody(BaseModel):
    reason: str


class CreateReportRequest(BaseModel):
    program_id: str = Field(..., min_length=1)
    title: Optional[str] = None
    overview: Optional[str] = None
    bugs: List[BugRequest] = []
    account_details: Optional[str] = None
    is_draft: bool = False


class UpdateReportRequest(BaseModel):
    title: Optional[str] = None
    overview: Optional[str] = None
    account_details: Optional[str] = None
    bugs: Optional[List[BugRequest]] = None
    is_draft: bool = True


class OrgReviewRequest(BaseModel):
    decision: str  # "ACCEPT" or "REJECT"
    rejection_reason: Optional[str] = None


def _get_researcher(db: Session, user: User) -> ResearcherModel:
    r = db.query(ResearcherModel).filter(ResearcherModel.user_id == user.user_id).first()
    if not r:
        raise HTTPException(404, "Researcher profile not found")
    return r


def _get_org_member(db: Session, user: User):
    from app.models.org import Organization_Member

    return db.query(Organization_Member).filter(
        Organization_Member.user_id == user.user_id,
        Organization_Member.is_active == True,
    ).first()


def _assert_org_can_access_report(db: Session, user: User, report: Vulnerability_Report) -> None:
    member = _get_org_member(db, user)
    if not member:
        raise HTTPException(403, "No active organization membership found")
    program = db.query(Program).filter(Program.program_id == report.program_id).first()
    if not program or program.organization_id != member.organization_id:
        raise HTTPException(403, "Report does not belong to your organization's program")


def _report_short_summary(db: Session, report: Vulnerability_Report, bug: Bug | None = None) -> str | None:
    if bug and bug.bug_summary:
        return bug.bug_summary
    from app.models.triage import Triage

    triage = db.query(Triage).join(Bug, Triage.bug_id == Bug.bug_id).filter(Bug.report_id == report.report_id).first()
    if triage and triage.ai_summary:
        return triage.ai_summary
    return report.overview


def _payment_unlock_state(db: Session, report: Vulnerability_Report) -> tuple[bool, Invoice | None]:
    invoice = get_latest_report_invoice(db, report)
    payment = get_invoice_payment(db, invoice)
    unlocked = bool(payment and payment.status in [PaymentStatus.HELD, PaymentStatus.COMPLETED])
    return unlocked, invoice


def _is_active_researcher(db: Session, researcher_id: bytes, program_id: bytes) -> bool:
    return db.query(Program_Researcher).filter(
        Program_Researcher.program_id == program_id,
        Program_Researcher.researcher_id == researcher_id,
        Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
    ).first() is not None


def _asset_is_in_scope(db: Session, program_id: str, bug: BugRequest) -> bool:
    scopes = db.query(Scope).filter(
        Scope.program_id == program_id,
        Scope.is_in_scope == True,
    ).all()
    if not scopes:
        return False

    submitted_values = [
        bug.asset_identifier,
        bug.asset_domain,
        bug.endpoint_url,
    ]
    submitted_values = [str(v).strip().lower() for v in submitted_values if v]
    if not submitted_values:
        return False

    for scope in scopes:
        allowed = str(scope.asset_identifier or "").strip().lower()
        if not allowed:
            continue
        for value in submitted_values:
            if value == allowed or value.endswith(allowed) or allowed in value:
                return True
    return False


def _validate_submission_payload(db: Session, program: Program, body: CreateReportRequest | UpdateReportRequest) -> None:
    if not body.title or len(body.title) < 5:
        raise HTTPException(400, "Title must be at least 5 characters for submission")
    if not body.bugs:
        raise HTTPException(400, "At least one bug is required for submission")
    for b in body.bugs:
        if not b.bug_description or len(b.bug_description) < 20:
            raise HTTPException(400, "Bug description must be at least 20 characters")
        if not b.asset_identifier:
            raise HTTPException(400, "Asset identifier is required")
        if not _asset_is_in_scope(db, program.program_id, b):
            raise HTTPException(
                400,
                detail={
                    "code": "ASSET_OUT_OF_SCOPE",
                    "userMessage": f"Asset '{b.asset_identifier}' is not in scope for this program.",
                },
            )


def _hacker_alias(researcher_id) -> str:
    """Stable anonymous display alias derived from researcher_id."""
    rid = str(researcher_id).replace("-", "")
    num = int(rid[:6], 16) % 9000 + 1000
    adj = ["SILENT", "PHANTOM", "STEALTH", "CRYPTIC", "SHADOW", "BINARY", "GHOST", "NEURAL"][int(rid[6:8], 16) % 8]
    return f"{adj}-{num}"


def _report_to_dict(report: Vulnerability_Report, include_technical: bool = True,
                    researcher_alias: str = None, program_title: str = None) -> dict:
    d = {
        "report_id": bin_to_uuid(report.report_id),
        "researcher_id": bin_to_uuid(report.researcher_id),
        "researcher_alias": researcher_alias or _hacker_alias(bin_to_uuid(report.researcher_id)),
        "program_id": bin_to_uuid(report.program_id),
        "program_title": program_title,
        "title": report.title,
        "overview": report.overview if include_technical else None,
        "total_bugs_submitted": report.total_bugs_submitted,
        "status": report.status,
        "is_locked": report.is_locked,
        "created_at": report.created_at,
        "submitted_at": report.submitted_at,
        "updated_at": report.updated_at,
        "retriage_round": getattr(report, "retriage_round", 0),
        "latest_org_feedback": getattr(report, "latest_org_feedback", None),
        "quality_score_overall": getattr(report, "quality_score_overall", None),
        "quality_score_reproducibility": getattr(report, "quality_score_reproducibility", None),
        "quality_score_evidence": getattr(report, "quality_score_evidence", None),
        "quality_score_clarity": getattr(report, "quality_score_clarity", None),
    }
    if not include_technical:
        d["_note"] = "Full technical details available after invoice funding"
    return d


@router.post("", status_code=201)
def create_report(
    body: CreateReportRequest,
    bg: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can submit reports")

    researcher = _get_researcher(db, current_user)
    raise_if_researcher_not_ready(db, current_user, researcher)

    program = db.query(Program).filter(Program.program_id == uuid_to_bin(body.program_id)).first()
    if not program:
        raise HTTPException(404, "Program not found")
    if program.status != ProgramStatus.PUBLISHED:
        raise HTTPException(400, "Reports can only be submitted to published programs")

    raise_if_not_active_engagement(db, researcher.researcher_id, program.program_id)

    is_draft = body.is_draft
    if not is_draft:
        _validate_submission_payload(db, program, body)

    report = Vulnerability_Report(
        report_id=generate_uuid_bin(),
        researcher_id=researcher.researcher_id,
        program_id=program.program_id,
        title=body.title or "Untitled Draft",
        overview=body.overview or "",
        total_bugs_submitted=len(body.bugs),
        status=ReportStatus.DRAFT if is_draft else ReportStatus.SUBMITTED,
        submitted_at=None if is_draft else datetime.now(timezone.utc),
        is_locked=not is_draft,
    )
    db.add(report)
    db.flush()

    for bug_data in body.bugs:
        bug = Bug(
            bug_id=generate_uuid_bin(),
            report_id=report.report_id,
            bug_title=bug_data.bug_title or f"{bug_data.bug_type or 'Unknown'} Bug",
            bug_type=bug_data.bug_type or "OTHER",
            bug_summary=bug_data.bug_summary,
            bug_description=bug_data.bug_description,
            asset_domain=bug_data.asset_domain,
            affected_component=bug_data.affected_component,
            vulnerable_parameter=bug_data.vulnerable_parameter,
            reproduction_steps=bug_data.reproduction_steps,
            poc_details=bug_data.poc_details,
            impact=bug_data.impact,
            recommendation=bug_data.recommendation,
            reported_severity=bug_data.reported_severity,
            cwe_type=bug_data.cwe_type,
            endpoint_url=bug_data.endpoint_url,
            asset_identifier=bug_data.asset_identifier,
            status=BugStatus.NEW,
        )
        db.add(bug)

    db.commit()

    report_uuid = bin_to_uuid(report.report_id)
    write_audit(db, action="REPORT_SUBMITTED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="vulnerability_report", target_entity_id=report_uuid,
                new_payload={"title": body.title, "bug_count": len(body.bugs)})
    db.commit()

    # Queue AI analysis
    import logging
    _log = logging.getLogger(__name__)
    from app.tasks.finance_tasks import celery_app  # noqa: avoid circular
    try:
        from app.tasks.ai_tasks import analyze_report_ai, set_ai_job_status
        set_ai_job_status(report_uuid, "QUEUED")
        analyze_report_ai.delay(report_uuid, settings.DATABASE_URL)
    except Exception as e:
        _log.warning("AI analysis dispatch failed for report %s: %s — triage staff should review manually", report_uuid, e)

    # Calculate quality score immediately on submission (non-draft only)
    if not is_draft:
        try:
            _compute_and_save_quality_score(db, report)
        except Exception as e:
            _log.warning("Quality score calculation failed for report %s: %s", report_uuid, e)

    return {"message": "Report submitted", "report_id": report_uuid}


@router.get("")
def list_reports(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Vulnerability_Report)

    if current_user.user_type == UserType.RESEARCHER:
        researcher = _get_researcher(db, current_user)
        from sqlalchemy import or_
        from app.models.collaborator import ReportCollaborator
        query = query.filter(
            or_(
                Vulnerability_Report.researcher_id == researcher.researcher_id,
                Vulnerability_Report.report_id.in_(
                    db.query(ReportCollaborator.report_id).filter(
                        ReportCollaborator.researcher_id == researcher.researcher_id,
                        ReportCollaborator.status == "ACCEPTED"
                    )
                )
            )
        )
    elif current_user.user_type == UserType.ORG_MEMBER:
        from app.models.org import Organization_Member
        member = db.query(Organization_Member).filter(
            Organization_Member.user_id == current_user.user_id,
            Organization_Member.is_active == True,
        ).first()
        if member:
            programs = db.query(Program).filter(Program.organization_id == member.organization_id).all()
            program_ids = [p.program_id for p in programs]
            query = query.filter(
                Vulnerability_Report.program_id.in_(program_ids),
                Vulnerability_Report.status != ReportStatus.DRAFT
            )
    # TRIAGE and ADMIN see all

    total = query.count()
    reports = query.order_by(Vulnerability_Report.updated_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    from app.models.triage import Triage

    items = []
    for r in reports:
        prog = db.query(Program).filter(Program.program_id == r.program_id).first()
        prog_title = prog.title if prog else None
        alias = _hacker_alias(bin_to_uuid(r.researcher_id))

        include_technical = True
        active_invoice = None
        if current_user.user_type == UserType.ORG_MEMBER:
            include_technical, active_invoice = _payment_unlock_state(db, r)

        d = _report_to_dict(r, include_technical=include_technical,
                            researcher_alias=alias, program_title=prog_title)
        if current_user.user_type == UserType.ORG_MEMBER:
            d["payment_unlocked"] = include_technical
            d["invoice_id"] = bin_to_uuid(active_invoice.invoice_id) if active_invoice else None

        # Attach bugs with triage AI data
        bugs = db.query(Bug).filter(Bug.report_id == r.report_id).all()
        bug_list = []
        for bug in bugs:
            b = {
                "bug_id": bin_to_uuid(bug.bug_id),
                "bug_title": bug.bug_title,
                "bug_type": bug.bug_type,
                "reported_severity": bug.reported_severity,
                "final_severity": bug.final_severity,
                "final_cvss_score": bug.final_cvss_score,
                "status": bug.status,
                "short_summary": _report_short_summary(db, r, bug),
            }
            if include_technical:
                b.update({
                    "cwe_type": bug.cwe_type,
                    "final_bounty_amount": str(bug.final_bounty_amount) if bug.final_bounty_amount is not None else None,
                    "asset_domain": bug.asset_domain,
                    "affected_component": bug.affected_component,
                    "vulnerable_parameter": bug.vulnerable_parameter,
                    "bug_summary": bug.bug_summary,
                    "reproduction_steps": bug.reproduction_steps,
                    "impact": bug.impact,
                    "recommendation": bug.recommendation,
                })
            # Attach AI triage data
            triage = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
            if triage:
                if include_technical or current_user.user_type in [UserType.STAFF, UserType.ADMIN, UserType.RESEARCHER]:
                    b["triage"] = {
                        "ml_engine": {
                            "severity": triage.ml_severity,
                            "confidence": triage.ml_confidence,
                            "reasoning": triage.ml_reasoning,
                        },
                        "nim_engine": {
                            "severity": triage.nim_severity,
                            "cvss": triage.nim_cvss,
                            "reasoning": triage.nim_reasoning,
                        },
                        "consensus_engine": {
                            "source": triage.consensus_source,
                            "severity": triage.ai_severity,
                            "cvss": triage.ai_cvss,
                            "summary": triage.ai_summary,
                        },
                        "ai_similarity": triage.ai_similarity,
                        "triage_decision": triage.triage_decision,
                        "triage_comment": triage.triage_comment,
                        "review_status": triage.review_status,
                    }
            bug_list.append(b)
        d["bugs"] = bug_list
        items.append(d)

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.get("/lookup/by-title")
def lookup_report_by_title(
    title: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Vulnerability_Report).filter(Vulnerability_Report.title == title)

    if current_user.user_type == UserType.RESEARCHER:
        researcher = _get_researcher(db, current_user)
        query = query.filter(Vulnerability_Report.researcher_id == researcher.researcher_id)
    elif current_user.user_type == UserType.ORG_MEMBER:
        member = _get_org_member(db, current_user)
        if not member:
            raise HTTPException(403, "No active organization membership found")
        program_ids = [
            p.program_id for p in db.query(Program).filter(Program.organization_id == member.organization_id).all()
        ]
        query = query.filter(
            Vulnerability_Report.program_id.in_(program_ids),
            Vulnerability_Report.status != ReportStatus.DRAFT,
        )

    report = query.order_by(Vulnerability_Report.updated_at.desc()).first()
    if not report:
        raise HTTPException(404, "Report not found")

    include_technical = True
    active_invoice = None
    prog = db.query(Program).filter(Program.program_id == report.program_id).first()
    prog_title = prog.title if prog else None
    alias = _hacker_alias(bin_to_uuid(report.researcher_id))

    if current_user.user_type == UserType.ORG_MEMBER:
        _assert_org_can_access_report(db, current_user, report)
        include_technical, active_invoice = _payment_unlock_state(db, report)

    d = _report_to_dict(report, include_technical=include_technical, researcher_alias=alias, program_title=prog_title)
    if current_user.user_type == UserType.ORG_MEMBER:
        d["payment_unlocked"] = include_technical
        d["invoice_id"] = bin_to_uuid(active_invoice.invoice_id) if active_invoice else None

    from app.models.triage import Triage

    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
    bug_list = []
    for bug in bugs:
        b = {
            "bug_id": bin_to_uuid(bug.bug_id),
            "bug_title": bug.bug_title,
            "bug_type": bug.bug_type,
            "reported_severity": bug.reported_severity,
            "final_severity": bug.final_severity,
            "final_cvss_score": bug.final_cvss_score,
            "status": bug.status,
            "short_summary": _report_short_summary(db, report, bug),
        }
        if include_technical:
            b.update({
                "cwe_type": bug.cwe_type,
                "final_bounty_amount": str(bug.final_bounty_amount) if bug.final_bounty_amount is not None else None,
                "asset_domain": bug.asset_domain,
                "affected_component": bug.affected_component,
                "vulnerable_parameter": bug.vulnerable_parameter,
                "bug_summary": bug.bug_summary,
                "reproduction_steps": bug.reproduction_steps,
                "impact": bug.impact,
                "recommendation": bug.recommendation,
            })
        triage = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
        if triage and (include_technical or current_user.user_type in [UserType.STAFF, UserType.ADMIN, UserType.RESEARCHER]):
            b["triage"] = {
                "ml_engine": {
                    "severity": triage.ml_severity,
                    "confidence": triage.ml_confidence,
                    "reasoning": triage.ml_reasoning,
                },
                "nim_engine": {
                    "severity": triage.nim_severity,
                    "cvss": triage.nim_cvss,
                    "reasoning": triage.nim_reasoning,
                },
                "consensus_engine": {
                    "source": triage.consensus_source,
                    "severity": triage.ai_severity,
                    "cvss": triage.ai_cvss,
                    "summary": triage.ai_summary,
                },
                "ai_similarity": triage.ai_similarity,
                "triage_decision": triage.triage_decision,
                "triage_comment": triage.triage_comment,
                "review_status": triage.review_status,
            }
        bug_list.append(b)

    d["bugs"] = bug_list
    return d


@router.get("/{report_id}")
def get_report(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    include_technical = True
    active_invoice = None

    if current_user.user_type == UserType.RESEARCHER:
        researcher = _get_researcher(db, current_user)
        from app.models.collaborator import ReportCollaborator
        has_collab_access = db.query(ReportCollaborator).filter(
            ReportCollaborator.report_id == report.report_id,
            ReportCollaborator.researcher_id == researcher.researcher_id,
            ReportCollaborator.status == "ACCEPTED",
        ).first() is not None
        if report.researcher_id != researcher.researcher_id and not has_collab_access:
            raise HTTPException(403, "Access denied")

    if current_user.user_type == UserType.ORG_MEMBER:
        _assert_org_can_access_report(db, current_user, report)
        include_technical, active_invoice = _payment_unlock_state(db, report)

    result = _report_to_dict(report, include_technical)
    if current_user.user_type == UserType.ORG_MEMBER:
        result["payment_unlocked"] = include_technical
        result["invoice_id"] = bin_to_uuid(active_invoice.invoice_id) if active_invoice else None

    if not include_technical and current_user.user_type == UserType.ORG_MEMBER:
        bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
        result["preview_summary"] = _report_short_summary(db, report, bugs[0] if bugs else None)

    # Include bugs
    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
    bug_list = []
    for bug in bugs:
        b = {
            "bug_id": bin_to_uuid(bug.bug_id),
            "bug_title": bug.bug_title,
            "bug_type": bug.bug_type,
            "reported_severity": bug.reported_severity,
            "final_severity": bug.final_severity,
            "final_cvss_score": bug.final_cvss_score,
            "status": bug.status,
            "short_summary": _report_short_summary(db, report, bug),
        }
        if include_technical:
            b["bug_description"] = bug.bug_description
            b["bug_summary"] = bug.bug_summary
            b["asset_domain"] = bug.asset_domain
            b["vulnerable_parameter"] = bug.vulnerable_parameter
            b["affected_component"] = bug.affected_component
            b["reproduction_steps"] = bug.reproduction_steps
            b["poc_details"] = bug.poc_details
            b["impact"] = bug.impact
            b["recommendation"] = bug.recommendation
            b["asset_identifier"] = bug.asset_identifier
            b["cwe_type"] = bug.cwe_type
            b["endpoint_url"] = bug.endpoint_url
            b["final_bounty_amount"] = str(bug.final_bounty_amount) if bug.final_bounty_amount is not None else None
        bug_list.append(b)

    result["bugs"] = bug_list

    payout_invoice = db.query(Invoice).filter(
        Invoice.report_id == report.report_id,
        Invoice.status == InvoiceStatus.PAID,
    ).order_by(Invoice.paid_at.desc()).first()
    if payout_invoice:
        result["bounty_payout"] = {
            "invoice_id": bin_to_uuid(payout_invoice.invoice_id),
            "total_bounty_amount": str(payout_invoice.total_bounty_amount),
            "researcher_bounty_amount": str(payout_invoice.researcher_bounty_amount),
            "currency": payout_invoice.currency,
            "paid_at": payout_invoice.paid_at,
            "wallet_url": "/researcher/wallet",
        }
        payout_rows = db.query(Bounty_Payout).filter(
            Bounty_Payout.invoice_id == payout_invoice.invoice_id,
        ).all()
        result["bounty_payout"]["payouts"] = [
            {
                "bug_id": bin_to_uuid(p.bug_id),
                "researcher_amount": str(p.researcher_amount),
                "platform_fee": str(p.platform_fee),
                "currency": p.currency,
            }
            for p in payout_rows
        ]

    # Include PUBLIC triage comments for researchers (and everyone)
    if current_user.user_type == UserType.RESEARCHER:
        comments = db.query(Report_Comment).filter(
            Report_Comment.report_id == report.report_id,
            Report_Comment.audience == CommentAudience.PUBLIC,
        ).order_by(Report_Comment.created_at).all()
        result["comments"] = [
            {
                "comment_id": bin_to_uuid(c.comment_id),
                "comment_text": c.comment_text,
                "created_at": c.created_at,
            }
            for c in comments
        ]

    # Include triage info if available
    if current_user.user_type in [UserType.STAFF, UserType.ADMIN]:
        from app.models.triage import Triage
        triages = {}
        for bug in bugs:
            t = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
            if t:
                triages[bin_to_uuid(bug.bug_id)] = {
                    "ml_engine": {
                        "severity": t.ml_severity,
                        "confidence": t.ml_confidence,
                        "reasoning": t.ml_reasoning,
                    },
                    "nim_engine": {
                        "severity": t.nim_severity,
                        "cvss": t.nim_cvss,
                        "reasoning": t.nim_reasoning,
                    },
                    "consensus_engine": {
                        "source": t.consensus_source,
                        "severity": t.ai_severity,
                        "cvss": t.ai_cvss,
                        "summary": t.ai_summary,
                    },
                    "ai_similarity": t.ai_similarity,
                    "triage_decision": t.triage_decision,
                    "triage_comment": t.triage_comment,
                    "review_status": t.review_status,
                }
        result["triage"] = triages

        # Researcher profile for triage dashboard
        # Use pre-calculated fields where available to avoid COUNT on every request
        r_rec = db.query(ResearcherModel).filter(
            ResearcherModel.researcher_id == report.researcher_id
        ).first()
        if r_rec:
            r_user = db.query(User).filter(User.user_id == r_rec.user_id).first()
            total_sub = db.query(Vulnerability_Report).filter(
                Vulnerability_Report.researcher_id == report.researcher_id
            ).count()
            accepted_sub = db.query(Vulnerability_Report).filter(
                Vulnerability_Report.researcher_id == report.researcher_id,
                Vulnerability_Report.status.in_([ReportStatus.ACCEPTED, ReportStatus.RESOLVED]),
            ).count()
            # Check online status via Redis
            is_online = False
            try:
                redis_client = get_redis_client()
                is_online = redis_client.exists(f"user:online:{bin_to_uuid(r_user.user_id)}") == 1
            except Exception:
                pass

            result["researcher_profile"] = {
                "user_id":          bin_to_uuid(r_user.user_id) if r_user else None,
                "full_name":        r_user.full_name if r_user else "Unknown",
                "username":         r_user.username if r_user else "",
                "alias":            getattr(r_rec, "alias", "") or "",
                "reputation_score": float(r_rec.reputation_score or 0),
                "experience_level": str(r_rec.experience_level or "N/A"),
                "past_submissions": total_sub,
                "acceptance_rate":  round(accepted_sub / total_sub * 100, 1) if total_sub > 0 else 0,
                "mfa_enabled":      r_user.mfa_enabled if r_user else False,
                "is_online":        is_online,
            }

        # Include program bounty ranges for triage decision-making
        from app.models.program import Program_Reward_Config
        reward_cfg = db.query(Program_Reward_Config).filter(
            Program_Reward_Config.program_id == report.program_id
        ).first()
        if reward_cfg:
            result["program_reward_config"] = {
                "low_bounty_min":      float(reward_cfg.low_bounty_min or 0),
                "low_bounty_max":      float(reward_cfg.low_bounty_max or 0),
                "medium_bounty_min":   float(reward_cfg.medium_bounty_min or 0),
                "medium_bounty_max":   float(reward_cfg.medium_bounty_max or 0),
                "high_bounty_min":     float(reward_cfg.high_bounty_min or 0),
                "high_bounty_max":     float(reward_cfg.high_bounty_max or 0),
                "critical_bounty_min": float(reward_cfg.critical_bounty_min or 0),
                "critical_bounty_max": float(reward_cfg.critical_bounty_max or 0),
            }
        else:
            result["program_reward_config"] = None

    return result


@router.patch("/{report_id}")
def update_report(
    report_id: str,
    body: UpdateReportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can update reports")

    researcher = _get_researcher(db, current_user)
    raise_if_researcher_not_ready(db, current_user, researcher)

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")
    if report.researcher_id != researcher.researcher_id:
        raise HTTPException(403, "Access denied")
    if report.status not in [ReportStatus.NEEDS_INFO, ReportStatus.DRAFT]:
        raise HTTPException(400, f"Cannot edit report with status {report.status}")
    if report.is_locked:
        raise HTTPException(403, "Report is locked. Request edit permission from admin.")

    was_needs_info = report.status == ReportStatus.NEEDS_INFO
    is_submitting = not getattr(body, "is_draft", True) and report.status == ReportStatus.DRAFT
    program = db.query(Program).filter(Program.program_id == report.program_id).first()
    if is_submitting or was_needs_info:
        if not program or program.status != ProgramStatus.PUBLISHED:
            raise HTTPException(400, "Reports can only be submitted to published programs")
        raise_if_not_active_engagement(db, researcher.researcher_id, report.program_id)

    if body.title: report.title = body.title
    if body.overview: report.overview = body.overview

    # Handle bug updates for drafts
    if report.status == ReportStatus.DRAFT:
        if hasattr(body, "bugs") and body.bugs is not None:
            db.query(Bug).filter(Bug.report_id == report.report_id).delete()
            for bug_data in body.bugs:
                bug = Bug(
                    bug_id=generate_uuid_bin(),
                    report_id=report.report_id,
                    bug_title=bug_data.bug_title or f"{bug_data.bug_type or 'Unknown'} Bug",
                    bug_type=bug_data.bug_type or "OTHER",
                    bug_summary=bug_data.bug_summary,
                    bug_description=bug_data.bug_description,
                    asset_domain=bug_data.asset_domain,
                    affected_component=bug_data.affected_component,
                    vulnerable_parameter=bug_data.vulnerable_parameter,
                    reproduction_steps=bug_data.reproduction_steps,
                    poc_details=bug_data.poc_details,
                    impact=bug_data.impact,
                    recommendation=bug_data.recommendation,
                    reported_severity=bug_data.reported_severity,
                    cwe_type=bug_data.cwe_type,
                    endpoint_url=bug_data.endpoint_url,
                    asset_identifier=bug_data.asset_identifier,
                    status=BugStatus.NEW,
                )
                db.add(bug)
            report.total_bugs_submitted = len(body.bugs)

    if was_needs_info or is_submitting:
        bugs_to_validate = body.bugs
        if bugs_to_validate is None:
            existing_bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
            bugs_to_validate = [
                BugRequest(
                    bug_title=bug.bug_title,
                    bug_type=bug.bug_type,
                    bug_description=bug.bug_description,
                    asset_domain=bug.asset_domain,
                    endpoint_url=bug.endpoint_url,
                    asset_identifier=bug.asset_identifier,
                )
                for bug in existing_bugs
            ]
        validation_body = UpdateReportRequest(
            title=report.title,
            overview=report.overview,
            bugs=bugs_to_validate,
            is_draft=False,
        )
        _validate_submission_payload(db, program, validation_body)

        report.status = ReportStatus.SUBMITTED
        report.is_locked = True
        report.submitted_at = datetime.now(timezone.utc)
        report.latest_org_feedback = None

    report.updated_at = datetime.now(timezone.utc)
    db.commit()

    if was_needs_info or is_submitting:
        import logging
        _log = logging.getLogger(__name__)
        # Calculate quality score on every (re)submission
        try:
            _compute_and_save_quality_score(db, report)
        except Exception as e:
            _log.warning("Quality score calculation failed for report %s: %s", bin_to_uuid(report.report_id), e)
        try:
            from app.tasks.email_tasks import send_report_status_notification
            send_report_status_notification.delay(
                email=settings.TRIAGE_NOTIFICATION_EMAIL,
                report_title=report.title,
                new_status="SUBMITTED" if is_submitting else "RESUBMITTED",
                report_id=bin_to_uuid(report.report_id),
            )
            if is_submitting:
                from app.tasks.ai_tasks import analyze_report_ai
                analyze_report_ai.delay(bin_to_uuid(report.report_id), settings.DATABASE_URL)
        except Exception as e:
            _log.warning("Failed notification: %s", e)

    return {"message": "Report updated"}
@router.post("/{report_id}/attachments", status_code=201)
async def upload_attachment(
    report_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can upload attachments")

    researcher = _get_researcher(db, current_user)
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report or report.researcher_id != researcher.researcher_id:
        raise HTTPException(404, "Report not found or access denied")

    allowed_types = ["image/png", "image/jpeg", "image/gif", "application/pdf", "video/mp4"]
    if file.content_type not in allowed_types:
        raise HTTPException(400, f"File type not allowed. Allowed: png, jpeg, gif, pdf, mp4")

    contents = await file.read()
    max_size = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(contents) > max_size:
        raise HTTPException(400, f"File too large. Max {settings.MAX_UPLOAD_SIZE_MB} MB")

    upload_dir = os.path.join(settings.UPLOAD_DIR, "attachments", report_id)
    os.makedirs(upload_dir, exist_ok=True)
    file_id = bin_to_uuid(generate_uuid_bin())
    ext = file.filename.rsplit(".", 1)[-1] if "." in file.filename else "bin"
    file_path = os.path.join(upload_dir, f"{file_id}.{ext}")

    with open(file_path, "wb") as f:
        f.write(contents)

    att = Attachment(
        attachment_id=generate_uuid_bin(),
        report_id=report.report_id,
        file_name=file.filename,
        file_path=file_path,
        file_size=len(contents),
        file_type=file.content_type,
    )
    db.add(att)
    db.commit()

    return {"message": "Attachment uploaded", "attachment_id": bin_to_uuid(att.attachment_id)}


@router.get("/{report_id}/attachments/{attachment_id}")
def get_attachment(
    report_id: str,
    attachment_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    att = db.query(Attachment).filter(Attachment.attachment_id == uuid_to_bin(attachment_id)).first()
    if not att:
        raise HTTPException(404, "Attachment not found")
    report = db.query(Vulnerability_Report).filter(Vulnerability_Report.report_id == att.report_id).first()
    if not report or bin_to_uuid(report.report_id) != report_id:
        raise HTTPException(404, "Report not found")

    if current_user.user_type == UserType.RESEARCHER:
        researcher = _get_researcher(db, current_user)
        if report.researcher_id != researcher.researcher_id:
            raise HTTPException(403, "Access denied")
    elif current_user.user_type == UserType.ORG_MEMBER:
        _assert_org_can_access_report(db, current_user, report)
        include_technical, _ = _payment_unlock_state(db, report)
        if not include_technical:
            raise HTTPException(402, "Invoice funding required before attachments can be viewed")
    # In production, return a signed URL. For now, return file path info.
    return {
        "attachment_id": attachment_id,
        "file_name": att.file_name,
        "file_type": att.file_type,
        "file_size": att.file_size,
        "uploaded_at": att.uploaded_at,
        "download_url": f"/static/attachments/{report_id}/{att.file_name}",
    }


@router.patch("/{report_id}/org-review")
def org_review_report(
    report_id: str,
    body: OrgReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Organization accepts or rejects a triaged (ACCEPTED) report."""
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only organization members can review reports")

    if body.decision not in ("ACCEPT", "REJECT"):
        raise HTTPException(400, "decision must be 'ACCEPT' or 'REJECT'")

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    if report.status != ReportStatus.ACCEPTED:
        raise HTTPException(400, f"Report must be in ACCEPTED status for org review (current: {report.status.value})")

    _assert_org_can_access_report(db, current_user, report)

    invoice = get_latest_report_invoice(db, report)
    payment = get_invoice_payment(db, invoice)
    if not invoice or not payment or payment.status not in [PaymentStatus.HELD, PaymentStatus.COMPLETED]:
        raise HTTPException(402, "Invoice funding required before reviewing findings")

    if body.decision == "ACCEPT":
        prepared = prepare_report_bounty_invoice(db, report)
        latest_invoice = prepared.invoice
        latest_payment = get_invoice_payment(db, latest_invoice)
        if not latest_invoice or latest_invoice.invoice_id != invoice.invoice_id:
            raise HTTPException(409, "Bounty amount changed after re-triage. Review and fund the updated invoice before confirming.")
        if not latest_payment or latest_payment.status not in [PaymentStatus.HELD, PaymentStatus.COMPLETED]:
            raise HTTPException(409, "The latest invoice must be funded before confirmation")
        try:
            release_report_bounty_payout(db, report, invoice=latest_invoice)
        except ValueError as exc:
            raise HTTPException(409, str(exc)) from exc
    else:
        if not body.rejection_reason or not body.rejection_reason.strip():
            raise HTTPException(400, "rejection_reason is required when disputing a report")
        report.latest_org_feedback = body.rejection_reason.strip()
        from app.models.review import Dispute, DisputeStatus
        dispute = Dispute(
            dispute_id=generate_uuid_bin(),
            created_by_user_id=current_user.user_id,
            report_id=report.report_id,
            reason=report.latest_org_feedback,
            status=DisputeStatus.PENDING,
        )
        db.add(dispute)
        triage_service.reset_report_for_retriage(db, report)

    report.updated_at = datetime.now(timezone.utc)
    db.commit()

    # B4 — MLOps: queue training data for all finalized bugs on RESOLVED
    if body.decision == "ACCEPT":
        try:
            from app.tasks.finance_tasks import append_to_ml_training
            from app.config import settings
            from app.models.report import Bug as BugModel
            bugs_for_training = db.query(BugModel).filter(
                BugModel.report_id == report.report_id
            ).all()
            for _bug in bugs_for_training:
                if _bug.final_severity and not getattr(_bug, 'contributed_to_training', False):
                    append_to_ml_training.apply_async(
                        args=[bin_to_uuid(_bug.bug_id), settings.DATABASE_URL],
                        queue="ml_ops",
                    )
        except Exception as _e:
            pass  # non-critical — do not block org review response

    # Notify researcher and org
    import logging
    _log = logging.getLogger(__name__)
    try:
        from app.tasks.email_tasks import send_report_status_notification
        from app.models.user import Researcher as ResearcherModel
        researcher = db.query(ResearcherModel).filter(
            ResearcherModel.researcher_id == report.researcher_id
        ).first()
        if researcher:
            r_user = db.query(User).filter(User.user_id == researcher.user_id).first()
            if r_user:
                send_report_status_notification.delay(
                    email=r_user.email,
                    report_title=report.title,
                    new_status=report.status.value,
                    report_id=bin_to_uuid(report.report_id),
                )
    except Exception as e:
        _log.warning("Failed to dispatch org-review notification: %s", e)

    write_audit(db, action=f"ORG_{body.decision}_REPORT", user_id=bin_to_uuid(current_user.user_id),
                target_entity="vulnerability_report", target_entity_id=report_id,
                new_payload={"decision": body.decision, "rejection_reason": body.rejection_reason})
    db.commit()

    return {"message": f"Report {body.decision.lower()}ed"}


@router.post("/{report_id}/request-edit", status_code=201)
def request_edit_permission(
    report_id: str,
    body: EditPermissionRequestBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can request edit permission")

    researcher = _get_researcher(db, current_user)
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")
    if report.researcher_id != researcher.researcher_id:
        raise HTTPException(403, "Access denied")
    if not report.is_locked:
        raise HTTPException(400, "Report is not locked — you can already edit it")

    from app.models.triage import EditPermissionRequest, EditPermissionStatus
    existing = db.query(EditPermissionRequest).filter(
        EditPermissionRequest.report_id == report.report_id,
        EditPermissionRequest.researcher_id == researcher.researcher_id,
        EditPermissionRequest.status == EditPermissionStatus.PENDING,
    ).first()
    if existing:
        raise HTTPException(409, "You already have a pending edit permission request for this report")

    req = EditPermissionRequest(
        request_id=generate_uuid_bin(),
        report_id=report.report_id,
        researcher_id=researcher.researcher_id,
        reason=body.reason,
        status=EditPermissionStatus.PENDING,
    )
    db.add(req)
    db.commit()

    write_audit(db, "EDIT_PERMISSION_REQUESTED", str(bin_to_uuid(current_user.user_id)),
                "vulnerability_report", report_id,
                new_payload={"reason": body.reason})
    db.commit()
    return {"message": "Edit permission request submitted"}


# ── Researcher ↔ Triage Messaging ─────────────────────────────────────────────

class ResearcherMessageRequest(BaseModel):
    content: str


@router.get("/{report_id}/messages")
def get_researcher_messages(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Researcher retrieves the triage message thread for their report."""
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")

    researcher = _get_researcher(db, current_user)
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")
    if report.researcher_id != researcher.researcher_id:
        raise HTTPException(403, "Access denied")

    from app.models.triage import TriageMessage
    messages = (
        db.query(TriageMessage)
        .filter(TriageMessage.report_id == uuid_to_bin(report_id))
        .order_by(TriageMessage.created_at.asc())
        .all()
    )

    # Mark triage messages as read since researcher is viewing
    unread = [m for m in messages if m.is_from_triage and not m.is_read]
    for m in unread:
        m.is_read = True
    if unread:
        db.commit()

    result = []
    for m in messages:
        sender = db.query(User).filter(User.user_id == m.sender_id).first()
        result.append({
            "message_id":     bin_to_uuid(m.message_id),
            "sender_id":      bin_to_uuid(m.sender_id),
            "sender_name":    sender.full_name if sender else ("Triage Team" if m.is_from_triage else current_user.full_name),
            "content":        m.content,
            "is_from_triage": m.is_from_triage,
            "is_read":        m.is_read,
            "created_at":     m.created_at.isoformat() if m.created_at else None,
        })
    return result


@router.post("/{report_id}/messages", status_code=201)
def send_researcher_message(
    report_id: str,
    body: ResearcherMessageRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Researcher sends a reply in the triage message thread."""
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")

    if not body.content.strip():
        raise HTTPException(400, "Message content cannot be empty")

    researcher = _get_researcher(db, current_user)
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")
    if report.researcher_id != researcher.researcher_id:
        raise HTTPException(403, "Access denied")

    from app.models.triage import TriageMessage
    from app.models.user import Staff
    from app.models.notification import Notification, NotificationType
    import logging
    import re
    import json
    import redis
    _log = logging.getLogger(__name__)

    msg = TriageMessage(
        report_id=report.report_id,
        sender_id=current_user.user_id,
        content=body.content.strip(),
        is_from_triage=False,
        is_read=False,
    )
    db.add(msg)
    db.flush()

    # Notify the assigned triage staff member
    try:
        if report.assigned_staff_id:
            staff = db.query(Staff).filter(Staff.staff_id == report.assigned_staff_id).first()
            if staff:
                staff_user = db.query(User).filter(User.user_id == staff.user_id).first()
                if staff_user:
                    db.add(Notification(
                        user_id=staff_user.user_id,
                        title="Researcher replied to your message",
                        message=f"{current_user.full_name} replied on '{report.title[:50]}'.",
                        notification_type=NotificationType.MESSAGE,
                    ))
    except Exception as e:
        _log.warning("Failed to create staff notification: %s", e)

    # @mention parsing
    try:
        mentions = set(re.findall(r"@([a-zA-Z0-9_.-]+)", body.content))
        for m_username in mentions:
            m_user = db.query(User).filter(User.username == m_username).first()
            if m_user and m_user.user_id != current_user.user_id:
                db.add(Notification(
                    user_id=m_user.user_id,
                    title="You were mentioned",
                    message=f"{current_user.username} mentioned you in report '{report.title[:30]}'.",
                    notification_type=NotificationType.MESSAGE,
                ))
    except Exception as e:
        _log.warning("Failed to parse mentions: %s", e)

    db.commit()

    # Publish to Redis SSE stream via background task
    def publish_sse():
        try:
            r = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)
            payload = {
                "message_id": bin_to_uuid(msg.message_id),
                "sender_id": bin_to_uuid(msg.sender_id),
                "sender_name": current_user.full_name,
                "content": msg.content,
                "is_from_triage": msg.is_from_triage,
                "is_read": msg.is_read,
                "created_at": msg.created_at.isoformat() if msg.created_at else None,
            }
            r.publish(f"comments:{report_id}", json.dumps(payload))
            r.close()
        except Exception as e:
            _log.warning("Redis SSE publish failed: %s", e)

    background_tasks.add_task(publish_sse)
    return {
        "message_id": bin_to_uuid(msg.message_id),
        "created_at": msg.created_at.isoformat(),
        "message": "Reply sent",
    }

# ── B2: Disclosure Policy Workflow ───────────────────────────────────────────

@router.post("/{report_id}/request-disclosure")
def request_disclosure(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Researcher requests public disclosure of a RESOLVED report."""
    from datetime import timedelta
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")
    if report.status != ReportStatus.RESOLVED:
        raise HTTPException(400, "Disclosure can only be requested for RESOLVED reports")

    researcher = db.query(ResearcherModel).filter(ResearcherModel.user_id == current_user.user_id).first()
    if not researcher or researcher.researcher_id != report.researcher_id:
        raise HTTPException(403, "Only the report author can request disclosure")
    if report.disclosure_requested_at:
        raise HTTPException(400, "Disclosure already requested")

    report.disclosure_requested_at = datetime.now(timezone.utc)
    report.disclosure_deadline = datetime.now(timezone.utc) + timedelta(days=90)
    db.commit()
    return {"message": "Disclosure requested", "deadline": report.disclosure_deadline.isoformat()}


@router.post("/{report_id}/approve-disclosure")
def approve_disclosure(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Org approves early disclosure."""
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Organization members only")
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")
    if not report.disclosure_requested_at:
        raise HTTPException(400, "No disclosure request pending")
    report.disclosure_approved_at = datetime.now(timezone.utc)
    report.is_publicly_disclosed = True
    db.commit()
    return {"message": "Disclosure approved", "disclosed": True}


@router.post("/{report_id}/deny-disclosure")
def deny_disclosure(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Org denies disclosure request."""
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Organization members only")
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")
    report.disclosure_requested_at = None
    report.disclosure_deadline = None
    db.commit()
    return {"message": "Disclosure denied"}


# ── B5: Duplicate Detection ───────────────────────────────────────────────────

@router.get("/{report_id}/similar")
def get_similar_reports(
    report_id: str,
    _auth: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return similar bugs for a given report (top 3), via triage similarity data."""
    from app.models.triage import Triage, Similar_Bug

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    # Collect all bugs in this report, then look up their triage similarity entries
    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
    similar_entries = []
    for bug in bugs:
        triage = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
        if triage:
            entries = (
                db.query(Similar_Bug)
                .filter(Similar_Bug.triage_id == triage.triage_id)
                .order_by(Similar_Bug.similarity_score.desc())
                .limit(3)
                .all()
            )
            similar_entries.extend(entries)

    # De-duplicate by similar_bug_id, keep highest score
    seen = {}
    for s in similar_entries:
        key = s.similar_bug_id
        if key not in seen or s.similarity_score > seen[key].similarity_score:
            seen[key] = s

    # Sort and take top 3
    top = sorted(seen.values(), key=lambda x: x.similarity_score, reverse=True)[:3]

    result = []
    for s in top:
        try:
            sim_bug = db.query(Bug).filter(Bug.bug_id == s.similar_bug_id).first()
            if sim_bug:
                sim_report = db.query(Vulnerability_Report).filter(
                    Vulnerability_Report.report_id == sim_bug.report_id
                ).first()
                if sim_report:
                    result.append({
                        "report_id": bin_to_uuid(sim_report.report_id),
                        "title": sim_report.title,
                        "status": sim_report.status.value if sim_report.status else None,
                        "bug_title": sim_bug.bug_title,
                        "similarity_score": round(float(s.similarity_score or 0), 2),
                    })
        except Exception:
            pass

    return {"similar_reports": result, "count": len(result)}


@router.get("/{report_id}/export/pdf")
def export_report_pdf(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export a vulnerability report as PDF.

    Accessible to: the submitting researcher, any active org member whose
    program the report belongs to, and staff/admin.
    """
    import jinja2
    from fastapi.responses import Response
    from app.models.triage import Triage

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    # --- authorisation ---
    is_reporter = False
    if current_user.user_type == UserType.RESEARCHER:
        researcher = db.query(ResearcherModel).filter(
            ResearcherModel.user_id == current_user.user_id
        ).first()
        if researcher and researcher.researcher_id == report.researcher_id:
            is_reporter = True

    is_org = False
    if current_user.user_type == UserType.ORG_MEMBER:
        from app.models.org import Organization_Member
        prog = db.query(Program).filter(Program.program_id == report.program_id).first()
        if prog:
            member = db.query(Organization_Member).filter(
                Organization_Member.organization_id == prog.organization_id,
                Organization_Member.user_id == current_user.user_id,
                Organization_Member.is_active == True,
            ).first()
            is_org = bool(member)

    is_staff_or_admin = current_user.user_type in [UserType.STAFF, UserType.ADMIN]

    if not (is_reporter or is_org or is_staff_or_admin):
        raise HTTPException(403, "Access denied")

    # --- gather data ---
    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()

    researcher_user = None
    researcher_rec = db.query(ResearcherModel).filter(
        ResearcherModel.researcher_id == report.researcher_id
    ).first()
    if researcher_rec:
        researcher_user = db.query(User).filter(
            User.user_id == researcher_rec.user_id
        ).first()

    program = db.query(Program).filter(Program.program_id == report.program_id).first()

    # Build per-bug triage decisions and enriched bug list
    from app.models.report import Attachment
    triage_decisions = []
    bugs_enriched = []
    for bug in bugs:
        t = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
        if t and t.triage_decision:
            triage_decisions.append({
                "bug_title": bug.bug_title or bin_to_uuid(bug.bug_id),
                "decision": t.triage_decision.value,
                "reviewed_at": t.reviewed_at.strftime("%Y-%m-%d") if t.reviewed_at else "—",
                "comment": t.triage_comment,
            })
        bugs_enriched.append({"bug": bug, "triage": t})

    attachments = db.query(Attachment).filter(Attachment.report_id == report.report_id).all()

    # Load and base64-encode the Cypher logo for embedded PDF rendering
    logo_data_uri = None
    try:
        import base64
        from PIL import Image
        from io import BytesIO
        backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
        project_root = os.path.dirname(backend_dir)
        logo_path = os.path.join(project_root, "cypher-frontend", "public", "cypher-logo.png")
        if os.path.exists(logo_path):
            with Image.open(logo_path) as img:
                img = img.convert("RGBA")
                img = img.resize((200, 200), Image.LANCZOS)
                buf = BytesIO()
                img.save(buf, format="PNG")
                logo_b64 = base64.b64encode(buf.getvalue()).decode("utf-8")
                logo_data_uri = f"data:image/png;base64,{logo_b64}"
    except Exception:
        logo_data_uri = None

    # --- render template ---
    template_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "templates")
    env = jinja2.Environment(
        loader=jinja2.FileSystemLoader(template_dir),
        autoescape=True,
    )
    template = env.get_template("report_pdf.html")

    html = template.render(
        report=report,
        report_id_str=report_id,
        bugs=bugs,
        bugs_enriched=bugs_enriched,
        researcher_username=(researcher_user.username if researcher_user else "Anonymous"),
        program_name=program.title if program else "N/A",
        triage_decisions=triage_decisions,
        attachments=attachments,
        logo_data_uri=logo_data_uri,
        export_date=datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
    )

    try:
        import weasyprint
        pdf = weasyprint.HTML(string=html).write_pdf()
        return Response(
            content=pdf,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="report-{report_id[:8]}.pdf"'
            },
        )
    except Exception:
        # Fallback 1: PyMuPDF (fitz) — already in requirements.txt, works on Windows without native GTK libs
        try:
            import fitz
            import io
            import re

            # Strip @page CSS blocks to prevent console warnings
            def strip_page_rules(html_str):
                while "@page" in html_str.lower():
                    try:
                        idx = html_str.lower().index("@page")
                        brace_count = 0
                        start_brace = -1
                        end_brace = -1
                        for i in range(idx, len(html_str)):
                            if html_str[i] == '{':
                                if brace_count == 0:
                                    start_brace = i
                                brace_count += 1
                            elif html_str[i] == '}':
                                brace_count -= 1
                                if brace_count == 0:
                                    end_brace = i
                                    break
                        if start_brace != -1 and end_brace != -1:
                            html_str = html_str[:idx] + html_str[end_brace+1:]
                        else:
                            break
                    except ValueError:
                        break
                return html_str

            sanitized_html = strip_page_rules(html)

            # Extract head (styles) to prepend to each part
            head_content = ""
            head_match = re.search(r"<head>.*?</head>", sanitized_html, re.DOTALL | re.IGNORECASE)
            if head_match:
                head_content = head_match.group(0)

            # Split HTML by the page break delimiter
            parts = sanitized_html.split("<!-- pagebreak -->")

            # Generate PDF with dynamic page routing using Story and DocumentWriter
            pdf_stream = io.BytesIO()
            writer = fitz.DocumentWriter(pdf_stream)
            mediabox = fitz.paper_rect("A4")
            where = mediabox + (36, 36, -36, -36)  # margins: 36pt (0.5 in)

            for i, part in enumerate(parts):
                # Ensure each part is a valid HTML document with the styles prepended
                if i > 0:
                    part_html = f"<!DOCTYPE html><html>{head_content}<body>{part}</body></html>"
                else:
                    part_html = part + "</body></html>"
                
                story = fitz.Story(html=part_html)
                more = True
                while more:
                    device = writer.begin_page(mediabox)
                    more, _ = story.place(where)
                    story.draw(device)
                    writer.end_page()
            writer.close()
            pdf_bytes = pdf_stream.getvalue()

            # Draw cover page background color in post-processing in-memory
            try:
                doc = fitz.open(stream=pdf_bytes, filetype="pdf")
                if len(doc) > 0:
                    page = doc[0]
                    r, g, b = 15/255, 23/255, 42/255
                    page.draw_rect(page.rect, color=(r, g, b), fill=(r, g, b), overlay=False)
                    pdf_bytes = doc.write()
                doc.close()
            except Exception:
                pass

            return Response(
                content=pdf_bytes,
                media_type="application/pdf",
                headers={
                    "Content-Disposition": f'attachment; filename="report-{report_id[:8]}.pdf"'
                },
            )
        except Exception as e:
            # Fallback 2: HTML (last resort)
            from fastapi.responses import HTMLResponse
            return HTMLResponse(
                content=html,
                headers={"Content-Disposition": f'attachment; filename="report-{report_id[:8]}.html"'},
            )


@router.delete("/{report_id}")
def delete_report(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can delete reports")

    researcher = _get_researcher(db, current_user)
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    
    if not report:
        raise HTTPException(404, "Report not found")
    if report.researcher_id != researcher.researcher_id:
        raise HTTPException(403, "Access denied")
    if report.status != ReportStatus.DRAFT:
        raise HTTPException(400, "Only drafts can be deleted")

    db.query(Bug).filter(Bug.report_id == report.report_id).delete()
    db.query(Attachment).filter(Attachment.report_id == report.report_id).delete()
    db.delete(report)
    db.commit()
    return {"message": "Draft deleted successfully"}


@router.post("/check-duplicate")
def check_duplicate(
    body: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Search for similar bugs before submission to prevent duplicates.
    Expects: { "title": "...", "program_id": "..." }
    """
    program_id_str = body.get("program_id")
    title = body.get("title", "")
    
    if not program_id_str or len(title) < 5:
        return []

    program_id = uuid_to_bin(program_id_str)
    
    # Heuristic: split title into words, take longest 3, and search
    words = sorted([w for w in re.split(r'\W+', title) if len(w) > 3], key=len, reverse=True)[:3]
    if not words:
        return []

    from sqlalchemy import or_
    filters = [Bug.bug_title.ilike(f"%{w}%") for w in words]
    
    results = (
        db.query(Bug)
        .join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id)
        .filter(
            Vulnerability_Report.program_id == program_id,
            Vulnerability_Report.status != ReportStatus.DRAFT,
            or_(*filters)
        )
        .limit(3)
        .all()
    )
    
    return [
        {
            "bug_id": str(bin_to_uuid(b.bug_id)),
            "bug_title": b.bug_title,
            "status": b.status.value if hasattr(b.status, 'value') else b.status,
            "submitted_at": b.report.submitted_at.isoformat() if b.report and b.report.submitted_at else None
        }
        for b in results
    ]


def _compute_and_save_quality_score(db: Session, report: Vulnerability_Report) -> dict:
    """
    Shared helper: compute quality score and persist it on the report object.
    Call after any report submission or retrigger.
    """
    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
    attachments = db.query(Attachment).filter(Attachment.report_id == report.report_id).all()

    # Reproducibility (0-100): steps + PoC + clear target fields
    reproducibility = 0
    if bugs:
        has_steps = any((b.reproduction_steps or "").strip() for b in bugs)
        has_poc = any((b.poc_details or "").strip() for b in bugs)
        has_target = any((b.endpoint_url or "").strip() or (b.asset_identifier or "").strip() for b in bugs)
        if has_steps:
            reproducibility += 40
        if has_poc:
            reproducibility += 40
        if has_target:
            reproducibility += 20

    # Evidence (0-100): attachments + technical depth signals
    evidence = 0
    if attachments:
        evidence += min(len(attachments) * 25, 75)
    if bugs:
        avg_desc_len = sum(len(b.bug_description or "") for b in bugs) / len(bugs)
        if avg_desc_len > 300:
            evidence += 25
        elif avg_desc_len > 120:
            evidence += 15
        elif avg_desc_len > 60:
            evidence += 10
    evidence = min(evidence, 100)

    # Clarity (0-100): title / overview / bug titles completeness
    clarity = 0
    if report.title and len(report.title.strip()) >= 10:
        clarity += 35
    if report.overview:
        ov_len = len(report.overview.strip())
        if ov_len > 180:
            clarity += 45
        elif ov_len > 80:
            clarity += 35
        elif ov_len > 20:
            clarity += 20
    if bugs and all((b.bug_title or "").strip() for b in bugs):
        clarity += 20
    clarity = min(clarity, 100)

    score = int(round((reproducibility + evidence + clarity) / 3))

    report.quality_score_reproducibility = reproducibility
    report.quality_score_evidence = evidence
    report.quality_score_clarity = clarity
    report.quality_score_overall = score
    db.commit()

    return {
        "quality_score_overall": score,
        "quality_score_reproducibility": reproducibility,
        "quality_score_evidence": evidence,
        "quality_score_clarity": clarity,
    }


@router.post("/{report_id}/calculate-quality")
def calculate_report_quality(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Manually re-evaluate report quality based on structure, depth, and clarity.
    Returns a score from 0-100.
    """
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    scores = _compute_and_save_quality_score(db, report)
    return {
        "report_id": report_id,
        "quality_score": scores["quality_score_overall"],
        **scores,
    }
