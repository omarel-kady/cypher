import logging
from sqlalchemy.orm import Session

from app.models.review import Review, ReviewType
from app.models.report import Vulnerability_Report
from app.models.user import Researcher
from app.utils.uuid_helpers import uuid_to_bin

logger = logging.getLogger(__name__)


def recalculate_entity_reputation(db: Session, target_id: str, target_type: str):
    """
    Recalculate and persist the reputation score for a researcher or organization.

    For a researcher: averages all ORGANIZATION_REVIEWED ratings on their reports.
    For an organization: averages all RESEARCHER_REVIEWED ratings on reports in their programs.

    Disputed reviews that have not yet been resolved are excluded from the average.
    """
    if target_type == "researcher":
        rows = (
            db.query(Review.rating)
            .join(Vulnerability_Report, Review.report_id == Vulnerability_Report.report_id)
            .filter(
                Vulnerability_Report.researcher_id == uuid_to_bin(target_id),
                Review.review_type == ReviewType.ORGANIZATION_REVIEWED,
                ~((Review.is_disputed == True) & (Review.dispute_resolved == False)),
            )
            .all()
        )
        if rows:
            avg = round(sum(r.rating for r in rows) / len(rows))
            db.query(Researcher).filter(
                Researcher.user_id == uuid_to_bin(target_id)
            ).update({"reputation_score": avg})
            db.commit()
            logger.info(f"[REPUTATION] Researcher {target_id}: {avg}/5 from {len(rows)} reviews")

    elif target_type == "organization":
        from app.models.program import Program
        from app.models.org import Organization

        rows = (
            db.query(Review.rating)
            .join(Vulnerability_Report, Review.report_id == Vulnerability_Report.report_id)
            .join(Program, Vulnerability_Report.program_id == Program.program_id)
            .filter(
                Program.organization_id == uuid_to_bin(target_id),
                Review.review_type == ReviewType.RESEARCHER_REVIEWED,
                ~((Review.is_disputed == True) & (Review.dispute_resolved == False)),
            )
            .all()
        )
        if rows:
            avg = round(sum(r.rating for r in rows) / len(rows), 2)
            db.query(Organization).filter(
                Organization.organization_id == uuid_to_bin(target_id)
            ).update({"reputation_score": avg})
            db.commit()
            logger.info(f"[REPUTATION] Organization {target_id}: {avg}/5 from {len(rows)} reviews")
