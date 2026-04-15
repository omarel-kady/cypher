from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType
from app.models.report import Vulnerability_Report, Bug, ReportStatus, BugStatus, Severity
from app.models.triage import Triage, Similar_Bug, TriageDecision, TriageReviewStatus, CypherAIVerification, AIVerificationStatus
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.models.user import Researcher as ResearcherModel
from app.models.org import Organization_Member
import logging

_log = logging.getLogger(__name__)

router = APIRouter(prefix="/triage", tags=["Triage"])


class TriageReviewRequest(BaseModel):
    action: TriageDecision
    comment: Optional[str] = None
    triage_team_id: Optional[str] = None


class SetSeverityRequest(BaseModel):
    final_severity: Severity
    final_cvss_score: float
    bug_id: str


def _require_triage_or_admin(user: User):
    if user.user_type not in [UserType.STAFF, UserType.ADMIN]:
        raise HTTPException(403, "Triage staff or admin only")


def _notify_report_status(db: Session, report: "Vulnerability_Report", new_status: str):
    """Fire email notifications to researcher and org owner on report status change."""
    try:
        from app.tasks.email_tasks import send_report_status_notification

        # Researcher email
        researcher = db.query(ResearcherModel).filter(
            ResearcherModel.researcher_id == report.researcher_id
        ).first()
        if researcher:
            researcher_user = db.query(User).filter(User.user_id == researcher.user_id).first()
            if researcher_user:
                send_report_status_notification.delay(
                    email=researcher_user.email,
                    report_title=report.title,
                    new_status=new_status,
                )

        # Org owner email
        from app.models.program import Program
        program = db.query(Program).filter(Program.program_id == report.program_id).first()
        if program:
            owner_member = db.query(Organization_Member).filter(
                Organization_Member.organization_id == program.organization_id,
                Organization_Member.is_owner == True,
                Organization_Member.is_active == True,
            ).first()
            if owner_member:
                org_owner = db.query(User).filter(User.user_id == owner_member.user_id).first()
                if org_owner:
                    send_report_status_notification.delay(
                        email=org_owner.email,
                        report_title=report.title,
                        new_status=new_status,
                    )
    except Exception as e:
        _log.warning("Failed to dispatch report status notifications: %s", e)


