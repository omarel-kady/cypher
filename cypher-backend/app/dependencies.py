from typing import Optional
from datetime import datetime, timezone
from fastapi import Depends, HTTPException, status, Cookie, Header
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from jose import JWTError

from app.database import get_db, get_redis_client
from app.utils.security import decode_token
from app.models.user import User, UserType
from app.utils.uuid_helpers import uuid_to_bin

# In-memory cache to reduce Redis hits for session validation.
# Stores {user_id: (session_id, timestamp)}
_SESSION_CACHE = {}
_SESSION_CACHE_TTL = 10  # seconds

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)


def get_current_user(
    db: Session = Depends(get_db),
    token: Optional[str] = Depends(oauth2_scheme),
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if not token:
        raise credentials_exception
    try:
        payload = decode_token(token)
        user_id: str = payload.get("sub")
        token_type: str = payload.get("type")
        session_id: str = payload.get("session_id")
        if not user_id or token_type != "access":
            raise credentials_exception
            
        if session_id:
            now = datetime.now(timezone.utc).timestamp()
            cached = _SESSION_CACHE.get(user_id)
            
            # If cached and fresh, skip Redis
            if cached and cached[0] == session_id and (now - cached[1]) < _SESSION_CACHE_TTL:
                pass
            else:
                try:
                    redis_client = get_redis_client()
                    stored_session = redis_client.get(f"user:session:{user_id}")
                    
                    if not stored_session or stored_session != session_id:
                        raise HTTPException(
                            status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="Session expired",
                            headers={"WWW-Authenticate": "Bearer"},
                        )
                    
                    # Update cache on success
                    _SESSION_CACHE[user_id] = (session_id, now)
                except HTTPException:
                    raise
                except Exception:
                    # Fail open on Redis errors to prevent site downtime
                    pass
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
    if not user:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is not active. Check your email for verification.")
    if user.deleted_at is not None:
        raise HTTPException(status_code=403, detail="Account has been deactivated.")
    if user.suspended_until and user.suspended_until > datetime.now(timezone.utc):
        raise HTTPException(status_code=403, detail=f"Account suspended until {user.suspended_until.isoformat()}")
    return user


def get_optional_user(
    db: Session = Depends(get_db),
    token: Optional[str] = Depends(oauth2_scheme),
) -> Optional[User]:
    """Returns current user if authenticated, else None (for public endpoints)."""
    if not token:
        return None
    try:
        payload = decode_token(token)
        user_id: str = payload.get("sub")
        session_id: str = payload.get("session_id")
        if not user_id:
            return None
            
        if session_id:
            now = datetime.now(timezone.utc).timestamp()
            cached = _SESSION_CACHE.get(user_id)
            
            if cached and cached[0] == session_id and (now - cached[1]) < _SESSION_CACHE_TTL:
                pass
            else:
                try:
                    redis_client = get_redis_client()
                    stored_session = redis_client.get(f"user:session:{user_id}")
                    if stored_session and stored_session != session_id:
                        return None
                    if stored_session:
                        _SESSION_CACHE[user_id] = (session_id, now)
                except Exception:
                    pass
                
        user = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
        return user if user and user.is_active and user.deleted_at is None else None
    except JWTError:
        return None


def require_role(*roles: UserType):
    """Dependency factory — raises 403 if user's user_type not in roles."""
    def checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.user_type not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access restricted. Required role(s): {', '.join(r.value for r in roles)}",
            )
        return current_user
    return Depends(checker)
