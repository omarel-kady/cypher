"""Server-Sent Events for real-time notifications and comments."""
import asyncio
import json
import logging
from fastapi import APIRouter, Query, HTTPException
from fastapi.responses import StreamingResponse
import redis.asyncio as aioredis

from app.config import settings

_log = logging.getLogger(__name__)
router = APIRouter(tags=["SSE"])


async def _sse_pubsub_stream(channel: str):
    """Shared helper: subscribes to a Redis pub/sub channel and yields SSE frames."""
    r = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
    pubsub = r.pubsub()
    await pubsub.subscribe(channel)
    _log.info("SSE stream opened on channel %s", channel)
    try:
        while True:
            try:
                message = await asyncio.wait_for(
                    pubsub.get_message(ignore_subscribe_messages=True, timeout=15),
                    timeout=16,
                )
            except asyncio.TimeoutError:
                yield ": ping\n\n"
                continue
            if message and message.get("type") == "message":
                yield f"data: {message['data']}\n\n"
            else:
                yield ": ping\n\n"
    except asyncio.CancelledError:
        _log.info("SSE stream cancelled on channel %s", channel)
    finally:
        await pubsub.unsubscribe(channel)
        await r.aclose()


def _sse_response(gen):
    return StreamingResponse(
        gen,
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no", "Connection": "keep-alive"},
    )


@router.get("/notifications/stream")
async def notification_stream(token: str = Query(...)):
    """SSE endpoint — clients pass JWT as ?token= since EventSource can't set headers."""
    from app.utils.security import decode_token
    from jose import JWTError

    try:
        payload = decode_token(token)
        user_id_str = payload.get("sub")
        token_type = payload.get("type")
        if not user_id_str or token_type != "access":
            raise HTTPException(401, "Invalid token")
    except JWTError:
        raise HTTPException(401, "Invalid token")

    async def event_generator():
        try:
            from app.database import SessionLocal
            from app.models.user import User
            from app.utils.uuid_helpers import uuid_to_bin

            db = SessionLocal()
            try:
                user = db.query(User).filter(User.user_id == uuid_to_bin(user_id_str)).first()
                if not user or not user.is_active:
                    yield "event: error\ndata: unauthorized\n\n"
                    return
            finally:
                db.close()

            async for frame in _sse_pubsub_stream(f"notifications:{user_id_str}"):
                yield frame

        except Exception as e:
            _log.error("SSE notification error for user %s: %s", user_id_str, e)
            yield f"event: error\ndata: {str(e)}\n\n"

    return _sse_response(event_generator())


# ── B1: Real-time comment stream per report ────────────────────────────────────
@router.get("/reports/{report_id}/comments/stream")
async def report_comment_stream(report_id: str, token: str = Query(...)):
    """SSE stream for live comments on a specific report.
    Clients subscribe while viewing a report — new comments appear without refresh.
    """
    from app.utils.security import decode_token
    from jose import JWTError
    from app.database import SessionLocal
    from app.models.user import User, UserType
    from app.models.report import Vulnerability_Report
    from app.utils.uuid_helpers import uuid_to_bin

    try:
        payload = decode_token(token)
        user_id_str = payload.get("sub")
        if not user_id_str or payload.get("type") != "access":
            raise HTTPException(401, "Invalid token")
    except JWTError:
        raise HTTPException(401, "Invalid token")

    # Auth — check user can access this report
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.user_id == uuid_to_bin(user_id_str)).first()
        if not user or not user.is_active:
            raise HTTPException(401, "Unauthorized")
        report = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.report_id == uuid_to_bin(report_id)
        ).first()
        if not report:
            raise HTTPException(404, "Report not found")
        # Staff and admin can always access; researcher must own report
        if user.user_type == UserType.RESEARCHER:
            from app.models.user import Researcher
            researcher = db.query(Researcher).filter(Researcher.user_id == user.user_id).first()
            if not researcher or report.researcher_id != researcher.researcher_id:
                raise HTTPException(403, "Access denied")
    finally:
        db.close()

    async def event_generator():
        async for frame in _sse_pubsub_stream(f"comments:{report_id}"):
            yield frame

    return _sse_response(event_generator())



@router.get("/stream")
async def notification_stream(token: str = Query(...)):
    """SSE endpoint — clients pass JWT as ?token= since EventSource can't set headers."""
    from app.utils.security import decode_token
    from jose import JWTError

    try:
        payload = decode_token(token)
        user_id_str = payload.get("sub")
        token_type = payload.get("type")
        if not user_id_str or token_type != "access":
            raise HTTPException(401, "Invalid token")
    except JWTError:
        raise HTTPException(401, "Invalid token")

    async def event_generator():
        try:
            from app.database import SessionLocal
            from app.models.user import User
            from app.utils.uuid_helpers import uuid_to_bin

            db = SessionLocal()
            try:
                user = db.query(User).filter(
                    User.user_id == uuid_to_bin(user_id_str)
                ).first()
                if not user or not user.is_active:
                    yield "event: error\ndata: unauthorized\n\n"
                    return
            finally:
                db.close()

            r = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
            pubsub = r.pubsub()
            channel = f"notifications:{user_id_str}"
            await pubsub.subscribe(channel)
            _log.info("SSE stream opened for user %s on channel %s", user_id_str, channel)

            try:
                while True:
                    try:
                        message = await asyncio.wait_for(
                            pubsub.get_message(
                                ignore_subscribe_messages=True,
                                timeout=15,
                            ),
                            timeout=16,
                        )
                    except asyncio.TimeoutError:
                        # Send heartbeat comment to keep connection alive
                        yield ": ping\n\n"
                        continue

                    if message and message.get("type") == "message":
                        yield f"data: {message['data']}\n\n"
                    else:
                        # No message in window — send heartbeat
                        yield ": ping\n\n"
            except asyncio.CancelledError:
                _log.info("SSE stream cancelled for user %s", user_id_str)
            finally:
                await pubsub.unsubscribe(channel)
                await r.aclose()

        except Exception as e:
            _log.error("SSE error for user %s: %s", user_id_str, e)
            yield f"event: error\ndata: {str(e)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )
