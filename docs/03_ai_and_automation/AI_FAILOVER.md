# AI Failover — Degraded Operation & Manual Fallback

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `ai`, `failover`, `fallback`, `degraded`, `manual-review`
- **Related Links:** [AI_PIPELINES.md](AI_PIPELINES.md), [AI_CONFIDENCE_SYSTEM.md](AI_CONFIDENCE_SYSTEM.md)
- **Last Updated:** 2026-05-23

---

## 1. Failover Architecture

```mermaid
graph TD
    Report[Report Submitted] --> Check1{NIM API Available?}
    Check1 -->|Yes| NIM[Full AI Pipeline]
    Check1 -->|No| Check2{Local NLP Available?}
    Check2 -->|Yes| LocalOnly[Local NLP Only Mode]
    Check2 -->|No| Manual[Manual Review Mode]
    
    NIM --> Triage[Triage Queue]
    LocalOnly --> Triage
    Manual --> Triage
```

---

## 2. Degradation Levels

| Level | Name | Condition | Available Features |
|---|---|---|---|
| **0** | Full AI | NIM + NLP + TF-IDF all operational | All AI features active |
| **1** | NIM Degraded | NIM unavailable or rate-limited | Local NLP severity + TF-IDF duplicates |
| **2** | NLP Degraded | NIM down + local model load failure | TF-IDF duplicates only + keyword regex |
| **3** | Manual Mode | All AI systems unavailable | No AI — staff manually sets everything |

---

## 3. NIM Failover Triggers

| Trigger | Detection | Action |
|---|---|---|
| `NVIDIA_API_KEY` not set | Startup config check | Skip NIM permanently — Level 1 |
| `nim:enabled` = false (Redis) | Admin toggle | Skip NIM — Level 1 |
| NIM API HTTP 429 | Rate limit response | Queue for next hour — use NLP only |
| NIM API HTTP 5xx | Server error | Retry 2x with backoff — then Level 1 |
| NIM API timeout (30s) | No response | Retry 1x — then Level 1 |
| NIM response parse failure | Invalid JSON | Log error — use NLP only |

---

## 4. NLP Failover Triggers

| Trigger | Detection | Action |
|---|---|---|
| Model file missing | `FileNotFoundError` on load | Auto-download from HuggingFace |
| Model load OOM | `RuntimeError` | Log — fall to Level 2 |
| Inference timeout (10s) | No output | Retry 1x — then Level 2 |
| Celery worker crash | Worker heartbeat lost | Worker auto-restarts — task re-queued |

---

## 5. Manual Review Mode (Level 3)

When all AI is unavailable:

1. Reports still enter triage queue — marked with `ai_status: UNAVAILABLE`
2. Staff sees warning banner: "AI analysis unavailable — manual severity required"
3. Staff must manually:
   - Set severity (CRITICAL/HIGH/MEDIUM/LOW/INFO)
   - Set CVSS score (0.0–10.0)
   - Check for duplicates manually
4. No AI confidence scores displayed
5. System logs incident for admin review

---

## 6. Redis Failover Controls

| Redis Key | Type | Description |
|---|---|---|
| `nim:enabled` | Boolean | Master toggle for NIM API |
| `nim:status` | String | `HEALTHY` / `DEGRADED` / `DOWN` |
| `nlp:enabled` | Boolean | Master toggle for local NLP |
| `nlp:status` | String | `HEALTHY` / `DEGRADED` / `DOWN` |
| `ai:mode` | Integer | Current degradation level (0–3) |
| `ai:last_failure` | ISO-8601 | Timestamp of last AI failure |

---

## 7. Recovery

When a failed service recovers:

1. Health check detects service is back (automated ping every 60s)
2. Redis status updated to `HEALTHY`
3. Degradation level decremented
4. Admin notification: "NIM/NLP service restored"
5. Queued reports that received partial analysis are **not** re-processed (staff decision stands)
