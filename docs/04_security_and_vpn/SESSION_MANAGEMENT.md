# Session Management — Token Lifecycle & Anomaly Detection

## Document Metadata
- **Type:** Security Reference
- **Tags:** `session`, `jwt`, `tokens`, `anomaly`, `tracking`
- **Related Links:** [SECURITY.md](SECURITY.md), [ACCESS_CONTROL.md](ACCESS_CONTROL.md)
- **Last Updated:** 2026-05-23

---

## 1. Token Architecture

```mermaid
graph LR
    Login[Login + MFA] --> Access[Access Token 30 min]
    Login --> Refresh[Refresh Token 7 days]
    Access --> API[API Requests]
    Refresh --> Rotate[Token Refresh Endpoint]
    Rotate --> Access2[New Access Token]
    Rotate --> Refresh2[New Refresh Token]
```

---

## 2. Token Specifications

| Property | Access Token | Refresh Token |
|---|---|---|
| **Algorithm** | HS256 | HS256 |
| **Expiry** | 30 minutes | 7 days |
| **Storage (Client)** | Memory (Zustand store) | HttpOnly Secure Cookie |
| **Rotation** | Every 30 min | On each refresh |
| **Revocation** | Redis blacklist | Redis blacklist |

### Access Token Claims
```json
{
  "sub": "user-uuid",
  "role": "researcher",
  "status": "ACTIVE",
  "org_id": null,
  "iat": 1716220000,
  "exp": 1716221800
}
```

---

## 3. Session Tracking

Active sessions are tracked in Redis for anomaly detection:

| Redis Key | Value | TTL |
|---|---|---|
| `session:{user_id}:active` | `{ device, ip, login_at }` | 7 days |
| `session:{user_id}:count` | Integer (concurrent sessions) | 7 days |
| `token:blacklist:{jti}` | `1` | Until token expiry |

### Concurrent Session Limits
| Role | Max Sessions |
|---|---|
| Researcher | 3 |
| Org Member | 5 |
| Triage Staff | 2 |
| Admin | 2 |

Exceeding the limit → oldest session is automatically revoked.

---

## 4. Anomaly Detection Rules

| Anomaly | Detection | Action |
|---|---|---|
| **Geographic Impossible Travel** | Login from different country within 1 hour | Force MFA re-verification |
| **Rapid Token Refresh** | > 10 refreshes in 5 minutes | Blacklist all tokens, force re-login |
| **Multi-IP Session** | Same token used from > 2 IPs in 1 hour | Flag + admin notification |
| **Off-Hours Admin Login** | Admin login outside business hours | Extra MFA challenge |
| **Brute Force** | > 5 failed logins in 10 minutes | Lock account for 30 minutes |

---

## 5. Token Revocation Flow

```mermaid
graph TD
    Trigger[Revocation Trigger] --> Add[Add token JTI to Redis blacklist]
    Add --> TTL[Set TTL = remaining token lifetime]
    Trigger --> WS[Close active WebSocket connections]
    Trigger --> VPN[Revoke active VPN sessions]
```

### Revocation Triggers
- Admin suspends/bans user
- User changes password
- User explicitly logs out
- Anomaly detection fires
- Token refresh rotation (old token blacklisted)

---

## 6. Logout Flow

1. Client calls `POST /auth/logout`
2. Server adds access token JTI to Redis blacklist
3. Server deletes refresh token cookie
4. Server closes any active WebSocket connections for user
5. Client clears Zustand auth store + redirects to login
