# WebSockets — Real-Time Connection Architecture

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `websockets`, `realtime`, `fastapi`, `redis`
- **Related Links:** [EVENT_SYSTEM.md](../01_core_system/EVENT_SYSTEM.md), [ARCHITECTURE.md](../01_core_system/ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## 1. Connection Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Client as Browser Client
    participant WS as FastAPI WebSocket Router
    participant Auth as JWT Validator
    participant Redis as Redis Pub/Sub
    participant DB as PostgreSQL

    Client ->> WS: ws://localhost:8000/ws?token=JWT
    WS ->> Auth: Validate JWT token
    Auth -->> WS: User ID + Role
    WS ->> Redis: SUBSCRIBE user:{user_id}:*
    WS -->> Client: Connection ACK

    Note over Client, Redis: Persistent bidirectional connection

    Redis -->> WS: Channel message published
    WS -->> Client: JSON event payload
    Client ->> WS: Heartbeat PING
    WS -->> Client: Heartbeat PONG
```

---

## 2. Authentication Handshake

WebSocket connections authenticate via JWT query parameter on initial connection:

```
ws://localhost:8000/ws?token=eyJhbGciOiJIUzI1NiIs...
```

- **Token Validation:** The FastAPI WebSocket endpoint extracts the token, validates signature and expiry via the same `decode_token()` used by REST routes.
- **Rejection:** Invalid/expired tokens receive a `4001 UNAUTHORIZED` close frame immediately.
- **Refresh:** Clients must reconnect with a new token after JWT expiry (30 min default).

---

## 3. Channel Subscriptions by Role

| Role | Auto-Subscribed Channels |
|---|---|
| **Researcher** | `user:{id}:notifications`, `report:{id}:chat` (per active report) |
| **Org Member** | `user:{id}:notifications`, `org:{org_id}:activity` |
| **Triage Staff** | `user:{id}:notifications`, `triage:queue` |
| **Admin** | `user:{id}:notifications`, `system:presence`, `admin:alerts` |

---

## 4. Message Frame Format

All WebSocket frames use a consistent JSON envelope:

```json
{
  "event": "string",
  "channel": "string",
  "payload": {},
  "timestamp": "ISO-8601"
}
```

### Supported Event Types

| Event | Direction | Description |
|---|---|---|
| `notification` | Server → Client | In-app alert (report status, KYC update, payout) |
| `queue_update` | Server → Client | Triage queue addition/removal/reassignment |
| `chat_message` | Bidirectional | Report thread message |
| `presence` | Server → Client | User online/offline status change |
| `heartbeat` | Bidirectional | Keep-alive ping/pong |
| `system_alert` | Server → Client | Admin broadcast (maintenance, toggle changes) |

---

## 5. Reconnection Strategy

Clients implement exponential backoff reconnection:

| Attempt | Delay |
|---|---|
| 1 | 1 second |
| 2 | 2 seconds |
| 3 | 4 seconds |
| 4 | 8 seconds |
| 5+ | 15 seconds (max) |

After 5 failed attempts, the client shows a "Connection Lost" banner and retries every 30 seconds.

---

## 6. Backend Implementation

```python
# cypher-backend/app/routers/websocket.py
@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(...)):
    user = validate_ws_token(token)
    if not user:
        await websocket.close(code=4001)
        return
    
    await websocket.accept()
    await register_presence(user.id, status="ONLINE")
    
    try:
        async for message in redis_subscribe(f"user:{user.id}:*"):
            await websocket.send_json(message)
    except WebSocketDisconnect:
        await register_presence(user.id, status="OFFLINE")
```
