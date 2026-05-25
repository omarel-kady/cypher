# Queue Sync — Triage Queue Real-Time Synchronization

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `queue`, `triage`, `sync`, `redis`, `realtime`
- **Related Links:** [TRIAGE.md](../02_platform_modules/TRIAGE.md), [WEBSOCKETS.md](WEBSOCKETS.md)
- **Last Updated:** 2026-05-23

---

## 1. Queue Sync Architecture

```mermaid
graph TD
    Submit[Report Submitted] --> Celery[Celery AI Pipeline]
    Celery --> DB[(PostgreSQL — triage table)]
    Celery --> Redis[Redis Pub/Sub: triage:queue]
    Redis --> WS1[Staff A WebSocket]
    Redis --> WS2[Staff B WebSocket]
    Redis --> WS3[Staff C WebSocket]
    WS1 --> UI1[Dashboard Table Update]
    WS2 --> UI2[Dashboard Table Update]
    WS3 --> UI3[Dashboard Table Update]
```

---

## 2. Queue Event Types

| Event | Trigger | Payload |
|---|---|---|
| `queue_add` | AI pipeline completes — report enters triage | `{ report_id, severity, ai_score, program_id }` |
| `queue_assign` | Auto-assign or manual claim by staff | `{ report_id, assigned_to, timestamp }` |
| `queue_reassign` | Admin moves report to different staff | `{ report_id, from_staff, to_staff }` |
| `queue_remove` | Staff completes triage decision | `{ report_id, decision, timestamp }` |
| `queue_priority_change` | AI confidence update or admin override | `{ report_id, old_priority, new_priority }` |

---

## 3. Auto-Assignment Algorithm

When a new report enters triage, the system assigns it using a load-balanced round-robin with severity weighting:

```
1. Fetch all active triage staff with status = ONLINE
2. Calculate current load: active_reports_count per staff
3. Weight by specialty match (if staff has tagged expertise areas)
4. Assign to staff with lowest weighted load
5. If all staff equal → round-robin by last assignment timestamp
6. If no staff online → queue as UNASSIGNED (admin alert triggered)
```

---

## 4. Queue Ordering Rules

The triage dashboard sorts the queue by:

| Priority | Sort Logic |
|---|---|
| 1 (Highest) | `CRITICAL` severity + high AI confidence |
| 2 | `HIGH` severity |
| 3 | `MEDIUM` severity |
| 4 | `LOW` severity |
| 5 (Lowest) | `INFORMATIONAL` severity |

Within the same priority tier, reports are ordered by submission timestamp (oldest first — FIFO).

---

## 5. Stale Report Detection

Reports sitting unassigned or in-progress for too long trigger escalation:

| Threshold | Action |
|---|---|
| Unassigned > 2 hours | Admin notification |
| In-progress > 24 hours | Reassignment alert |
| NEEDS_INFO no response > 7 days | Auto-close as REJECTED |
