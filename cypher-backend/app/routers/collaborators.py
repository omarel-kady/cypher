"""D1: Collaborative Report Endpoints — invite, accept, decline, bounty split."""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType, Researcher
from app.models.report import Vulnerability_Report
from app.models.collaborator import ReportCollaborator, CollaboratorStatus
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid

router = APIRouter(prefix="/reports", tags=["Collaborators"])


def _get_researcher_for_user(db: Session, user: User) -> Researcher:
    if user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Researchers only")
    r = db.query(Researcher).filter(Researcher.user_id == user.user_id).first()
    if not r:
        raise HTTPException(404, "Researcher profile not found")
    return r


def _get_report_or_404(db: Session, report_id: str) -> Vulnerability_Report:
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")
    return report


class InviteCollaboratorRequest(BaseModel):
    researcher_id: str                  # the UUID of the researcher to invite
    bounty_split_percent: int = 50      # 0-100; remaining goes to report owner


class BountySplitRequest(BaseModel):
    collaborator_id: str
    bounty_split_percent: int


@router.post("/{report_id}/invite-collaborator", status_code=201)
def invite_collaborator(
    report_id: str,
    body: InviteCollaboratorRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Invite another researcher as a co-owner of a vulnerability report."""
    me = _get_researcher_for_user(db, current_user)
    report = _get_report_or_404(db, report_id)

    if report.researcher_id != me.researcher_id:
        raise HTTPException(403, "Only the report owner can invite collaborators")

    if body.bounty_split_percent < 0 or body.bounty_split_percent > 100:
        raise HTTPException(400, "bounty_split_percent must be 0-100")

    # Check target researcher exists
    target = db.query(Researcher).filter(
        Researcher.researcher_id == uuid_to_bin(body.researcher_id)
    ).first()
    if not target:
        raise HTTPException(404, "Researcher not found")
    if target.researcher_id == me.researcher_id:
        raise HTTPException(400, "Cannot invite yourself")

    # Check not already invited
    existing = db.query(ReportCollaborator).filter(
        ReportCollaborator.report_id == report.report_id,
        ReportCollaborator.researcher_id == target.researcher_id,
    ).first()
    if existing:
        raise HTTPException(409, "Researcher already invited to this report")

    collab = ReportCollaborator(
        id=generate_uuid_bin(),
        report_id=report.report_id,
        researcher_id=target.researcher_id,
        bounty_split_percent=body.bounty_split_percent,
        invited_at=datetime.now(timezone.utc),
        status=CollaboratorStatus.PENDING,
    )
    db.add(collab)
    db.commit()

    # Notify target
    try:
        from app.models.notification import Notification
        notif = Notification(
            notification_id=generate_uuid_bin(),
            user_id=target.user_id,
            notification_type="COLLABORATION_INVITE",
            message=f"You've been invited to collaborate on report: {report.title or 'Untitled'}",
            is_read=False,
            created_at=datetime.now(timezone.utc),
        )
        db.add(notif)
        db.commit()
    except Exception:
        pass  # Notifications are non-critical

    return {"message": "Invitation sent", "collaborator_id": str(bin_to_uuid(collab.id))}


@router.post("/{report_id}/collaborators/{collaborator_id}/accept")
def accept_collaboration(
    report_id: str,
    collaborator_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Accept a collaboration invitation."""
    me = _get_researcher_for_user(db, current_user)

    collab = db.query(ReportCollaborator).filter(
        ReportCollaborator.id == uuid_to_bin(collaborator_id),
        ReportCollaborator.report_id == uuid_to_bin(report_id),
        ReportCollaborator.researcher_id == me.researcher_id,
    ).first()
    if not collab:
        raise HTTPException(404, "Invitation not found")
    if collab.status != CollaboratorStatus.PENDING:
        raise HTTPException(400, f"Invitation already {collab.status.value.lower()}")

    collab.status = CollaboratorStatus.ACCEPTED
    collab.accepted_at = datetime.now(timezone.utc)
    db.commit()
    return {"message": "Collaboration accepted"}


@router.post("/{report_id}/collaborators/{collaborator_id}/decline")
def decline_collaboration(
    report_id: str,
    collaborator_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Decline a collaboration invitation."""
    me = _get_researcher_for_user(db, current_user)

    collab = db.query(ReportCollaborator).filter(
        ReportCollaborator.id == uuid_to_bin(collaborator_id),
        ReportCollaborator.report_id == uuid_to_bin(report_id),
        ReportCollaborator.researcher_id == me.researcher_id,
    ).first()
    if not collab:
        raise HTTPException(404, "Invitation not found")

    collab.status = CollaboratorStatus.DECLINED
    db.commit()
    return {"message": "Collaboration declined"}


@router.get("/{report_id}/collaborators")
def list_collaborators(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all collaborators on a report."""
    report = _get_report_or_404(db, report_id)

    collabs = db.query(ReportCollaborator).filter(
        ReportCollaborator.report_id == report.report_id
    ).all()

    result = []
    for c in collabs:
        r = db.query(Researcher).filter(Researcher.researcher_id == c.researcher_id).first()
        user = db.query(User).filter(User.user_id == r.user_id).first() if r else None
        result.append({
            "collaborator_id": str(bin_to_uuid(c.id)),
            "researcher_id": str(bin_to_uuid(c.researcher_id)),
            "username": user.username if user else "Unknown",
            "bounty_split_percent": c.bounty_split_percent,
            "status": c.status.value,
            "invited_at": c.invited_at.isoformat() if c.invited_at else None,
            "accepted_at": c.accepted_at.isoformat() if c.accepted_at else None,
        })
    return {"collaborators": result}


@router.patch("/{report_id}/bounty-split")
def update_bounty_split(
    report_id: str,
    body: BountySplitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update bounty split percentage for a collaborator (owner only)."""
    me = _get_researcher_for_user(db, current_user)
    report = _get_report_or_404(db, report_id)

    if report.researcher_id != me.researcher_id:
        raise HTTPException(403, "Only the report owner can adjust bounty splits")

    if body.bounty_split_percent < 0 or body.bounty_split_percent > 100:
        raise HTTPException(400, "bounty_split_percent must be 0-100")

    collab = db.query(ReportCollaborator).filter(
        ReportCollaborator.id == uuid_to_bin(body.collaborator_id),
        ReportCollaborator.report_id == report.report_id,
    ).first()
    if not collab:
        raise HTTPException(404, "Collaborator not found")

    collab.bounty_split_percent = body.bounty_split_percent
    db.commit()
    return {"message": "Bounty split updated", "new_split": body.bounty_split_percent}
