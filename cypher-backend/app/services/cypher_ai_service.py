"""
CRUD helpers for CypherAIVerification — the admin-gated AI bug verifier.
"""

from sqlalchemy.orm import Session
from app.models.triage import CypherAIVerification, AIVerificationStatus
from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid
from datetime import datetime, timezone


def create_verification_request(db: Session, bug_id: str, staff_user_id: str) -> CypherAIVerification:
    """Create a new CypherAIVerification in PENDING_ADMIN_APPROVAL state."""
    from app.utils.uuid_helpers import generate_uuid_bin

    record = CypherAIVerification(
        verification_id=generate_uuid_bin(),
        bug_id=uuid_to_bin(bug_id),
        requested_by_staff_id=uuid_to_bin(staff_user_id),
        status=AIVerificationStatus.PENDING_ADMIN_APPROVAL,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def get_verification_for_bug(db: Session, bug_id: str) -> CypherAIVerification | None:
    """Return the most recent verification for a bug, or None."""
    return (
        db.query(CypherAIVerification)
        .filter(CypherAIVerification.bug_id == uuid_to_bin(bug_id))
        .order_by(CypherAIVerification.created_at.desc())
        .first()
    )


def approve_verification(db: Session, verification_id: str, admin_user_id: str) -> CypherAIVerification:
    """Move verification to APPROVED and record who approved it."""
    record = db.query(CypherAIVerification).filter(
        CypherAIVerification.verification_id == uuid_to_bin(verification_id)
    ).first()
    if not record:
        raise ValueError(f"Verification {verification_id} not found")

    record.status = AIVerificationStatus.APPROVED
    record.approved_by_admin_id = uuid_to_bin(admin_user_id)
    record.approved_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(record)
    return record


def reject_verification(db: Session, verification_id: str, admin_user_id: str) -> CypherAIVerification:
    """Move verification to REJECTED."""
    record = db.query(CypherAIVerification).filter(
        CypherAIVerification.verification_id == uuid_to_bin(verification_id)
    ).first()
    if not record:
        raise ValueError(f"Verification {verification_id} not found")

    record.status = AIVerificationStatus.REJECTED
    record.approved_by_admin_id = uuid_to_bin(admin_user_id)
    db.commit()
    db.refresh(record)
    return record


def get_pending_verifications(db: Session) -> list[CypherAIVerification]:
    """Return all verifications in PENDING_ADMIN_APPROVAL state."""
    return (
        db.query(CypherAIVerification)
        .filter(CypherAIVerification.status == AIVerificationStatus.PENDING_ADMIN_APPROVAL)
        .order_by(CypherAIVerification.created_at.desc())
        .all()
    )