@router.get("/queue")
def get_triage_queue(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_triage_or_admin(current_user)

    query = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.status.in_([ReportStatus.SUBMITTED, ReportStatus.IN_REVIEW, ReportStatus.NEEDS_INFO])
    )
    total = query.count()
    reports = query.offset((page - 1) * page_size).limit(page_size).all()

    result = []
    for r in reports:
        bugs = db.query(Bug).filter(Bug.report_id == r.report_id).all()
        ai_flags = []
        for bug in bugs:
            t = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
            if t and t.ai_similarity and t.ai_similarity > 0.8:
                ai_flags.append({"bug_id": bin_to_uuid(bug.bug_id), "ai_similarity": t.ai_similarity})

        claimed_severity = bugs[0].reported_severity.value if bugs and bugs[0].reported_severity else None
        result.append({
            "report_id": bin_to_uuid(r.report_id),
            "title": r.title,
            "status": r.status,
            "submitted_at": r.submitted_at,
            "created_at": r.submitted_at,
            "total_bugs": r.total_bugs_submitted,
            "claimed_severity": claimed_severity,
            "ai_flags": ai_flags,
        })

    return {"items": result, "total": total, "page": page, "page_size": page_size,
            "pages": (total + page_size - 1) // page_size}


@router.post("/{report_id}/review")
def review_report(
    report_id: str,
    body: TriageReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_triage_or_admin(current_user)

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    # Idempotency: reject re-review of already-decided reports
    terminal_statuses = [ReportStatus.ACCEPTED, ReportStatus.REJECTED, ReportStatus.RESOLVED]
    if report.status in terminal_statuses:
        raise HTTPException(409, f"Report is already in terminal status: {report.status.value}")

    # State transition
    if body.action == TriageDecision.ACCEPTED:
        report.status = ReportStatus.ACCEPTED
        # Update all NEW bugs to CONFIRMED
        db.query(Bug).filter(Bug.report_id == report.report_id, Bug.status == BugStatus.NEW).update(
            {"status": BugStatus.CONFIRMED}
        )
    elif body.action == TriageDecision.REJECTED:
        report.status = ReportStatus.REJECTED
        db.query(Bug).filter(Bug.report_id == report.report_id).update({"status": BugStatus.WONT_FIX})
    elif body.action == TriageDecision.NEEDS_INFO:
        report.status = ReportStatus.NEEDS_INFO
    elif body.action == TriageDecision.DUPLICATE:
        report.status = ReportStatus.REJECTED
        db.query(Bug).filter(Bug.report_id == report.report_id).update({"status": BugStatus.DUPLICATE})

    report.updated_at = datetime.now(timezone.utc)

    # Update triage records
    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
    for bug in bugs:
        t = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
        if t:
            t.triage_decision = body.action
            t.triage_comment = body.comment
            t.review_status = TriageReviewStatus.COMPLETED
            t.reviewed_at = datetime.now(timezone.utc)

    db.commit()

    _notify_report_status(db, report, report.status.value)

    write_audit(db, action=f"TRIAGE_{body.action.value}", user_id=bin_to_uuid(current_user.user_id),
                target_entity="vulnerability_report", target_entity_id=report_id,
                new_payload={"action": body.action, "comment": body.comment})
    db.commit()
    return {"message": f"Report {body.action.value.lower()}"}


@router.post("/{report_id}/set-severity")
def set_severity(
    report_id: str,
    body: SetSeverityRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_triage_or_admin(current_user)

    if body.final_cvss_score < 0.0 or body.final_cvss_score > 10.0:
        raise HTTPException(400, "CVSS score must be between 0.0 and 10.0")

    bug = db.query(Bug).filter(Bug.bug_id == uuid_to_bin(body.bug_id)).first()
    if not bug:
        raise HTTPException(404, "Bug not found")

    bug.final_severity = body.final_severity
    bug.final_cvss_score = str(body.final_cvss_score)
    bug.finalized_at = datetime.now(timezone.utc)
    db.commit()

    # B4 — MLOps: queue training data append for finalized bugs
    if bug.final_severity and not getattr(bug, 'contributed_to_training', False):
        try:
            from app.tasks.finance_tasks import append_to_ml_training
            from app.config import settings
            append_to_ml_training.apply_async(
                args=[bin_to_uuid(bug.bug_id), settings.DATABASE_URL],
                queue="ml_ops",
            )
        except Exception as e:
            _log.warning(f"[B4] Failed to queue ML training for bug {bin_to_uuid(bug.bug_id)}: {e}")

    return {"message": "Severity and CVSS score set"}


@router.get("/{report_id}/similar")
def get_similar_bugs(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_triage_or_admin(current_user)

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
    result = []
    for bug in bugs:
        t = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
        if t:
            similar = db.query(Similar_Bug).filter(Similar_Bug.triage_id == t.triage_id).all()
            result.append({
                "bug_id": bin_to_uuid(bug.bug_id),
                "bug_title": bug.bug_title,
                "ai_similarity": t.ai_similarity,
                "ai_summary": t.ai_summary,
                "similar_bugs": [
                    {"similar_bug_id": bin_to_uuid(s.similar_bug_id), "score": s.similarity_score}
                    for s in similar
                ],
            })
    return result


@router.get("/bugs/{bug_id}/ai-verification")
def get_ai_verification_for_bug(
    bug_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the most recent AI verification record for a bug."""
    _require_triage_or_admin(current_user)
    from app.services.cypher_ai_service import get_verification_for_bug
    record = get_verification_for_bug(db, bug_id)
    if not record:
        from fastapi import HTTPException
        raise HTTPException(404, "No AI verification found for this bug")
    return {
        "verification_id": bin_to_uuid(record.verification_id),
        "bug_id": bin_to_uuid(record.bug_id),
        "status": record.status.value,
        "result": record.result.value if record.result else None,
        "result_response_snippet": record.result_response_snippet,
        "error_message": record.error_message,
        "created_at": record.created_at.isoformat() if record.created_at else None,
        "completed_at": record.completed_at.isoformat() if record.completed_at else None,
    }


class DeployAiVerifyRequest(BaseModel):
    bug_id: str


@router.post("/{report_id}/deploy-ai-verify")
def deploy_ai_verify(
    report_id: str,
    body: DeployAiVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Request admin-gated AI verification for a specific bug."""
    _require_triage_or_admin(current_user)

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    bug = db.query(Bug).filter(Bug.bug_id == uuid_to_bin(body.bug_id)).first()
    if not bug:
        raise HTTPException(404, "Bug not found")

    if not getattr(bug, 'endpoint_url', None):
        raise HTTPException(400, "Bug has no endpoint_url — cannot deploy AI verifier")

    # Check for existing pending/running verification
    existing = db.query(CypherAIVerification).filter(
        CypherAIVerification.bug_id == uuid_to_bin(body.bug_id),
        CypherAIVerification.status.in_([
            AIVerificationStatus.PENDING_ADMIN_APPROVAL,
            AIVerificationStatus.APPROVED,
            AIVerificationStatus.RUNNING,
        ])
    ).first()
    if existing:
        raise HTTPException(409, "A verification is already pending or running for this bug")

    from app.services.cypher_ai_service import create_verification_request
    record = create_verification_request(db, body.bug_id, bin_to_uuid(current_user.user_id))

    write_audit(
        db, action="AI_VERIFY_REQUESTED",
        user_id=bin_to_uuid(current_user.user_id),
        target_entity="cypher_ai_verification",
        target_entity_id=bin_to_uuid(record.verification_id),
        new_payload={"bug_id": body.bug_id, "report_id": report_id},
    )
    db.commit()

    return {
        "verification_id": bin_to_uuid(record.verification_id),
        "status": record.status.value,
        "message": "AI verification request submitted — pending admin approval",
    }
