from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.application import Program_Researcher, ProgramResearcherStatus
from app.models.kyc import KYCStatus, KYCVerificationReport
from app.models.user import Researcher, User


@dataclass(frozen=True)
class MissingStep:
    code: str
    user_message: str


def latest_kyc_status(db: Session, user: User) -> Optional[KYCStatus]:
    report = (
        db.query(KYCVerificationReport)
        .filter(KYCVerificationReport.user_id == user.user_id)
        .order_by(KYCVerificationReport.submitted_at.desc())
        .first()
    )
    return report.overall_status if report else None


def researcher_missing_readiness_step(db: Session, user: User, researcher: Researcher) -> Optional[MissingStep]:
    if not user.is_verified:
        return MissingStep("EMAIL_REQUIRED", "Verify your email address before continuing.")
    if not researcher.onboarding_completed:
        return MissingStep("ONBOARDING_REQUIRED", "Complete researcher onboarding before continuing.")
    if latest_kyc_status(db, user) != KYCStatus.APPROVED:
        return MissingStep("KYC_REQUIRED", "Identity verification (KYC) must be approved before continuing.")
    return None


def raise_if_researcher_not_ready(db: Session, user: User, researcher: Researcher) -> None:
    missing = researcher_missing_readiness_step(db, user, researcher)
    if missing:
        raise HTTPException(
            status_code=403,
            detail={"code": missing.code, "userMessage": missing.user_message},
        )


def active_program_engagement(
    db: Session,
    researcher_id: str,
    program_id: str,
) -> Optional[Program_Researcher]:
    return (
        db.query(Program_Researcher)
        .filter(
            Program_Researcher.program_id == program_id,
            Program_Researcher.researcher_id == researcher_id,
            Program_Researcher.status == ProgramResearcherStatus.ACTIVE,
        )
        .first()
    )


def raise_if_not_active_engagement(
    db: Session,
    researcher_id: str,
    program_id: str,
) -> Program_Researcher:
    pr = active_program_engagement(db, researcher_id, program_id)
    if not pr:
        raise HTTPException(
            status_code=403,
            detail={
                "code": "ACTIVE_PROGRAM_ACCESS_REQUIRED",
                "userMessage": "You must have active program access before continuing.",
            },
        )
    return pr
