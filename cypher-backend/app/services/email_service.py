import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.utils import formatdate, make_msgid
from app.config import settings

logger = logging.getLogger(__name__)


def send_sms(to: str, body: str) -> bool:
    """Send an SMS via Twilio Messages. Falls back to logging if credentials are not configured."""
    if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN or not settings.TWILIO_FROM_NUMBER:
        logger.info(f"[SMS STUB] To: {to} | Body: {body}")
        return True

    try:
        from twilio.rest import Client
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        client.messages.create(to=to, from_=settings.TWILIO_FROM_NUMBER, body=body)
        logger.info(f"[SMS] Sent to {to}")
        return True
    except Exception as e:
        logger.error(f"Twilio error sending to {to}: {e}")
        return False


def twilio_verify_send(phone_number: str, channel: str = "sms") -> bool:
    """Send an OTP via Twilio Verify Service.
    Cancels any existing pending verification first to allow immediate resends.
    channel: 'sms' or 'whatsapp'
    """
    if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN or not settings.TWILIO_VERIFY_SERVICE_SID:
        logger.info(f"[TWILIO VERIFY STUB] Would send {channel} verification to {phone_number}")
        return True
    try:
        from twilio.rest import Client
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        service = client.verify.v2.services(settings.TWILIO_VERIFY_SERVICE_SID)

        # Cancel any existing pending verification so Twilio sends a fresh code
        try:
            service.verifications(phone_number).update(status="canceled")
            logger.info(f"[TWILIO VERIFY] Cancelled existing verification for {phone_number}")
        except Exception:
            pass  # No existing verification to cancel — that's fine

        service.verifications.create(to=phone_number, channel=channel)
        logger.info(f"[TWILIO VERIFY] Verification sent to {phone_number} via {channel}")
        return True
    except Exception as e:
        import re
        clean = re.sub(r'\x1b\[[0-9;]*m', '', str(e))
        match = re.search(r'Unable to create record: (.+?)(?:\s+More information|$)', clean, re.DOTALL)
        msg = match.group(1).strip() if match else clean
        logger.error(f"Twilio Verify send error for {phone_number} via {channel}: {msg}")
        raise RuntimeError(msg) from e


def twilio_verify_check(phone_number: str, code: str) -> bool:
    """Check an OTP code via Twilio Verify Service. Returns True if valid."""
    if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN or not settings.TWILIO_VERIFY_SERVICE_SID:
        logger.info(f"[TWILIO VERIFY STUB] Skipping check for {phone_number}, code={code}")
        return True  # stub always passes
    try:
        from twilio.rest import Client
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        result = client.verify.v2.services(settings.TWILIO_VERIFY_SERVICE_SID) \
            .verification_checks.create(to=phone_number, code=code)
        return result.status == "approved"
    except Exception as e:
        logger.error(f"Twilio Verify check error for {phone_number}: {e}")
        return False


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
        # Required by RFC 5322 — Outlook/Hotmail rejects mail without these
        msg["Date"] = formatdate(localtime=True)
        msg["Message-ID"] = make_msgid(domain=settings.MAIL_FROM.split("@")[-1])
        msg["MIME-Version"] = "1.0"

        msg.attach(MIMEText(body, "plain"))
        # Always include an HTML part — Microsoft spam filters heavily penalise plain-text-only mail
        html_body = html or f"""<!DOCTYPE html>
<html><body style="font-family:Arial,sans-serif;color:#222;padding:24px;">
<p>{body.replace(chr(10), '<br>')}</p>
<hr style="border:none;border-top:1px solid #eee;margin-top:32px;">
<p style="font-size:12px;color:#888;">Cypher Security Platform · This is an automated message.</p>
</body></html>"""
        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP(settings.MAIL_SERVER, settings.MAIL_PORT) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()   # Required again after STARTTLS upgrade
            server.login(settings.MAIL_USERNAME, settings.MAIL_PASSWORD)
            server.send_message(msg)  # Handles envelope correctly, unlike sendmail()

        return True
    except Exception as e:
        logger.error(f"SMTP error sending to {to}: {e}")
        return False
