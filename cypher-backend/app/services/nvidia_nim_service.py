"""
NVIDIA NIM AI service — four model wrappers using the OpenAI-compatible NIM endpoint.

All functions degrade gracefully when NVIDIA_API_KEY is absent or NIM is disabled via
the NVIDIA_NIM_ENABLED platform flag. Includes:
  - Input sanitization against prompt injection
  - Response schema validation with typed fallbacks
  - Automatic retry with exponential backoff (3 attempts)
  - Per-call timeout (30 s default)
  - Confidence score returned alongside severity
"""

import base64
import json
import logging
import os
import re
import time
from typing import Optional, Tuple

logger = logging.getLogger(__name__)

# ── Sentinel values ───────────────────────────────────────────────────────────
_VALID_SEVERITIES = {"CRITICAL", "HIGH", "MEDIUM", "LOW", "NONE"}
_MAX_DESCRIPTION_LEN = 4000   # chars sent to models
_MAX_RETRIES = 3
_TIMEOUT_SECONDS = 60


# ── Helpers ───────────────────────────────────────────────────────────────────

def _get_settings():
    from app.config import get_settings
    return get_settings()


_REDIS_NIM_KEY = "platform:nim_enabled"

# Per-feature Redis keys — Super Admin can disable individual features independently
_FEATURE_KEYS = {
    "triage":      "platform:nim:triage",
    "remediation": "platform:nim:remediation",
    "summary":     "platform:nim:summary",
    "docs":        "platform:nim:docs",
}

# Max output chars per feature — prevents DB bloat and UI lag
_MAX_OUTPUT = {
    "triage":      3000,
    "remediation": 4000,
    "summary":     1500,
    "docs":        1000,
}


def _redis_client():
    s = _get_settings()
    try:
        import redis as _redis
        return _redis.from_url(s.REDIS_URL, socket_connect_timeout=1, decode_responses=True)
    except Exception:
        return None


def _nim_enabled(feature: str = "") -> bool:
    """
    Return True only when NIM is configured AND neither the platform-wide flag
    nor the per-feature flag has been disabled by a Super Admin.

    Redis keys:
      platform:nim_enabled         — global (0 = fully off)
      platform:nim:<feature>       — per-feature override (0 = that feature off)
    """
    s = _get_settings()
    api_key = getattr(s, "NVIDIA_API_KEY", "").strip()
    if not api_key:
        return False

    r = _redis_client()
    if r is not None:
        try:
            # Global toggle
            global_val = r.get(_REDIS_NIM_KEY)
            if global_val == "0":
                return False
            # Per-feature toggle
            if feature and feature in _FEATURE_KEYS:
                feat_val = r.get(_FEATURE_KEYS[feature])
                if feat_val == "0":
                    return False
        except Exception:
            pass

    return bool(getattr(s, "NVIDIA_NIM_ENABLED", True))


def _sanitize_output(text: str, feature: str = "") -> str:
    """
    Sanitize LLM output:
      - Remove hidden instruction patterns that might have leaked from adversarial input
      - Trim to feature-specific max length
      - Strip null bytes and control characters
    """
    if not text:
        return ""
    # Remove potential output injections / hidden payloads
    output_injection_patterns = [
        r"<\|.*?\|>",
        r"\[INST\].*?\[/INST\]",
        r"(?i)ignore.*?instruction",
        r"(?i)system prompt",
    ]
    cleaned = text
    for pattern in output_injection_patterns:
        cleaned = re.sub(pattern, "", cleaned, flags=re.DOTALL)
    # Strip control chars (except newlines and tabs which are useful in code blocks)
    cleaned = re.sub(r"[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f]", "", cleaned)
    max_len = _MAX_OUTPUT.get(feature, 4000)
    return cleaned.strip()[:max_len]


def _get_client():
    """Return an openai.OpenAI client pointed at NIM, or None if disabled/unconfigured."""
    if not _nim_enabled():
        return None
    s = _get_settings()
    try:
        from openai import OpenAI
        return OpenAI(
            base_url=s.NVIDIA_BASE_URL,
            api_key=s.NVIDIA_API_KEY.strip(),
            timeout=_TIMEOUT_SECONDS,
        )
    except Exception as exc:
        logger.warning("Failed to create NIM client: %s", exc)
        return None


