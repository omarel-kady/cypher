# WebSockets & Event System Architecture

## Document Metadata
- **Type:** Technical Event & Realtime Reference
- **Tags:** `websockets`, `events`, `pub-sub`, `redis`, `realtime`
- **Related Links:** [ARCHITECTURE.md](ARCHITECTURE.md), [WEBSOCKETS.md](../05_realtime_and_events/WEBSOCKETS.md)
- **Last Updated:** 2026-05-23

---

## 📡 1. Overview
The Cypher platform employs an event-driven real-time communication stack. It coordinates instant updates across dashboard queues, messaging threads, system alerts, and online statuses.

```mermaid
graph TD
    Client[Browser Client] <-->|WebSocket Connection| WS[FastAPI WebSocket Router]
    WS <-->|Pub/Sub Subscribe| Redis[Redis Broker / Channel Registry]
    Worker[Celery Task Worker] -->|Publish Event| Redis
    API[FastAPI REST Router] -->|Publish Event| Redis
```

---

## 🌐 2. Redis Pub/Sub Channels
Cypher partitions WebSocket message routing using dedicated Redis channel namespaces:

| Channel Pattern | Subscriber | Description |
|---|---|---|
| `user:{user_id}:notifications` | Targeted User | Delivers in-app alerts, KYC updates, and payout approvals. |
| `org:{org_id}:activity` | Org Members | Live feeds of researcher applications, report submits, and payment status updates. |
| `triage:queue` | Triage Staff | Feeds live report submissions and auto-assignment events directly to triage panels. |
| `report:{report_id}:chat` | Chat Participants | Real-time chat messages between researchers and org triage members. |
| `system:presence` | Triage / Admins | Real-time presence logs tracking active connections. |

---

## 📄 3. Event Types & Payload Schemas

### A. Notification Event
Delivered on `user:{user_id}:notifications`.
```json
{
  "event": "notification",
  "payload": {
    "id": "u48b29c0-1122-3344-5566-778899aabbcc",
    "title": "Report Accepted",
    "message": "Your report on SQL injection has been verified and accepted.",
    "type": "success",
    "timestamp": "2026-05-20T18:33:00Z"
  }
}
```

### B. Triage Queue Sync Event
Delivered on `triage:queue` when a report moves queues.
```json
{
  "event": "queue_update",
  "payload": {
    "report_id": "r77b39c0-2233-4455-6677-8899aabbccdd",
    "action": "ASSIGNED",
    "assigned_to": "staff_member_uuid",
    "severity": "CRITICAL",
    "timestamp": "2026-05-20T18:33:05Z"
  }
}
```

### C. Presence Event
Delivered on `system:presence` when a user connects/disconnects.
```json
{
  "event": "presence",
  "payload": {
    "user_id": "u12b29c0-9988-7766-5544-332211aabbcc",
    "status": "ONLINE",
    "role": "researcher",
    "timestamp": "2026-05-20T18:33:10Z"
  }
}
```

---

## ⚡ 4. Real-time Trigger Rules
The event engine fires updates automatically on the following database model mutations:

1.  **Report Submission:** Triggers an `event_triage_alert` to update the triage dashboard counters.
2.  **KYC Approval:** Pushes a high-priority system notification to the researcher to download WireGuard configurations.
3.  **Chat Thread Message:** Pushes message payloads to both the researcher and organization staff, bypassing database polls.
4.  **Escrow Payout Release:** Updates the researcher's wallet layout and the organization's debit ledger in real-time.
