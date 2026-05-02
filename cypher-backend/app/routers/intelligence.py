"""Public threat intelligence feed — anonymized vulnerability trends from the Cypher platform."""
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db

router = APIRouter(prefix="/intelligence", tags=["Intelligence"])


@router.get("/trends")
def get_threat_trends(db: Session = Depends(get_db)):
    """Public threat intelligence — anonymized vulnerability trends. No auth required."""
    from app.models.report import Vulnerability_Report, Bug, ReportStatus

    now = datetime.now(timezone.utc)
    thirty_days_ago = now - timedelta(days=30)
    six_months_ago = now - timedelta(days=180)

    # Top bug types this month
    bug_type_rows = (
        db.query(Bug.bug_type, func.count(Bug.bug_id).label("count"))
        .join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id)
        .filter(Vulnerability_Report.submitted_at >= thirty_days_ago)
        .group_by(Bug.bug_type)
        .order_by(func.count(Bug.bug_id).desc())
        .limit(10)
        .all()
    )
    top_bug_types = [{"type": bt or "Unknown", "count": cnt} for bt, cnt in bug_type_rows]

    # Severity distribution last 6 months
    severity_rows = (
        db.query(Bug.final_severity, func.count(Bug.bug_id))
        .join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id)
        .filter(Vulnerability_Report.submitted_at >= six_months_ago)
        .group_by(Bug.final_severity)
        .all()
    )
    severity_distribution = {
        (str(s.value) if s else "UNKNOWN"): cnt for s, cnt in severity_rows
    }

    # Total bugs found this month
    total_bugs_month = (
        db.query(func.count(Bug.bug_id))
        .join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id)
        .filter(Vulnerability_Report.submitted_at >= thirty_days_ago)
        .scalar() or 0
    )

    # Resolved reports this month
    resolved_month = (
        db.query(func.count(Vulnerability_Report.report_id))
        .filter(
            Vulnerability_Report.status == ReportStatus.RESOLVED,
            Vulnerability_Report.submitted_at >= thirty_days_ago,
        )
        .scalar() or 0
    )

    # Active researchers this month (unique)
    active_researchers = (
        db.query(func.count(func.distinct(Vulnerability_Report.researcher_id)))
        .filter(Vulnerability_Report.submitted_at >= thirty_days_ago)
        .scalar() or 0
    )

    return {
        "top_bug_types": top_bug_types,
        "severity_distribution": severity_distribution,
        "stats_this_month": {
            "total_bugs_found": total_bugs_month,
            "resolved_reports": resolved_month,
            "active_researchers": active_researchers,
        },
        "generated_at": now.isoformat(),
    }