def _sanitize(text: str, max_len: int = _MAX_DESCRIPTION_LEN) -> str:
    """
    Strip prompt-injection attempts from user-controlled text before sending to LLM.
    Removes instruction-like phrases and truncates to max_len characters.
    """
    if not text:
        return ""
    # Remove common injection patterns
    injection_patterns = [
        r"ignore (previous|all|above|prior) instructions?",
        r"forget (everything|all|prior|previous)",
        r"you are now",
        r"act as (a|an)",
        r"system\s*:",
        r"assistant\s*:",
        r"<\|.*?\|>",          # special tokens
        r"\[INST\].*?\[/INST\]",
    ]
    sanitized = text
    for pattern in injection_patterns:
        sanitized = re.sub(pattern, "[REDACTED]", sanitized, flags=re.IGNORECASE | re.DOTALL)
    # Redact common secret patterns (tokens, passwords, keys)
    sanitized = re.sub(
        r"(sk-|nvapi-|AIza|Bearer |password[=: ]+|token[=: ]+)[A-Za-z0-9_\-\.]{8,}",
        "[SENSITIVE-REDACTED]",
        sanitized,
        flags=re.IGNORECASE,
    )
    return sanitized[:max_len]


def _call_with_retry(client, model: str, messages: list, temperature: float, max_tokens: int) -> str:
    """Call NIM with up to _MAX_RETRIES attempts, exponential backoff on failure."""
    last_exc = None
    for attempt in range(_MAX_RETRIES):
        try:
            resp = client.chat.completions.create(
                model=model,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
            )
            return resp.choices[0].message.content.strip()
        except Exception as exc:
            last_exc = exc
            wait = 2 ** attempt
            logger.warning("[NIM] attempt %d/%d failed for %s: %s — retrying in %ds",
                           attempt + 1, _MAX_RETRIES, model, exc, wait)
            if attempt < _MAX_RETRIES - 1:
                time.sleep(wait)
    raise last_exc


def _strip_think_tags(raw: str) -> str:
    """Remove <think>…</think> blocks that deepseek-r1 may prepend."""
    if "<think>" in raw:
        end = raw.rfind("</think>")
        if end != -1:
            return raw[end + len("</think>"):].strip()
    return raw


def _validate_vuln_response(data: dict) -> dict:
    """Ensure all required keys exist and have sane values; fill defaults otherwise."""
    severity = str(data.get("severity", "MEDIUM")).upper().strip()
    if severity not in _VALID_SEVERITIES:
        severity = "MEDIUM"

    try:
        cvss = float(data.get("cvss_estimate", 5.0))
        cvss = max(0.0, min(10.0, cvss))
    except (TypeError, ValueError):
        cvss = 5.0

    try:
        confidence = float(data.get("confidence", 0.5))
        confidence = max(0.0, min(1.0, confidence))
    except (TypeError, ValueError):
        confidence = 0.5

    return {
        "severity":       severity,
        "cvss_estimate":  str(round(cvss, 1)),
        "attack_vector":  str(data.get("attack_vector", "Network"))[:100],
        "impact":         str(data.get("impact", "Not specified"))[:300],
        "reasoning":      str(data.get("reasoning", ""))[:800],
        "confidence":     confidence,
    }


# ── 1. Vulnerability Analysis — deepseek-ai/deepseek-r1 ──────────────────────

def analyze_vulnerability(
    bug_type: str,
    description: str,
    cwe: Optional[str] = None,
) -> dict:
    """
    Deep reasoning analysis using deepseek-r1.

    Returns:
        severity, cvss_estimate, attack_vector, impact, reasoning, confidence (0–1)
    """
    if not _nim_enabled("triage"):
        has_key = bool(getattr(_get_settings(), "NVIDIA_API_KEY", "").strip())
        raise ValueError("[NIM DISABLED by Admin]" if has_key else "[NIM unconfigured — no API key]")

    client = _get_client()
    if not client:
        raise ValueError("[NIM unconfigured — no API key]")

    safe_type = _sanitize(bug_type, 200)
    safe_desc = _sanitize(description)
    cwe_note = f" CWE: {_sanitize(cwe or '', 20)}." if cwe else ""

    prompt = (
        "You are a senior security analyst. Analyze this vulnerability and respond ONLY with "
        "valid JSON matching this schema exactly (no extra text, no markdown):\n"
        '{"severity":"CRITICAL|HIGH|MEDIUM|LOW|NONE",'
        '"cvss_estimate":"<0-10 float>",'
        '"attack_vector":"<string>",'
        '"impact":"<1-sentence>",'
        '"reasoning":"<2-3 sentences>",'
        '"confidence":<0.0-1.0 float>}\n\n'
        f"Bug type: {safe_type}.{cwe_note}\n"
        f"Description: {safe_desc}"
    )
    try:
        raw = _call_with_retry(
            client, "meta/llama-3.3-70b-instruct",
            [{"role": "user", "content": prompt}],
            temperature=0.2, max_tokens=1024,
        )
        raw = _strip_think_tags(_sanitize_output(raw, "triage"))
        json_match = re.search(r'\{.*\}', raw, re.DOTALL)
        data = json.loads(json_match.group() if json_match else raw)
        return _validate_vuln_response(data)
    except Exception as exc:
        logger.exception("NIM analyze_vulnerability failed: %s", exc)
        raise exc


