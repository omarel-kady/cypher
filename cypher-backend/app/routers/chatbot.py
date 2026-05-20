import json
import logging
from datetime import datetime, timezone
from typing import Optional

import requests
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.database import get_redis_client
from app.dependencies import get_current_user
from app.models.user import User


router = APIRouter(prefix="/chatbot/context", tags=["Chatbot"])

_log = logging.getLogger(__name__)
_LATEST_CONTEXT_KEY = "chatbot_context_latest"
_WEBHOOK_URL = "https://terresa-subzonal-consolingly.ngrok-free.dev/webhook/0deabf8b-734c-49c9-8442-65abe32eeecsend"


class ChatbotClickContext(BaseModel):
    user_id: Optional[str] = None
    researcher_id: Optional[str] = None
    organization_id: Optional[str] = None
    wallet_id: Optional[str] = None
    report_id: Optional[str] = None
    bug_id: Optional[str] = None
    user_type: Optional[str] = None
    source_route: Optional[str] = None
    clicked_at: Optional[str] = None


def _load_latest_context() -> Optional[dict]:
    redis_client = get_redis_client()
    raw_payload = redis_client.get(_LATEST_CONTEXT_KEY)
    if not raw_payload:
        return None

    try:
        return json.loads(raw_payload)
    except json.JSONDecodeError as exc:
        raise HTTPException(500, "Stored chatbot context is invalid") from exc


@router.post("/click")
def store_chatbot_click_context(body: ChatbotClickContext, current_user: User = Depends(get_current_user)):
    payload = body.model_dump()
    payload["clicked_at"] = payload.get("clicked_at") or datetime.now(timezone.utc).isoformat()

    redis_client = get_redis_client()
    redis_client.set(_LATEST_CONTEXT_KEY, json.dumps(payload))

    webhook_forwarded = False
    webhook_error = None
    try:
        response = requests.post(_WEBHOOK_URL, json=payload, timeout=10)
        response.raise_for_status()
        webhook_forwarded = True
    except requests.RequestException as exc:
        webhook_error = str(exc)
        _log.warning("Chatbot click webhook forward failed: %s", exc)

    return {
        "success": True,
        "message": "Chatbot click context stored",
        "webhook_forwarded": webhook_forwarded,
        "webhook_error": webhook_error,
        "data": payload,
    }


@router.get("/latest")
def get_latest_chatbot_click_context():
    payload = _load_latest_context()
    if not payload:
        return {
            "has_data": False,
            "message": "No chatbot click data yet",
            "data": None,
        }

    return {
        "has_data": True,
        "data": payload,
    }
