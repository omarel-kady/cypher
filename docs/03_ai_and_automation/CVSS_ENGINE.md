# CVSS Engine — Consensus Severity Scoring

## Document Metadata
- **Type:** Technical Reference
- **Tags:** `cvss`, `scoring`, `consensus`, `nim`, `severity`, `rule-engine`, `stable-ml-baseline`
- **Related Links:** [SEVERITY_PREDICTION.md](SEVERITY_PREDICTION.md), [AI_PIPELINES.md](AI_PIPELINES.md), [AI_ML.md](AI_ML.md)
- **Last Updated:** 2026-06-14

---

## 1. Consensus Architecture (3-Layer)

```mermaid
graph TD
    Rules[Layer 1: Security Rules Engine] --> Consensus[Consensus Resolution]
    ML[Layer 2: Calibrated SGDClassifier] --> Consensus
    NIM[Layer 3: NVIDIA NIM CVSS Score] --> Consensus
    Consensus --> Final[Final ai_severity + ai_cvss]
    Final --> Triage[Triage Queue with Priority]
```

The 3-layer architecture replaced the older weighted-average formula in the `stable-ml-baseline` refactoring. Rules now act as a **minimum severity floor** rather than as a weight in a formula.

---

## 2. CVSS v3.1 Score Mapping

| CVSS Score | Severity Rating | Priority Level |
|---|---|---|
| 9.0 – 10.0 | CRITICAL | P1 — Immediate |
| 7.0 – 8.9 | HIGH | P2 — Urgent |
| 4.0 – 6.9 | MEDIUM | P3 — Normal |
| 0.1 – 3.9 | LOW | P4 — Low |
| 0.0 | NONE | P5 — FYI |

---

## 3. Consensus Resolution Algorithm

```
base_severity = ML prediction (if available) else NIM severity else "LOW"
base_cvss     = NIM numeric CVSS (if available) else severity-to-CVSS map

if Rule Engine triggered AND rule_severity > base_severity:
    final_severity = rule_severity
    final_cvss     = rule_cvss
    consensus_source = "RULE"
else:
    final_severity = base_severity
    final_cvss     = base_cvss
    consensus_source = "ML" or "NIM" or "DEFAULT"
```

### Severity-to-CVSS Mapping (when NIM is unavailable)
| Severity | Mapped CVSS |
|---|---|
| CRITICAL | 9.5 |
| HIGH | 7.5 |
| MEDIUM | 5.5 |
| LOW | 3.0 |
| NONE | 0.0 |

---

## 4. Security Rules — Full Pattern Map

All patterns in `SECURITY_RULES` dict (`ai_service.py`):

| Pattern | Floor Severity | Floor CVSS |
|---------|---------------|------------|
| `remote code execution` | CRITICAL | 9.5 |
| `rce` | CRITICAL | 9.5 |
| `command injection` | CRITICAL | 9.5 |
| `sql injection` | CRITICAL | 9.0 |
| `sqli` | CRITICAL | 9.0 |
| `authentication bypass` | CRITICAL | 9.0 |
| `auth bypass` | CRITICAL | 9.0 |
| `account takeover` | CRITICAL | 9.0 |
| `ato` | CRITICAL | 9.0 |
| `arbitrary file upload` | CRITICAL | 9.0 |
| `insecure deserialization` | CRITICAL | 9.0 |
| `jwt forgery` | CRITICAL | 9.0 |
| `admin access` | CRITICAL | 9.0 |
| `admin takeover` | CRITICAL | 9.0 |
| `ssrf internal` | HIGH | 8.0 |
| `server-side request forgery` | HIGH | 7.5 |
| `ssrf` | HIGH | 7.5 |
| `arbitrary file read` | HIGH | 7.5 |
| `path traversal` | HIGH | 7.5 |
| `local file inclusion` | HIGH | 7.5 |
| `lfi` | HIGH | 7.5 |
| `xxe` | HIGH | 7.5 |
| `xml external entity` | HIGH | 7.5 |
| `privilege escalation` | HIGH | 8.0 |
| `privesc` | HIGH | 8.0 |
| `sensitive data exposure` | HIGH | 7.5 |
| `idor` | HIGH | 7.0 |
| `bola` | HIGH | 7.0 |
| `insecure direct object` | HIGH | 7.0 |
| `diagnostic tool executes commands` | CRITICAL | 9.5 |
| `admin panel accessible without login` | CRITICAL | 9.5 |
| `reset token predictable` | CRITICAL | 9.0 |
| `impersonate another user` | CRITICAL | 9.0 |
| `changing the number in the url` | HIGH | 7.5 |
| `other users' data became visible` | HIGH | 7.5 |

Additionally, `feature_extraction.py` extracts **conversational features** from natural language descriptions and infers vulnerability types:
- `RCE`, `RCE_UPLOAD`, `BUSINESS_LOGIC_SEVERE` → CRITICAL 9.5
- `SQLI`, `AUTH_BYPASS` → CRITICAL 9.0
- `PATH_TRAVERSAL`, `IDOR_SEVERE`, `SSRF` → HIGH 7.5

---

## 5. Authority Hierarchy (Conflict Resolution)

```mermaid
graph TD
    Staff[Staff Manual Assignment] --> |Always Final| Done[Triage Decision]
    RuleEngine[Rule Engine Floor] --> Consensus
    ML[ML Calibrated Prediction] --> Consensus
    NIM[NIM CVSS Score] --> Consensus
    Consensus --> |Rule wins if higher| Final[ai_severity]
```

**Override priority (highest to lowest):**
1. Staff manual severity assignment (always final — stored as `triage_decision` + `final_severity`)
2. Security Rules Engine (floor — enforced if strictly higher than ML)
3. ML Calibrated Classifier prediction (base severity)
4. NIM numeric CVSS (source of the CVSS number, secondary severity reference)
5. Default fallback (LOW, CVSS 4.0)

---

## 6. NIM CVSS Prompt Template

```
You are a security expert. Analyze the following vulnerability and estimate a CVSS v3.1 base score.

Bug Type: {bug_type}
CWE: {cwe}
Description: {description}

Respond with:
1. CVSS Base Score (0.0-10.0)
2. Severity Rating (CRITICAL/HIGH/MEDIUM/LOW/NONE)
3. Brief reasoning (2-3 sentences)
4. Confidence (0.0-1.0)
```

---

## 7. Consensus Source Values

| `consensus_source` Value | Meaning |
|---|---|
| `RULE` | Rule Engine triggered and enforced a higher severity floor |
| `ML` | ML prediction used as final (rule didn't trigger or ML was higher) |
| `NIM` | No ML output; NIM severity used as base |
| `DEFAULT` | No ML, no NIM, no rule triggered; fallback LOW/4.0 used |