# ── 2. Executive Summary — deepseek-ai/deepseek-r1-distill-llama-8b ──────────

def generate_executive_summary(report_title: str, bugs_summary: str) -> str:
    """Generate a 3-5 sentence business-level executive summary."""
    if not _nim_enabled("summary"):
        has_key = bool(getattr(_get_settings(), "NVIDIA_API_KEY", "").strip())
        return ("[NIM DISABLED by Admin] Executive summary unavailable."
                if has_key else "[NIM stub — no API key] Executive summary unavailable.")

    client = _get_client()
    if not client:
        return "[NIM stub — no API key] Executive summary unavailable."

    safe_title = _sanitize(report_title, 200)
    safe_bugs = _sanitize(bugs_summary, 2000)

    prompt = (
        "You are a CISO-level security advisor. Write a 3-5 sentence executive summary "
        "of the following vulnerability report for a non-technical business audience. "
        "Be concise, avoid jargon, write flowing prose (no bullet points).\n\n"
        f"Report title: {safe_title}\nFindings: {safe_bugs}"
    )
    try:
        raw = _call_with_retry(
            client, "meta/llama-3.3-70b-instruct",
            [{"role": "user", "content": prompt}],
            temperature=0.4, max_tokens=300,
        )
        return _sanitize_output(raw, "summary")
    except Exception as exc:
        logger.exception("NIM generate_executive_summary failed: %s", exc)
        return f"[NIM llama-3.3-70b] Summary generation failed: {str(exc)[:200]}"


# ── 3. Remediation Suggestions — meta/llama-3.1-405b-instruct ────────────────

def suggest_remediation(
    bug_type: str,
    description: str,
    cwe: Optional[str] = None,
    code_context: Optional[str] = None,
) -> str:
    """Return a numbered remediation guide with a code snippet where applicable."""
    if not _nim_enabled("remediation"):
        has_key = bool(getattr(_get_settings(), "NVIDIA_API_KEY", "").strip())
        stub = "[NIM DISABLED by Admin]" if has_key else "[NIM stub]"
        return (
            f"1. {stub} Configure NVIDIA_API_KEY to enable AI-powered remediation.\n"
            f"2. Consult OWASP guidelines for {bug_type} vulnerabilities."
        )

    client = _get_client()
    if not client:
        return (
            f"1. [NIM stub] Configure NVIDIA_API_KEY to enable AI-powered remediation.\n"
            f"2. Consult OWASP guidelines for {bug_type} vulnerabilities."
        )

    safe_type = _sanitize(bug_type, 200)
    safe_desc = _sanitize(description)
    cwe_note = f" (CWE: {_sanitize(cwe or '', 20)})" if cwe else ""
    code_section = (
        f"\n\nRelevant code context:\n```\n{_sanitize(code_context or '', 1000)}\n```"
        if code_context else ""
    )

    prompt = (
        "You are a secure-coding expert. Provide a concise numbered remediation guide "
        "for the following vulnerability. Include a short corrected code snippet if applicable. "
        "Keep the total response under 400 words.\n\n"
        f"Vulnerability: {safe_type}{cwe_note}\n"
        f"Description: {safe_desc}{code_section}"
    )
    try:
        raw = _call_with_retry(
            client, "meta/llama-3.3-70b-instruct",
            [{"role": "user", "content": prompt}],
            temperature=0.3, max_tokens=600,
        )
        return _sanitize_output(raw, "remediation")
    except Exception as exc:
        logger.exception("NIM suggest_remediation failed: %s", exc)
        return f"[NIM llama-3.3-70b] Remediation failed: {str(exc)[:200]}"


# ── 4. Document Vision Analysis — microsoft/phi-3-vision-128k-instruct ────────

