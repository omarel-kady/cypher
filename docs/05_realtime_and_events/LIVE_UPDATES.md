# Live Updates — Real-Time UI Refresh Architecture

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `live-updates`, `ui`, `zustand`, `tanstack-query`, `realtime`
- **Related Links:** [WEBSOCKETS.md](WEBSOCKETS.md), [ARCHITECTURE.md](../01_core_system/ARCHITECTURE.md)
- **Last Updated:** 2026-05-20

---

## 1. Update Flow

```mermaid
graph LR
    WS[WebSocket Message] --> Handler[Event Handler]
    Handler --> ZS[Zustand Store Update]
    Handler --> TQ[TanStack Query Cache Invalidation]
    ZS --> UI[React Component Re-render]
    TQ --> UI
```

---

## 2. Event-to-UI Mapping

| WebSocket Event | UI Action | Store Affected |
|---|---|---|
| `notification` | Badge counter increment + toast popup | `uiStore.notifications` |
| `queue_update` | Triage table row insert/update/remove | TanStack `triageQueue` query |
| `chat_message` | New message bubble in thread | TanStack `reportChat` query |
| `presence` | Green/grey dot on user avatar | `uiStore.presenceMap` |
| `report_status_change` | Status badge update on report card | TanStack `reports` query |
| `payout_completed` | Wallet balance refresh + success toast | TanStack `wallet` query |
| `system_alert` | Full-width banner at dashboard top | `uiStore.systemAlert` |

---

## 3. Zustand Store Integration

```javascript
// store/uiStore.js
const useUIStore = create((set) => ({
  unreadCount: 0,
  presenceMap: {},
  systemAlert: null,

  incrementUnread: () => set((s) => ({ unreadCount: s.unreadCount + 1 })),
  setPresence: (userId, status) =>
    set((s) => ({ presenceMap: { ...s.presenceMap, [userId]: status } })),
  setSystemAlert: (alert) => set({ systemAlert: alert }),
  clearSystemAlert: () => set({ systemAlert: null }),
}));
```

---

## 4. TanStack Query Cache Invalidation

When a WebSocket event arrives that affects server data, we invalidate the relevant query cache to trigger a background refetch:

```javascript
// hooks/useWebSocket.js
const queryClient = useQueryClient();

socket.onmessage = (event) => {
  const { event: type, payload } = JSON.parse(event.data);
  
  switch (type) {
    case 'queue_update':
      queryClient.invalidateQueries({ queryKey: ['triageQueue'] });
      break;
    case 'chat_message':
      queryClient.invalidateQueries({ queryKey: ['reportChat', payload.report_id] });
      break;
    case 'payout_completed':
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      break;
  }
};
```

---

## 5. Optimistic Updates

For chat messages, we apply optimistic updates to avoid latency:

1. User sends message → immediately appended to local TanStack cache
2. REST POST fires in background
3. If POST fails → optimistic entry rolled back, error toast shown
4. WebSocket confirmation from server replaces optimistic entry with server-confirmed version

---

## 6. Polling Fallback

If WebSocket connection fails after max retries, the frontend falls back to polling:

| Query | Poll Interval |
|---|---|
| Notifications | 15 seconds |
| Triage Queue | 10 seconds |
| Chat Messages | 5 seconds |
| Wallet Balance | 60 seconds |
