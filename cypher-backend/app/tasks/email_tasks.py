import logging
from app.tasks.celery_app import celery_app
from app.config import settings

logger = logging.getLogger(__name__)


@celery_app.task(name="send_verification_email")
def send_verification_email(_user_id: str, email: str, token: str):
    """Send email verification link to newly registered user."""
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    logger.info(f"[EMAIL] Sending verification email to {email}: {verify_url}")
    # TODO: integrate real SMTP via app/services/email_service.py
    try:
        from app.services.email_service import send_email
        send_email(
            to=email,
            subject="Verify your Cypher account",
            body=f"Click to verify: {verify_url}",
        )
    except Exception as e:
        logger.error(f"Failed to send verification email to {email}: {e}")


@celery_app.task(name="send_password_reset_email")
def send_password_reset_email(email: str, token: str):
    """Send password reset OTP/link."""
    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token}"
    logger.info(f"[EMAIL] Sending password reset to {email}: {reset_url}")
    try:
        from app.services.email_service import send_email
        send_email(
            to=email,
            subject="Reset your Cypher password",
            body=f"Click to reset your password: {reset_url}",
        )
    except Exception as e:
        logger.error(f"Failed to send password reset email to {email}: {e}")


@celery_app.task(name="send_selection_notification")
def send_selection_notification(researcher_email: str, program_title: str, nda_url: str = None):
    """Notify researcher they have been selected for a program."""
    logger.info(f"[EMAIL] Notifying {researcher_email} of selection for {program_title}")
    try:
        from app.services.email_service import send_email
        body = f"Congratulations! You have been selected for the program: {program_title}."
        if nda_url:
            body += f"\nPlease review and sign the NDA: {nda_url}"
        send_email(to=researcher_email, subject=f"Selected for Program: {program_title}", body=body)
    except Exception as e:
        logger.error(f"Failed to send selection notification: {e}")


@celery_app.task(name="send_mfa_code_email")
def send_mfa_code_email(email: str, otp_code: str):
    """Send a one-time login code via email for Email 2FA."""
    logger.info(f"[EMAIL] Sending MFA code to {email}")
    try:
        from app.services.email_service import send_email
        send_email(
            to=email,
            subject="Your Cypher Login Code",
            body=f"Your one-time login code is: {otp_code}\n\nThis code expires in 10 minutes.",
        )
    except Exception as e:
        logger.error(f"Failed to send MFA code email to {email}: {e}")


@celery_app.task(name="send_mfa_code_sms")
def send_mfa_code_sms(phone_number: str, otp_code: str):
    """Send a one-time login code via SMS for SMS 2FA."""
    logger.info(f"[SMS] Sending MFA code to {phone_number}")
    try:
        from app.services.email_service import send_sms
        send_sms(to=phone_number, body=f"Your Cypher login code is: {otp_code}. Expires in 10 minutes.")
    except Exception as e:
        logger.error(f"Failed to send MFA code SMS to {phone_number}: {e}")


@celery_app.task(name="send_report_status_notification")
def send_report_status_notification(email: str, report_title: str, new_status: str):
    """Notify researcher or org of report status change."""
    logger.info(f"[EMAIL] Report '{report_title}' status changed to {new_status} → {email}")
    try:
        from app.services.email_service import send_email
        send_email(
            to=email,
            subject=f"Report Update: {report_title}",
            body=f"Your report '{report_title}' status has been updated to: {new_status}",
        )
    except Exception as e:
        logger.error(f"Failed to send report status notification: {e}")
