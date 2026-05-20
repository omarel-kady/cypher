import logging

from app.config import settings

logger = logging.getLogger(__name__)


def send_email(to: str, subject: str, body: str, html: str = None) -> bool:
    """Send an email via Resend API. Falls back to logging if API key is not configured."""
    if not settings.RESEND_API_KEY:
        logger.info(f"[EMAIL STUB] To: {to} | Subject: {subject} | Body: {body}")
        return True

    try:
        import resend

        resend.api_key = settings.RESEND_API_KEY

        html_body = html or f"""<!DOCTYPE html>
<html><body style="font-family:Arial,sans-serif;color:#222;padding:24px;">
<p>{body.replace(chr(10), '<br>')}</p>
<hr style="border:none;border-top:1px solid #eee;margin-top:32px;">
<p style="font-size:12px;color:#888;">Cypher Security Platform · This is an automated message.</p>
</body></html>"""

        resend.Emails.send(
            {
                "from": f"Cypher Platform <{settings.MAIL_FROM}>",
                "to": [to],
                "subject": subject,
                "text": body,
                "html": html_body,
            }
        )
        logger.info(f"[EMAIL] Sent to {to} via Resend")
        return True
    except Exception as e:
        logger.error(f"Resend error sending to {to}: {e}")
        return False
