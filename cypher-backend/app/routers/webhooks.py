from fastapi import APIRouter, Depends, Request, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.program import Program
from app.models.user import User, Researcher
from app.models.report import Vulnerability_Report, ReportStatus, Bug, BugStatus, Severity
from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid, generate_uuid_bin
from datetime import datetime, timezone
import re
import logging

_log = logging.getLogger(__name__)

router = APIRouter(prefix="/webhooks", tags=["Webhooks"])

@router.post("/email-inbound")
async def email_inbound_webhook(request: Request, db: Session = Depends(get_db)):
    """
    Handle inbound email reports (e.g. from SendGrid Inbound Parse).
    Expected payload: multipart/form-data with 'from', 'to', 'subject', 'text' or 'html'.
    Address format: report+PROGRAM_UUID@reports.cypherplatform.me
    """
    try:
        form_data = await request.form()
        
        from_email = form_data.get("from")
        to_email = form_data.get("to")
        subject = form_data.get("subject")
        text_content = form_data.get("text")
        
        # Extract from_email if it's in "Name <email@domain.com>" format
        email_match = re.search(r"<(.+?)>", from_email) if from_email else None
        clean_from = email_match.group(1) if email_match else from_email
        
        if not clean_from or not to_email:
            _log.info("Webhook ignored: missing from/to")
            return {"status": "ignored", "reason": "missing from/to"}

        # Extract Program UUID from 'to' address: report+UUID@...
        match = re.search(r"report\+([a-f0-9-]{36})@", to_email)
        if not match:
            _log.info(f"Webhook ignored: invalid to address format ({to_email})")
            return {"status": "ignored", "reason": "invalid to address format"}
        
        program_id_str = match.group(1)
        program = db.query(Program).filter(Program.program_id == uuid_to_bin(program_id_str)).first()
        if not program:
            _log.info(f"Webhook ignored: program not found ({program_id_str})")
            return {"status": "ignored", "reason": "program not found"}

        # Find Researcher by email
        user = db.query(User).filter(User.email == clean_from).first()
        if not user:
            _log.info(f"Webhook ignored: sender not registered ({clean_from})")
            return {"status": "ignored", "reason": "sender not registered"}
        
        researcher = db.query(Researcher).filter(Researcher.user_id == user.user_id).first()
        if not researcher:
            _log.info(f"Webhook ignored: sender is not a researcher ({clean_from})")
            return {"status": "ignored", "reason": "sender is not a researcher"}

        # Create Report
        report = Vulnerability_Report(
            report_id=generate_uuid_bin(),
            researcher_id=researcher.researcher_id,
            program_id=program.program_id,
            title=subject or "Email Report",
            overview=text_content or "No content provided in email.",
            status=ReportStatus.SUBMITTED,
            submitted_at=datetime.now(timezone.utc),
        )
        db.add(report)
        db.flush()
        
        # Create a default Bug record for the report
        bug = Bug(
            bug_id=generate_uuid_bin(),
            report_id=report.report_id,
            bug_title=subject or "Vulnerability from Email",
            bug_description=text_content or "See report overview.",
            bug_type="OTHER",
            reported_severity=Severity.MEDIUM,
            status=BugStatus.NEW,
        )
        db.add(bug)
        db.commit()
        
        _log.info(f"Report created from email: {bin_to_uuid(report.report_id)} for program {program_id_str}")
        
        return {"status": "created", "report_id": bin_to_uuid(report.report_id)}

    except Exception as e:
        _log.error(f"Error processing inbound email: {e}", exc_info=True)
        # Return 200 to SendGrid to stop retries even on error, or 500 if we want retries
        return {"status": "error", "message": str(e)}
