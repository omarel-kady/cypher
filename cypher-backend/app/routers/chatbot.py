import json
import secrets
from datetime import datetime, timedelta, timezone
from hmac import compare_digest
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db, get_redis_client
from app.dependencies import get_current_user
from app.models.finance import Wallet
from app.models.org import Organization_Member
from app.models.user import Researcher, User, UserType
from app.utils.uuid_helpers import bin_to_uuid


router = APIRouter(prefix="/chatbot/context", tags=["Chatbot"])


def _session_key(chat_session_id: str) -> str:
    return f"chatbot_context:{chat_session_id}"


class ChatbotSessionRequest(BaseModel):
    researcher_id: Optional[str] = None
    organization_id: Optional[str] = None
    wallet_id: Optional[str] = None
    program_id: Optional[str] = None
    report_id: Optional[str] = None
    bug_id: Optional[str] = None
    source_route: Optional[str] = None
    clicked_at: Optional[str] = None


def _ensure_service_token(x_chatbot_service_token: Optional[str] = Header(default=None)) -> None:
    configured = (settings.CHATBOT_CONTEXT_SERVICE_TOKEN or "").strip()
    if not configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Chatbot service token is not configured",
        )

    if not x_chatbot_service_token or not compare_digest(x_chatbot_service_token, configured):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid chatbot service token",
        )


def _build_trusted_context(body: ChatbotSessionRequest, current_user: User, db: Session, chat_session_id: str) -> dict:
    clicked_at = body.clicked_at or datetime.now(timezone.utc).isoformat()
    expires_at = (datetime.now(timezone.utc) + timedelta(seconds=settings.CHATBOT_CONTEXT_TTL_SECONDS)).isoformat()

    user_id = bin_to_uuid(current_user.user_id)
    researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
    researcher_id = bin_to_uuid(researcher.researcher_id) if researcher else None

    organization_id = None
    if current_user.user_type == UserType.ORG_MEMBER:
        org_member = (
            db.query(Organization_Member)
            .filter(
                Organization_Member.user_id == current_user.user_id,
                Organization_Member.is_active == True,
            )
            .first()
        )
        if org_member:
            organization_id = bin_to_uuid(org_member.organization_id)

    wallet = (
        db.query(Wallet)
        .filter(
            Wallet.user_id == current_user.user_id,
            Wallet.is_active == True,
        )
        .first()
    )
    if not wallet and organization_id:
        wallet = (
            db.query(Wallet)
            .filter(
                Wallet.organization_id == organization_id,
                Wallet.is_active == True,
            )
            .first()
        )

    return {
        "chat_session_id": chat_session_id,
        "access_mode": "authenticated_support",
        "user_id": user_id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "username": current_user.username,
        "phone_number": current_user.phone_number,
        "user_type": current_user.user_type.value if hasattr(current_user.user_type, "value") else str(current_user.user_type),
        "researcher_id": researcher_id,
        "organization_id": organization_id,
        "wallet_id": bin_to_uuid(wallet.wallet_id) if wallet else None,
        "program_id": body.program_id,
        "report_id": body.report_id,
        "bug_id": body.bug_id,
        "source_route": body.source_route,
        "clicked_at": clicked_at,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "expires_at": expires_at,
    }


@router.post("/session")
def create_chatbot_session_context(
    body: ChatbotSessionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        chat_session_id = secrets.token_urlsafe(24)
        payload = _build_trusted_context(body, current_user, db, chat_session_id)

<<<<<<< HEAD
    try:
=======
>>>>>>> 64b437286e11fea6c6a934e232f09959168a6953
        redis_client = get_redis_client()
        redis_client.setex(
            _session_key(chat_session_id),
            settings.CHATBOT_CONTEXT_TTL_SECONDS,
            json.dumps(payload),
        )
<<<<<<< HEAD
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Chatbot session storage is currently unavailable: {exc}",
        )
=======

        return {
            "success": True,
            "message": "Chatbot session context created",
            "data": payload,
        }
    except Exception as e:
        import traceback
        return {
            "success": False,
            "error": str(e),
            "traceback": traceback.format_exc(),
        }
>>>>>>> 64b437286e11fea6c6a934e232f09959168a6953





@router.get("/session/{chat_session_id}")
def get_chatbot_session_context(
    chat_session_id: str,
    _: None = Depends(_ensure_service_token),
):
    try:
        redis_client = get_redis_client()
        raw_payload = redis_client.get(_session_key(chat_session_id))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Chatbot session storage is currently unavailable: {exc}",
        )

    if not raw_payload:
        return {
            "has_data": False,
            "message": "Chatbot session context not found or expired",
            "data": None,
        }


    try:
        payload = json.loads(raw_payload)
    except json.JSONDecodeError as exc:
        raise HTTPException(500, "Stored chatbot session context is invalid") from exc

    return {
        "has_data": True,
        "data": payload,
    }


@router.post("/click")
def store_chatbot_click_context(
    body: ChatbotSessionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Backward-compatible wrapper while the frontend migrates to /session.
    return create_chatbot_session_context(body=body, current_user=current_user, db=db)


@router.get("/latest")
def get_latest_chatbot_click_context():
    raise HTTPException(
        status_code=status.HTTP_410_GONE,
        detail="Latest chatbot context is no longer available. Use session-scoped context instead.",
    )
