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
_TIMEOUT_SECONDS = 30


# ── Helpers ───────────────────────────────────────────────────────────────────

def _get_settings():
    from app.config import get_settings
    return get_settings()


_REDIS_NIM_KEY = "platform:nim_enabled"


def _nim_enabled() -> bool:
    """
    Return True only when NIM is configured AND not disabled by Super Admin.
    Redis key `platform:nim_enabled` overrides the config default at runtime:
      "1" or missing → enabled, "0" → disabled by Super Admin.
    """
    s = _get_settings()
    api_key = getattr(s, "NVIDIA_API_KEY", "").strip()
    if not api_key:
        return False

    # Check Redis runtime toggle first
    try:
        import redis as _redis
        r = _redis.from_url(s.REDIS_URL, socket_connect_timeout=1)
        val = r.get(_REDIS_NIM_KEY)
        if val is not None:
            return val.decode() != "0"
    except Exception:
        pass  # Redis unreachable → fall back to config

    return bool(getattr(s, "NVIDIA_NIM_ENABLED", True))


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
    client = _get_client()
    if not client:
        disabled = not _nim_enabled() and getattr(_get_settings(), "NVIDIA_API_KEY", "")
        stub_note = "[NIM DISABLED by Admin]" if disabled else "[NIM stub — no API key]"
        return {
            "severity": "MEDIUM",
            "cvss_estimate": "5.0",
            "attack_vector": "Network",
            "impact": f"{stub_note} Unable to assess impact.",
            "reasoning": f"[NIM deepseek-r1] {stub_note}",
            "confidence": 0.0,
        }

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
            temperature=0.2, max_tokens=512,
        )
        raw = _strip_think_tags(raw)
        # Extract JSON even if model wraps it in markdown
        json_match = re.search(r'\{.*\}', raw, re.DOTALL)
        data = json.loads(json_match.group() if json_match else raw)
        return _validate_vuln_response(data)
    except Exception as exc:
        logger.exception("NIM analyze_vulnerability failed: %s", exc)
        return {
            "severity": "MEDIUM",
            "cvss_estimate": "5.0",
            "attack_vector": "Unknown",
            "impact": "Analysis failed.",
            "reasoning": f"[NIM deepseek-r1] Error: {str(exc)[:200]}",
            "confidence": 0.0,
        }


# ── 2. Executive Summary — deepseek-ai/deepseek-r1-distill-llama-8b ──────────

def generate_executive_summary(report_title: str, bugs_summary: str) -> str:
    """Generate a 3-5 sentence business-level executive summary."""
    client = _get_client()
    if not client:
        disabled = not _nim_enabled() and getattr(_get_settings(), "NVIDIA_API_KEY", "")
        return (
            "[NIM DISABLED by Admin] Executive summary unavailable."
            if disabled else
            "[NIM stub — no API key] Executive summary unavailable."
        )

    safe_title = _sanitize(report_title, 200)
    safe_bugs = _sanitize(bugs_summary, 2000)

    prompt = (
        "You are a CISO-level security advisor. Write a 3-5 sentence executive summary "
        "of the following vulnerability report for a non-technical business audience. "
        "Be concise, avoid jargon, write flowing prose (no bullet points).\n\n"
        f"Report title: {safe_title}\nFindings: {safe_bugs}"
    )
    try:
        return _call_with_retry(
            client, "meta/llama-3.2-3b-instruct",
            [{"role": "user", "content": prompt}],
            temperature=0.4, max_tokens=300,
        )
    except Exception as exc:
        logger.exception("NIM generate_executive_summary failed: %s", exc)
        return f"[NIM distill-llama-8b] Summary generation failed: {str(exc)[:200]}"


# ── 3. Remediation Suggestions — meta/llama-3.1-405b-instruct ────────────────

def suggest_remediation(
    bug_type: str,
    description: str,
    cwe: Optional[str] = None,
    code_context: Optional[str] = None,
) -> str:
    """Return a numbered remediation guide with a code snippet where applicable."""
    client = _get_client()
    if not client:
        disabled = not _nim_enabled() and getattr(_get_settings(), "NVIDIA_API_KEY", "")
        stub = "[NIM DISABLED by Admin]" if disabled else "[NIM stub]"
        return (
            f"1. {stub} Configure NVIDIA_API_KEY to enable AI-powered remediation.\n"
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
        return _call_with_retry(
            client, "meta/llama-3.1-405b-instruct",
            [{"role": "user", "content": prompt}],
            temperature=0.3, max_tokens=600,
        )
    except Exception as exc:
        logger.exception("NIM suggest_remediation failed: %s", exc)
        return f"[NIM llama-3.1-405b] Remediation failed: {str(exc)[:200]}"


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
    client = _get_client()
    if not client:
        disabled = not _nim_enabled() and getattr(_get_settings(), "NVIDIA_API_KEY", "")
        stub = "[NIM DISABLED by Admin]" if disabled else "[NIM stub — no API key]"
        return "MODERATE", f"{stub} Document analysis unavailable."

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
            return "MODERATE", f"[NIM] PDF conversion failed: {str(pdf_exc)[:200]}"
    else:
        return "MODERATE", f"[NIM] Unsupported file extension '{ext}'."

    try:
        if ext == ".pdf":
            b64 = base64.b64encode(img_bytes).decode()
        else:
            with open(file_path, "rb") as f:
                b64 = base64.b64encode(f.read()).decode()

        data_url = f"data:{mime_type};base64,{b64}"
        safe_type = _sanitize(document_type, 100)
        safe_desc = _sanitize(user_description, 300)

        prompt_text = (
            f"You are a strict KYC/KYB Business Document Analyst. "
            f"The user claims this is a '{safe_type}'. Description: '{safe_desc}'. "
            "Analyze the document. Respond ONLY with valid JSON:\n"
            '{"score":"GOOD"|"MODERATE"|"BAD","feedback":"2-3 sentence assessment."}'
        )

        raw = _call_with_retry(
            client, "meta/llama-3.2-11b-vision-instruct",
            [{"role": "user", "content": [
                {"type": "image_url", "image_url": {"url": data_url}},
                {"type": "text", "text": prompt_text},
            ]}],
            temperature=0.1, max_tokens=256,
        )
        json_match = re.search(r'\{.*\}', raw, re.DOTALL)
        result = json.loads(json_match.group() if json_match else raw)
        score = result.get("score", "MODERATE")
        feedback = result.get("feedback", "No feedback provided.")
        if score not in ("GOOD", "MODERATE", "BAD"):
            score = "MODERATE"
        return score, feedback

    except Exception as exc:
        logger.exception("NIM analyze_organization_document failed: %s", exc)
        return "MODERATE", f"[NVIDIA NIM llama-3.2] Analysis failed: {str(exc)[:200]}"
