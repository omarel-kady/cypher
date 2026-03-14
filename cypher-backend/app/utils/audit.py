from datetime import datetime, timezone
from typing import Optional, Any
from sqlalchemy.orm import Session
from app.utils.uuid_helpers import generate_uuid_bin


def write_audit(
    db: Session,
    action: str,
    user_id: Optional[str] = None,
    target_entity: Optional[str] = None,
    target_entity_id: Optional[str] = None,
    old_payload: Optional[dict] = None,
    new_payload: Optional[dict] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> None:
    """Write an immutable audit log entry."""
    from app.models.meta import Audit_Log
    from app.utils.uuid_helpers import uuid_to_bin

    entry = Audit_Log(
        log_id=generate_uuid_bin(),
        user_id=uuid_to_bin(user_id) if user_id else None,
        action=action,
        target_entity=target_entity,
        target_entity_id=uuid_to_bin(target_entity_id) if target_entity_id else None,
        old_payload=old_payload,
        new_payload=new_payload,
        ip_address=ip_address,
        user_agent=user_agent,
        timestamp=datetime.now(timezone.utc),
    )
    db.add(entry)
    db.flush()