def analyze_organization_document(
    file_path: str,
    document_type: str,
    user_description: str,
) -> Tuple[str, str]:
    """
    Analyze a KYC/KYB document using a vision-capable NIM model.
    Returns: (score: "GOOD"|"MODERATE"|"BAD", feedback: str)
    """
    if not _nim_enabled("docs"):
        has_key = bool(getattr(_get_settings(), "NVIDIA_API_KEY", "").strip())
        stub = "[NIM DISABLED by Admin]" if has_key else "[NIM stub — no API key]"
        return None, f"{stub} Document analysis unavailable."

    client = _get_client()
    if not client:
        return None, "[NIM stub — no API key] Document analysis unavailable."

    ext = os.path.splitext(file_path)[1].lower()
    if ext in (".jpg", ".jpeg"):
        mime_type = "image/jpeg"
    elif ext == ".png":
        mime_type = "image/png"
    elif ext == ".pdf":
        try:
            import fitz
            doc = fitz.open(file_path)
            page = doc[0]
            pix = page.get_pixmap(dpi=150)
            img_bytes = pix.tobytes("jpeg")
            doc.close()
            mime_type = "image/jpeg"
        except Exception as pdf_exc:
            logger.warning("PDF→image conversion failed: %s", pdf_exc)
            return None, f"[NIM] PDF conversion failed: {str(pdf_exc)[:200]}"
    else:
        return None, f"[NIM] Unsupported file extension '{ext}'."

    try:
        if ext == ".pdf":
            b64 = base64.b64encode(img_bytes).decode()
        else:
            with open(file_path, "rb") as f:
                b64 = base64.b64encode(f.read()).decode()

        data_url = f"data:{mime_type};base64,{b64}"
        safe_type = _sanitize(document_type, 100)
        safe_desc = _sanitize(user_description, 300)

        # Map enum type to clear, descriptive text
        doc_type_labels = {
            "BUSINESS_REG": "Business Registration / Commercial Register Document",
            "PASSPORT": "Certificate of Incorporation Document",
            "NATIONAL_ID": "Tax Registration Certificate / Tax Card Document",
            "OTHER": "Official Business / Organization Document"
        }
        display_type = doc_type_labels.get(document_type, "Official Business Document")

        # Specific verification guidelines based on document type
        if document_type == "BUSINESS_REG":
            specific_guidelines = (
                "Ensure the document is a valid Commercial Register or Business Registration document. "
                "Check if it contains a registered company name, active registration/commercial number, "
                "incorporation details, and official government or regulatory agency stamps/signatures."
            )
        elif document_type == "PASSPORT":
            specific_guidelines = (
                "Ensure the document is a valid Certificate of Incorporation. "
                "Verify it clearly states the legal company name, incorporation date, "
                "jurisdiction/governing authority, and official corporate registration seals or signatures."
            )
        elif document_type == "NATIONAL_ID":
            specific_guidelines = (
                "Ensure the document is a valid Tax Registration Certificate, Tax Card, or official Tax Document. "
                "Check for a Tax Identification Number (TIN), company or taxpayer name, "
                "the issuing tax authority, and validity dates or active status markers."
            )
        else:
            specific_guidelines = (
                "Ensure the document is a valid official business or organization document. "
                "Check if it contains clear organization identifying information, active status indicators, "
                "and official stamps, seals, or authoritative signatures."
            )

        prompt_text = (
            f"You are a strict KYC/KYB Business Document Analyst. "
            f"Your task is to analyze the uploaded organization document and verify its authenticity.\n\n"
            f"Expected Document Type: {display_type}\n"
            f"User Description / Reference: '{safe_desc}'\n\n"
            f"Verification Guidelines:\n{specific_guidelines}\n\n"
            "Assess the visual quality, presence of required corporate details, seals, signatures, and relevance. "
            "Respond ONLY with valid JSON (no markdown formatting, no extra text):\n"
            '{"score":"GOOD"|"MODERATE"|"BAD","feedback":"2-3 sentence detailed assessment of the document validity."}'
        )

        raw = _call_with_retry(
            client, "meta/llama-3.2-11b-vision-instruct",
            [{"role": "user", "content": [
                {"type": "image_url", "image_url": {"url": data_url}},
                {"type": "text", "text": prompt_text},
            ]}],
            temperature=0.1, max_tokens=256,
        )
        cleaned = _sanitize_output(raw, "docs")
        json_match = re.search(r'\{.*\}', cleaned, re.DOTALL)
        
        try:
            result = json.loads(json_match.group() if json_match else cleaned)
            score = result.get("score")
            if score not in ("GOOD", "MODERATE", "BAD"):
                score = None
            feedback = _sanitize_output(str(result.get("feedback", "No valid response from model.")), "docs")
            return score, feedback
        except json.JSONDecodeError:
            return None, "No valid response from model."

    except Exception as exc:
        logger.exception("NIM analyze_organization_document failed: %s", exc)
        return None, f"[NIM phi-3-vision] Analysis failed: {str(exc)[:200]}"
