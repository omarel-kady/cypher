import logging
import threading
from celery import Task
from app.tasks.celery_app import celery_app
from app.config import settings

logger = logging.getLogger(__name__)

class EmailTask(Task):
    def delay(self, *args, **kwargs):
        return self.apply_async(args=args, kwargs=kwargs)

    def apply_async(self, args=None, kwargs=None, **options):
        args = args or ()
        kwargs = kwargs or {}
        
        def _dispatch():
            use_celery = False
            try:
                insp = self.app.control.inspect(timeout=0.5)
                stats = insp.stats()
                if stats:
                    use_celery = True
            except Exception:
                use_celery = False
                
            if use_celery:
                logger.info(f"[EMAIL TASK] Celery worker(s) active. Dispatching {self.name} via Celery queue.")
                super(EmailTask, self).apply_async(args=args, kwargs=kwargs, **options)
            else:
                logger.info(f"[EMAIL TASK] No active Celery workers. Executing {self.name} directly in background thread.")
                try:
                    self.run(*args, **kwargs)
                except Exception as e:
                    logger.error(f"[EMAIL TASK] Direct execution of {self.name} failed: {e}")
                    
        threading.Thread(target=_dispatch, daemon=True).start()
        return None


def _create_in_app_notification(email: str, title: str, message: str):
    from app.database import SessionLocal
    from app.models.user import User
    from app.models.notification import Notification, NotificationType
    
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if user:
            n = Notification(
                user_id=user.user_id,
                title=title,
                message=message,
                notification_type=NotificationType.SYSTEM
            )
            db.add(n)
            db.commit()
    except Exception as e:
        logger.error(f"Failed to create in-app notification for {email}: {e}")
    finally:
        db.close()


@celery_app.task(name="send_verification_email", base=EmailTask)
def send_verification_email(user_id: str, email: str, token: str):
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


@celery_app.task(name="send_password_reset_email", base=EmailTask)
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


@celery_app.task(name="send_selection_notification", base=EmailTask)
def send_selection_notification(researcher_email: str, program_title: str, nda_url: str = None):
    """Notify researcher they have been selected for a program."""
    logger.info(f"[EMAIL] Notifying {researcher_email} of selection for {program_title}")
    try:
        from app.services.email_service import send_email
        body = f"Congratulations! You have been selected for the program: {program_title}."
        if nda_url:
            body += f"\nPlease review and sign the NDA: {nda_url}"
        send_email(to=researcher_email, subject=f"Selected for Program: {program_title}", body=body)
        _create_in_app_notification(researcher_email, f"Selected for Program: {program_title}", body)
    except Exception as e:
        logger.error(f"Failed to send selection notification: {e}")


@celery_app.task(name="send_mfa_code_email", base=EmailTask)
def send_mfa_code_email(email: str, otp_code: str):
    """Send a one-time login code via email for Email 2FA."""
    logger.info(f"[EMAIL] Sending MFA code to {email}")
    try:
        from app.services.email_service import send_email
        send_email(
            to=email,
            subject="Your Cypher Login Code",
            body=f"Your one-time login code is: {otp_code}\n\nThis code expires in 5 minutes.",
        )
    except Exception as e:
        logger.error(f"Failed to send MFA code email to {email}: {e}")


@celery_app.task(name="send_researcher_declined_notification", base=EmailTask)
def send_researcher_declined_notification(org_email: str, program_title: str):
    """Notify the organization that the selected researcher declined the engagement."""
    logger.info(f"[EMAIL] Notifying {org_email} that researcher declined for {program_title}")
    try:
        from app.services.email_service import send_email
        send_email(
            to=org_email,
            subject=f"Researcher Declined: {program_title}",
            body=(
                f"The researcher you selected for '{program_title}' has declined the engagement.\n\n"
                f"Please return to your applicant pool on the Cypher platform and select "
                f"another researcher to continue."
            ),
        )
        _create_in_app_notification(
            org_email,
            f"Researcher Declined: {program_title}",
            "The researcher you selected has declined the engagement. Please select another."
        )
    except Exception as e:
        logger.error(f"Failed to send researcher-declined notification: {e}")


