"""
AI Triage Service: sends vulnerability report to GPT-4o-mini and returns
structured analysis { duplicate, severity, notes }.
"""
import json
from openai import AsyncOpenAI
from config import get_settings

settings = get_settings()
_client: AsyncOpenAI | None = None


def _get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        _client = AsyncOpenAI(api_key=settings.openai_api_key)
    return _client


SYSTEM_PROMPT = """You are a senior vulnerability triage analyst on a bug bounty platform.
When given a vulnerability report, you must respond ONLY with valid JSON:
{
  "duplicate": boolean,
  "severity": "NONE" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  "cvss": float (0.0-10.0),
  "notes": string (2-3 sentence technical summary)
}
Base severity on CVSS v3.1 scoring guidelines. Detect duplicates if the title/description are very similar to known patterns."""


async def analyze_report(
    title: str,
    description: str,
    bug_type: str = "",
    existing_titles: list[str] | None = None,
) -> dict:
    """Call GPT-4o-mini and return structured triage result."""
    if not settings.openai_api_key or settings.openai_api_key.startswith("sk-..."):
        # Simulation mode when no real key is configured
        return _simulate_analysis(title, bug_type)

    existing = "\n".join(existing_titles or [])
    user_message = f"""Title: {title}
Bug Type: {bug_type}
Description: {description[:2000]}

Existing report titles in the system (for duplicate detection):
{existing or "None"}
"""
    try:
        client = _get_client()
        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
            temperature=0.2,
            response_format={"type": "json_object"},
        )
        raw = response.choices[0].message.content
        return json.loads(raw)
    except Exception as exc:
        print(f"[AI] Error calling OpenAI: {exc}")
        return _simulate_analysis(title, bug_type)


def _simulate_analysis(title: str, bug_type: str) -> dict:
    """Deterministic mock when OpenAI is not available."""
    title_lower = title.lower()
    severity_map = {
        "rce": ("CRITICAL", 9.5),
        "sql": ("CRITICAL", 9.0),
        "injection": ("HIGH", 8.0),
        "xss": ("HIGH", 7.5),
        "ssrf": ("HIGH", 7.2),
        "idor": ("MEDIUM", 5.3),
        "auth": ("HIGH", 8.1),
        "traversal": ("MEDIUM", 5.8),
        "redirect": ("LOW", 4.3),
        "xxe": ("MEDIUM", 6.5),
    }
    severity, cvss = "MEDIUM", 5.0
    for keyword, (sev, sc) in severity_map.items():
        if keyword in title_lower or keyword in bug_type.lower():
            severity, cvss = sev, sc
            break
    return {
        "duplicate": False,
        "severity": severity,
        "cvss": cvss,
        "notes": f"AI analysis (simulation): {title} — classified as {severity}. "
                 "Review reproduction steps carefully before confirming. "
                 "Ensure scope rules are satisfied.",
    }
