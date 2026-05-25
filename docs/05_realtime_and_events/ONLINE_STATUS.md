# Online Status — User Presence Tracking

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `presence`, `online`, `offline`, `redis`, `status`
- **Related Links:** [WEBSOCKETS.md](WEBSOCKETS.md), [SESSION_MANAGEMENT.md](../04_security_and_vpn/SESSION_MANAGEMENT.md)
- **Last Updated:** 2026-05-23

---

## 1. Presence Architecture

```mermaid
graph LR
    Connect[WS Connect] --> Redis[Redis SET user:ID:presence ONLINE]
    Redis --> TTL[SET TTL = 90 seconds]
    Heartbeat[WS Heartbeat every 30s] --> Redis
    Disconnect[WS Disconnect] --> Del[Redis DEL user:ID:presence]
    Del --> Pub[Publish presence event OFFLINE]
```

---

## 2. Redis Key Schema

| Key Pattern | Value | TTL | Description |
|---|---|---|---|
| `presence:{user_id}` | `ONLINE` | 90 seconds | Active WebSocket connection |
| `presence:{user_id}:last_seen` | ISO-8601 timestamp | No TTL | Last activity timestamp |
| `presence:{user_id}:device` | `web` / `mobile` | 90 seconds | Connected device type |

---

## 3. Status Lifecycle

| Status | Condition |
|---|---|
| **ONLINE** | Active WebSocket connection + heartbeat within 90s |
| **IDLE** | No user interaction for 5 minutes (heartbeat still active) |
| **OFFLINE** | WebSocket disconnected or TTL expired |

---

## 4. Heartbeat Protocol

- Client sends `{"event": "heartbeat", "payload": {}}` every **30 seconds**
- Server responds with `{"event": "heartbeat", "payload": {"status": "ok"}}`
- Each heartbeat resets the Redis TTL to 90 seconds
- If 3 consecutive heartbeats are missed → server closes WebSocket and marks OFFLINE

---

## 5. Visibility Rules

| Viewer Role | Can See Presence Of |
|---|---|
| **Researcher** | Other researchers (leaderboard only) |
| **Org Member** | Assigned researchers in active programs |
| **Triage Staff** | All online triage staff + assigned researchers |
| **Admin** | All users globally |

---

## 6. Presence Events

Published on `system:presence` channel:

```json
{
  "event": "presence",
  "payload": {
    "user_id": "uuid",
    "status": "ONLINE",
    "role": "researcher",
    "device": "web",
    "timestamp": "2026-05-20T18:37:00Z"
  }
}
```
