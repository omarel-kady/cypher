# Reports — Vulnerability Report Management

## Document Metadata
- **Type:** Module Reference
- **Tags:** `reports`, `vulnerability`, `submission`, `cvss`, `evidence`
- **Related Links:** [REPORT_STATES.md](../08_flows_and_states/REPORT_STATES.md), [AI_PIPELINES.md](../03_ai_and_automation/AI_PIPELINES.md)
- **Last Updated:** 2026-05-23

---

## 1. Report Structure

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | String | Yes | Short vulnerability title |
| `description` | Text | Yes | Detailed description of the vulnerability |
| `vulnerability_type` | Enum | Yes | Category (SQLi, XSS, IDOR, etc.) |
| `severity` | Enum | No | Researcher's suggested severity (AI overrides) |
| `poc` | Text | Yes | Proof of Concept — step-by-step reproduction |
| `impact` | Text | Yes | Business impact assessment |
| `affected_url` | String | Yes | URL or IP where vulnerability exists |
| `attachments` | File[] | No | Screenshots, videos, logs (max 10MB each) |
| `program_id` | UUID | Yes | Target bounty program |

---

## 2. Submission Flow

```mermaid
graph TD
    Draft[Save as Draft] --> Edit[Edit Report]
    Edit --> Draft
    Edit --> Submit[Submit Report]
    Submit --> Validate{Validation}
    Validate -->|Fail| Error[Show validation errors]
    Validate -->|Pass| Queue[Enqueue for AI Pipeline]
    Queue --> AI[AI Analysis]
    AI --> Triage[Triage Queue]
```

### Validation Rules
- Title: 10–200 characters
- Description: minimum 50 characters
- PoC: minimum 30 characters
- At least one affected URL
- Program must be in PUBLISHED state
- Researcher must have ACTIVE application for the program

---

## 3. Evidence Handling

### Attachments
| Type | Max Size | Allowed Extensions |
|---|---|---|
| Images | 10 MB | `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp` |
| Videos | 50 MB | `.mp4`, `.webm`, `.mov` |
| Documents | 10 MB | `.pdf`, `.txt`, `.md` |
| Archives | 20 MB | `.zip` (scanned for malware) |

### Storage
- Files saved to `cypher-backend/uploads/reports/{report_id}/`
- Filenames sanitized and UUIDs assigned to prevent path traversal
- Files served via authenticated API endpoint — never directly accessible

---

## 4. CVSS Scoring Rules

Reports receive CVSS scores from three sources:

| Source | Weight | Notes |
|---|---|---|
| **Researcher Suggestion** | 0.0 (informational) | Shown but not used in calculations |
| **AI Pipeline** | Weighted consensus | NIM + MLP + Keywords |
| **Triage Staff** | Final authority | Can override any AI score |

### Severity → Bounty Mapping
The report's final severity determines the payout range from the program's reward structure:

| Final Severity | CVSS Range | Payout Tier |
|---|---|---|
| CRITICAL | 9.0 – 10.0 | Maximum bounty tier |
| HIGH | 7.0 – 8.9 | High bounty tier |
| MEDIUM | 4.0 – 6.9 | Medium bounty tier |
| LOW | 0.1 – 3.9 | Low bounty tier |
| INFORMATIONAL | 0.0 | No bounty (recognition only) |

---

## 5. Report Comments

Threaded communication between researcher, org, and triage staff:

| Field | Description |
|---|---|
| `author_id` | Comment author |
| `content` | Markdown-formatted text |
| `is_internal` | If true, visible only to org + staff (hidden from researcher) |
| `attachments` | Additional evidence files |
| `created_at` | Timestamp |

---

## 6. Report Lifecycle Summary

See [REPORT_STATES.md](../08_flows_and_states/REPORT_STATES.md) for the complete state machine diagram.
