"""
WebSocket router for real-time notifications.
"""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from services.ws_manager import manager
from services.auth_utils import decode_token
import uuid

router = APIRouter(tags=["WebSocket"])


@router.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str, token: str = Query(None)):
    """
    Connect: ws://localhost:8000/ws/{user_id}?token=<access_token>
    Clients receive JSON push events from the server.
    """
    # Light token verification
    if token:
        try:
            payload = decode_token(token)
            if payload.get("sub") != user_id:
                await websocket.close(code=4003)
                return
        except Exception:
            await websocket.close(code=4001)
            return

    await manager.connect(websocket, user_id)
    try:
        await websocket.send_json({"type": "CONNECTED", "user_id": user_id})
        while True:
            # Keep connection alive; server pushes events via manager
            data = await websocket.receive_text()
            # Echo ping/pong
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)
