import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings

logger = logging.getLogger(__name__)


def send_email(to: str, subject: str, body: str, html: str = None) -> bool:
    """Send an email. Falls back to logging if SMTP credentials are not configured."""
    if not settings.MAIL_USERNAME or not settings.MAIL_PASSWORD:
        logger.info(f"[EMAIL STUB] To: {to} | Subject: {subject} | Body: {body}")
        return True

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.MAIL_FROM
        msg["To"] = to

        msg.attach(MIMEText(body, "plain"))
        if html:
            msg.attach(MIMEText(html, "html"))

        with smtplib.SMTP(settings.MAIL_SERVER, settings.MAIL_PORT) as server:
            server.ehlo()
            server.starttls()
            server.login(settings.MAIL_USERNAME, settings.MAIL_PASSWORD)
            server.sendmail(settings.MAIL_FROM, to, msg.as_string())

        return True
    except Exception as e:
        logger.error(f"SMTP error sending to {to}: {e}")
        return False
