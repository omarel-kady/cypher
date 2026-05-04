import json
import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models.user import User
from app.models.notification import Notification
from app.dependencies import get_current_user
from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid

_log = logging.getLogger(__name__)
router = APIRouter(prefix="/notifications", tags=["Notifications"])


def publish_notification(user_id_str: str, notification: Notification) -> None:
    """Publish a newly-created Notification to the user's Redis SSE channel.

    This is best-effort — any Redis error is logged and swallowed so it never
    blocks the calling request.
    """
    try:
        from app.config import settings
        import redis as _redis

        r = _redis.from_url(settings.REDIS_URL, decode_responses=True)
        payload = json.dumps({
            "notification_id": bin_to_uuid(notification.notification_id),
            "title": notification.title,
            "message": notification.message,
            "type": notification.notification_type.value if notification.notification_type else "SYSTEM",
            "is_read": notification.is_read,
            "created_at": notification.created_at.isoformat() if notification.created_at else None,
        })
        channel = f"notifications:{user_id_str}"
        r.publish(channel, payload)
        r.close()
    except Exception as exc:
        _log.warning("SSE publish failed for user %s: %s", user_id_str, exc)

@router.get("/")
def get_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = 50,
):
    """Get the current user's notifications."""
    notifs = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.user_id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
        .all()
    )
    
    unread_count = (
        db.query(func.count(Notification.notification_id))
        .filter(Notification.user_id == current_user.user_id, Notification.is_read == False)
        .scalar()
    )

    items = [
        {
            "notification_id": bin_to_uuid(n.notification_id),
            "title": n.title,
            "message": n.message,
            "type": n.notification_type.name,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat(),
        }
        for n in notifs
    ]
    
    return {
        "items": items,
        "unread_count": unread_count,
    }

@router.patch("/{notification_id}/read")
def mark_read(
    notification_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a specific notification as read."""
    notif = db.query(Notification).filter(
        Notification.notification_id == uuid_to_bin(notification_id),
        Notification.user_id == current_user.user_id
    ).first()
    
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
        
    notif.is_read = True
    db.commit()
    return {"message": "Notification marked as read"}

@router.post("/read-all")
def mark_all_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark all unread notifications as read."""
    affected = db.query(Notification).filter(
        Notification.user_id == current_user.user_id,
        Notification.is_read == False
    ).update({"is_read": True})
    
    db.commit()
    return {"message": f"Marked {affected} notifications as read"}
