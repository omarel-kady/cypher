"""
Dependency injection helpers for FastAPI routes.
Provides current_user, role checks, db session, and audit log writer.
"""
import uuid
from typing import Callable
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from jose import JWTError

from database import get_db
from models.user import User
from models.role import UserRole, Role
from models.audit_log import AuditLog
from services.auth_utils import decode_token

bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = decode_token(credentials.credentials)
        user_id_str: str = payload.get("sub")
        token_type: str = payload.get("type", "")
        if not user_id_str or token_type != "access":
            raise HTTPException(status_code=401, detail="Invalid token")
        uid_bytes = uuid.UUID(user_id_str).bytes
    except (JWTError, ValueError):
        raise HTTPException(status_code=401, detail="Could not validate credentials")

    result = await db.execute(select(User).where(User.user_id == uid_bytes))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")
    return user


async def get_user_roles(user: User, db: AsyncSession) -> list[str]:
    result = await db.execute(
        select(Role.name)
        .join(UserRole, UserRole.role_id == Role.role_id)
        .where(UserRole.user_id == user.user_id)
    )
    return [row[0] for row in result.all()]


def require_role(*roles: str) -> Callable:
    async def _checker(
        current_user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> User:
        user_roles = await get_user_roles(current_user, db)
        if not any(r in user_roles for r in roles):
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return _checker


async def write_audit_log(
    db: AsyncSession,
    user: User | None,
    action: str,
    target_entity: str = None,
    target_entity_id: bytes = None,
    ip_address: str = None,
    user_agent: str = None,
    old_payload: dict = None,
    new_payload: dict = None,
):
    log = AuditLog(
        user_id=user.user_id if user else None,
        action=action,
        target_entity=target_entity,
        target_entity_id=target_entity_id,
        ip_address=ip_address,
        user_agent=user_agent,
        old_payload=old_payload,
        new_payload=new_payload,
    )
    db.add(log)