@celery_app.task(name="send_identity_reveal_notification", base=EmailTask)
def send_identity_reveal_notification(
    org_email: str, program_title: str, researcher_name: str, researcher_email: str
):
    """Notify the organization with the researcher's real identity after NDA is signed."""
    logger.info(f"[EMAIL] Revealing researcher identity to {org_email} for {program_title}")
    try:
        from app.services.email_service import send_email
        send_email(
            to=org_email,
            subject=f"Researcher Identity Revealed: {program_title}",
            body=(
                f"The NDA for program '{program_title}' has been signed.\n\n"
                f"Your researcher's contact details are now available:\n"
                f"  Name:  {researcher_name}\n"
                f"  Email: {researcher_email}\n\n"
                f"An initial down-payment invoice has been generated in your Cypher dashboard. "
                f"Please complete the payment to begin the testing phase."
            ),
        )
        _create_in_app_notification(
            org_email,
            f"Researcher Identity Revealed: {program_title}",
            f"The NDA has been signed. Researcher: {researcher_name} ({researcher_email})."
        )
    except Exception as e:
        logger.error(f"Failed to send identity reveal notification: {e}")


@celery_app.task(name="send_report_status_notification", base=EmailTask)
def send_report_status_notification(email: str, report_title: str, new_status: str, report_id: str | None = None):
    """Notify researcher or org of report status change."""
    logger.info(f"[EMAIL] Report '{report_title}' status changed to {new_status} → {email}")
    try:
        from app.services.email_service import send_email
        reference = f"\nReference: {report_id}" if report_id else ""
        send_email(
            to=email,
            subject=f"Report Update: {report_title}",
            body=f"Your report '{report_title}' status has been updated to: {new_status}{reference}",
        )
        _create_in_app_notification(
            email, 
            f"Report Update: {report_title}", 
            f"Status updated to: {new_status}{reference}"
        )
    except Exception as e:
        logger.error(f"Failed to send report status notification: {e}")


@celery_app.task(name="send_vpn_ready_email", base=EmailTask)
def send_vpn_ready_email(
    researcher_email: str,
    researcher_name: str,
    program_title: str,
    vpn_username: str,
    dashboard_url: str,
):
    """
    G1 — Notify a researcher that their VPN credentials are ready after the
    organization's initial down payment has been held in escrow.
    """
    logger.info(f"[EMAIL] Sending VPN-ready notification to {researcher_email} for program '{program_title}'")
    try:
        from app.services.email_service import send_email
        send_email(
            to=researcher_email,
            subject=f"Your VPN access is ready — {program_title}",
            body=(
                f"Hi {researcher_name or 'Researcher'},\n\n"
                f"Great news! The payment for your engagement on '{program_title}' has been "
                f"secured in escrow and your VPN credentials are now ready.\n\n"
                f"VPN Username: {vpn_username}\n\n"
                f"Log in to your dashboard to download your WireGuard configuration file, "
                f"complete MFA setup, and run a device compliance check before connecting:\n"
                f"{dashboard_url}\n\n"
                f"— The Cypher Platform Team"
            ),
        )
        _create_in_app_notification(
            researcher_email,
            f"VPN Access Ready: {program_title}",
            f"Your VPN credentials (username: {vpn_username}) are ready. Check dashboard."
        )
    except Exception as e:
        logger.error(f"Failed to send VPN-ready email to {researcher_email}: {e}")


