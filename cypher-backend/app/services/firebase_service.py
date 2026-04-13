import json
import logging

logger = logging.getLogger(__name__)

_app = None


def _get_app():
    global _app
    if _app is not None:
        return _app
    from app.config import settings
    if not settings.FIREBASE_SERVICE_ACCOUNT_JSON:
        return None
    try:
        import firebase_admin
        from firebase_admin import credentials
        cred_dict = json.loads(settings.FIREBASE_SERVICE_ACCOUNT_JSON)
        cred = credentials.Certificate(cred_dict)
        _app = firebase_admin.initialize_app(cred)
    except Exception as e:
        logger.error(f"Firebase init error: {e}")
        _app = None
    return _app


def verify_firebase_phone_token(id_token: str) -> str | None:
    """Verify a Firebase ID token and return the phone number, or None if invalid."""
    app = _get_app()
    if not app:
        logger.warning("Firebase not configured — skipping phone token verification")
        return None
    try:
        from firebase_admin import auth as firebase_auth
        decoded = firebase_auth.verify_id_token(id_token, app=app)
        return decoded.get("phone_number")
    except Exception as e:
        logger.error(f"Firebase token verification failed: {e}")
        return None
