# Notifications - Multi-Channel Alert System

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `notifications`, `email`, `sms`, `firebase`, `resend`, `in-app`
- **Related Links:** [WEBSOCKETS.md](WEBSOCKETS.md), [COMMUNICATIONS.md](../02_platform_modules/COMMUNICATIONS.md)
- **Last Updated:** 2026-05-20

---

## 1. Notification Channels

```mermaid
graph TD
    Event[Platform Event] --> Router[Notification Router]
    Router --> InApp[In-App WebSocket]
    Router --> Email[Email via SMTP / Resend]
    Router --> SMS[SMS via Firebase Phone Auth]
    Router --> DB[(PostgreSQL notifications table)]
```

---

## 2. Channel Priority Matrix

| Event Type | In-App | Email | SMS |
|---|:---:|:---:|:---:|
| Report status change | Yes | Yes | No |
| KYC approved/rejected | Yes | Yes | Yes |
| Payout completed | Yes | Yes | Yes |
| New application received | Yes | Yes | No |
| VPN session revoked | Yes | Yes | Yes |
| System maintenance | Yes | Yes | No |
| MFA verification code | No | Yes | Yes |
| Password reset | No | Yes | No |
| Dispute filed | Yes | Yes | No |

---

## 3. Email Providers

### A. Gmail SMTP

```env
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your@gmail.com
MAIL_PASSWORD=your-app-password
```

### B. Resend API

```env
RESEND_API_KEY=re_xxxxxxxxxxxx
```

If `RESEND_API_KEY` is set, email delivery uses Resend. Otherwise it falls back to SMTP.

---

## 4. SMS Delivery

SMS-based verification is handled through Firebase Phone Auth.

- **Primary Use:** phone verification and SMS MFA login
- **Backend Validation:** Firebase ID tokens are verified server-side
- **Backend Config:** `FIREBASE_SERVICE_ACCOUNT_JSON`
- **Client Flow:** the frontend triggers the Firebase challenge and submits the resulting token to the backend

---

## 5. In-App Notification Schema

```json
{
  "id": "uuid",
  "user_id": "uuid",
  "title": "Report Accepted",
  "message": "Your report RPT-2024-0042 has been accepted.",
  "type": "success",
  "read": false,
  "link": "/researcher/reports/uuid",
  "created_at": "2026-05-20T18:37:00Z"
}
```

### Notification Types

| Type | Color | Icon |
|---|---|---|
| `success` | Green | Check |
| `warning` | Orange | Alert |
| `error` | Red | X |
| `info` | Blue | Info |
| `system` | Purple | Bell |

---

## 6. Notification Preferences

Users can configure per-channel preferences in Settings:

| Setting | Default |
|---|---|
| In-app notifications | Always ON (cannot disable) |
| Email notifications | ON |
| SMS notifications | OFF (opt-in) |