@celery_app.task(name="send_org_invitation_email", base=EmailTask)
def send_org_invitation_email(
    recipient_email: str,
    org_name: str,
    inviter_name: str,
    role: str,
    magic_link: str,
):
    """Send an organization team invitation email with a magic sign-up link."""
    logger.info(f"[EMAIL] Sending org invitation to {recipient_email} for org '{org_name}'")
    try:
        from app.services.email_service import send_email
        subject = f"You've been invited to join {org_name} on Cypher"
        body = (
            f"Hi,\n\n"
            f"{inviter_name} has invited you to join {org_name} as a {role} on the Cypher security platform.\n\n"
            f"Click the link below to create your account and accept the invitation:\n"
            f"{magic_link}\n\n"
            f"This invitation link expires in 7 days.\n\n"
            f"If you did not expect this invitation, you can safely ignore this email.\n\n"
            f"— The Cypher Platform Team"
        )
        send_email(to=recipient_email, subject=subject, body=body)
        _create_in_app_notification(recipient_email, subject, f"You've been invited to join {org_name}.")
    except Exception as e:
        logger.error(f"Failed to send org invitation email to {recipient_email}: {e}")


@celery_app.task(name="send_platform_announcement", base=EmailTask)
def send_platform_announcement(email: str, subject: str, message: str, channel: str):
    """Send a platform-wide announcement to a single user (EMAIL or IN_APP)."""
    logger.info(f"[ANNOUNCE] Sending '{subject}' to {email} via {channel}")
    if channel == "EMAIL":
        try:
            from app.services.email_service import send_email
            send_email(to=email, subject=subject, body=message)
        except Exception as e:
            logger.error(f"Failed to send announcement to {email}: {e}")
    elif channel == "IN_APP":
        _create_in_app_notification(email, subject, message)


@celery_app.task(name="send_kyc_status_notification", base=EmailTask)
def send_kyc_status_notification(email: str, full_name: str, approved: bool, admin_feedback: str):
    """Notify user that their KYC identity verification has been reviewed."""
    logger.info(f"[EMAIL] Sending KYC status notification to {email}: approved={approved}")
    try:
        from app.services.email_service import send_email
        status_word = "Approved" if approved else "Rejected"
        subject = f"Identity Verification {status_word} — Cypher Platform"
        body = (
            f"Hi {full_name or 'User'},\n\n"
            f"Your identity verification (KYC) submission has been {status_word.lower()}.\n\n"
        )
        if admin_feedback:
            body += f"Admin feedback: {admin_feedback}\n\n"
        if approved:
            body += (
                "Your account is now fully verified. You can participate in bug bounty programs "
                "and receive payments.\n\n"
            )
        else:
            body += (
                "You may submit a new KYC verification after reviewing the feedback above. "
                "Please ensure your ID documents are clear and all information matches.\n\n"
            )
        body += "— The Cypher Platform Team"
        send_email(to=email, subject=subject, body=body)
        _create_in_app_notification(
            email,
            f"KYC {status_word}",
            f"Your identity verification has been {status_word.lower()}."
        )
    except Exception as e:
        logger.error(f"Failed to send KYC status notification to {email}: {e}")


@celery_app.task(name="send_edit_permission_result", base=EmailTask)
def send_edit_permission_result(researcher_email: str, report_title: str, approved: bool, note: str):
    """Notify a researcher of the outcome of their edit permission request."""
    logger.info(f"[EMAIL] Sending edit permission result to {researcher_email}: approved={approved}")
    try:
        from app.services.email_service import send_email
        status_word = "Approved" if approved else "Rejected"
        subject = f"Edit Permission {status_word} — {report_title}"
        body = (
            f"Hi,\n\n"
            f"Your request to edit the report '{report_title}' has been {status_word.lower()}.\n\n"
        )
        if note:
            body += f"Admin note: {note}\n\n"
        body += "— The Cypher Platform Team"
        send_email(to=researcher_email, subject=subject, body=body)
        _create_in_app_notification(researcher_email, subject, f"Edit Permission {status_word}. Note: {note}")
    except Exception as e:
        logger.error(f"Failed to send edit permission result to {researcher_email}: {e}")
