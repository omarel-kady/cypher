# Communications — Messaging, Comments & Notification System

## Document Metadata
- **Type:** Module Reference
- **Tags:** `communications`, `chat`, `messaging`, `comments`, `notifications`
- **Related Links:** [NOTIFICATIONS.md](../05_realtime_and_events/NOTIFICATIONS.md), [WEBSOCKETS.md](../05_realtime_and_events/WEBSOCKETS.md)
- **Last Updated:** 2026-05-20

---

## 1. Communication Channels

```mermaid
graph TD
    RC[Report Comments] --> Thread[Threaded Discussion]
    IC[Internal Comments] --> Staff[Staff-Only Thread]
    Chat[Report Chat] --> WS[Real-Time WebSocket]
    Notif[System Notifications] --> Multi[Email + SMS + In-App]
```

---

## 2. Report Comments (Threaded)

Report threads allow structured conversation between researcher, org, and triage staff:

| Visibility | Participants | Use Case |
|---|---|---|
| **Public Thread** | Researcher + Org + Staff | Questions, clarifications, PoC updates |
| **Internal Thread** | Org + Staff only | Private review notes, hidden from researcher |

### Comment Schema
```json
{
  "id": "uuid",
  "report_id": "uuid",
  "author_id": "uuid",
  "author_role": "researcher",
  "content": "Updated PoC with video demonstrating the exploit.",
  "is_internal": false,
  "attachments": ["file-uuid-1"],
  "created_at": "2026-05-20T18:45:00Z",
  "edited_at": null
}
```

### Rules
- Comments support Markdown formatting
- Attachments follow same size/type rules as report attachments
- Editing allowed within 15 minutes of posting
- Deletion not allowed (soft-delete with `[Comment Removed]` placeholder)

---

## 3. Secure Messaging Rules

| Rule | Description |
|---|---|
| **No PII Sharing** | System warns if message contains patterns matching emails, phone numbers |
| **No External Links** | Links to external sites are flagged (allowed only in PoC context) |
| **Rate Limiting** | Max 30 messages per hour per user per report thread |
| **Content Filtering** | Basic profanity filter on public threads |
| **Audit Trail** | All messages logged in audit_logs table |

---

## 4. Notification Triggers from Communications

| Event | Notification Channels |
|---|---|
| New comment on your report | In-app + Email |
| Reply to your comment | In-app |
| Internal note added (staff) | In-app (staff only) |
| Researcher needs more info (staff request) | In-app + Email |
| Report status changed | In-app + Email |

---

## 5. Read/Unread Tracking

| Field | Description |
|---|---|
| `notification_id` | UUID of the notification |
| `user_id` | Target user |
| `read` | Boolean — false by default |
| `read_at` | Timestamp when user opened/clicked |

### API Endpoints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/notifications` | List notifications (paginated, newest first) |
| `GET` | `/notifications/unread/count` | Get unread count for badge |
| `PATCH` | `/notifications/{id}/read` | Mark single notification as read |
| `PATCH` | `/notifications/read-all` | Mark all notifications as read |

---

## 6. Email Templates

| Template | Trigger | Variables |
|---|---|---|
| `report_submitted` | New report submitted | `{researcher_name, report_title, program_name}` |
| `report_status_changed` | Status transition | `{report_title, old_status, new_status}` |
| `kyc_approved` | Admin approves KYC | `{user_name}` |
| `payout_completed` | Bounty credited | `{amount, report_title}` |
| `password_reset` | Reset requested | `{reset_link, expiry}` |
| `mfa_code` | MFA verification | `{code, expiry_minutes}` |
