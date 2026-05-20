# Notifications — Multi-Channel Alert System

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `notifications`, `email`, `sms`, `twilio`, `resend`, `in-app`
- **Related Links:** [WEBSOCKETS.md](WEBSOCKETS.md), [COMMUNICATIONS.md](../02_platform_modules/COMMUNICATIONS.md)
- **Last Updated:** 2026-05-20

---

## 1. Notification Channels

```mermaid
graph TD
    Event[Platform Event] --> Router[Notification Router]
    Router --> InApp[In-App WebSocket]
    Router --> Email[Email via SMTP / Resend]
    Router --> SMS[SMS via Twilio]
    Router --> WhatsApp[WhatsApp via Twilio]
    Router --> DB[(PostgreSQL notifications table)]
```

---

## 2. Channel Priority Matrix

| Event Type | In-App | Email | SMS | WhatsApp |
|---|:---:|:---:|:---:|:---:|
| Report status change | ✅ | ✅ | ❌ | ❌ |
| KYC approved/rejected | ✅ | ✅ | ✅ | ❌ |
| Payout completed | ✅ | ✅ | ✅ | ✅ |
| New application received | ✅ | ✅ | ❌ | ❌ |
| VPN session revoked | ✅ | ✅ | ✅ | ❌ |
| System maintenance | ✅ | ✅ | ❌ | ❌ |
| MFA verification code | ❌ | ✅ | ✅ | ✅ |
| Password reset | ❌ | ✅ | ❌ | ❌ |
| Dispute filed | ✅ | ✅ | ❌ | ❌ |

---

## 3. Email Providers

### A. Gmail SMTP (Primary)
```env
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your@gmail.com
MAIL_PASSWORD=your-app-password
```

### B. Resend API (Alternative — takes priority if configured)
```env
RESEND_API_KEY=re_xxxxxxxxxxxx
```

**Fallback logic:** If `RESEND_API_KEY` is set, all emails route through Resend. Otherwise, fall back to SMTP.

---

## 4. Twilio Integration

```env
TWILIO_ACCOUNT_SID=ACxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxx
TWILIO_FROM_NUMBER=+1234567890
TWILIO_VERIFY_SERVICE_SID=VAxxxxxxxx
```

- **SMS:** Used for MFA codes and critical alerts (KYC, payouts)
- **WhatsApp:** Used for MFA codes and high-priority financial alerts
- **Rate Limit:** Max 5 SMS per user per hour (abuse prevention)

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
| `success` | Green | ✅ |
| `warning` | Orange | ⚠️ |
| `error` | Red | ❌ |
| `info` | Blue | ℹ️ |
| `system` | Purple | 🔔 |

---

## 6. Notification Preferences

Users can configure per-channel preferences in Settings:

| Setting | Default |
|---|---|
| In-app notifications | Always ON (cannot disable) |
| Email notifications | ON |
| SMS notifications | OFF (opt-in) |
| WhatsApp notifications | OFF (opt-in) |
