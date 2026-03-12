"""
WebSocket connection manager for real-time notifications.
"""
import uuid
from typing import Dict
from fastapi import WebSocket
import json


class ConnectionManager:
    def __init__(self):
        # user_id (str UUID) → list of active WebSocket connections
        self.active: Dict[str, list[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active.setdefault(user_id, []).append(websocket)

    def disconnect(self, websocket: WebSocket, user_id: str):
        conns = self.active.get(user_id, [])
        if websocket in conns:
            conns.remove(websocket)

    async def send_to_user(self, user_id: str, payload: dict):
        conns = self.active.get(user_id, [])
        dead = []
        for ws in conns:
            try:
                await ws.send_text(json.dumps(payload))
            except Exception:
                dead.append(ws)
        for d in dead:
            conns.remove(d)

    async def broadcast(self, payload: dict):
        for user_id in list(self.active.keys()):
            await self.send_to_user(user_id, payload)


manager = ConnectionManager()
