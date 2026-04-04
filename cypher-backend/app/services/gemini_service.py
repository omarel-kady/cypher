import os
import json
import logging
from typing import Tuple

logger = logging.getLogger(__name__)


def _get_client():
    """Lazily create Gemini client only when a key is available."""
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None, "GEMINI_API_KEY is not set in .env"
    try:
        from google import genai
        return genai.Client(api_key=api_key), None
    except Exception as e:
        logger.warning("Failed to create Gemini client: %s", e)
        return None, str(e)


def analyze_organization_document(
    file_path: str, document_type: str, user_description: str
) -> Tuple[str, str]:
    """
    Sends the file to Gemini Vision to classify and assess if the document is legitimate.
    Returns: (Score [GOOD, MODERATE, BAD], Feedback/Analysis string)
    """
    client, err = _get_client()
    if not client:
        return "MODERATE", f"[MOCK — No Gemini Key] {err}"

    try:
        from google.genai import types

        with open(file_path, "rb") as f:
            doc_bytes = f.read()

        ext = os.path.splitext(file_path)[1].lower()
        if ext in [".jpg", ".jpeg"]:
            mime_type = "image/jpeg"
        elif ext == ".png":
            mime_type = "image/png"
        elif ext == ".pdf":
            mime_type = "application/pdf"
        else:
            return "MODERATE", f"[WARNING] Unsupported file extension '{ext}' for Gemini analysis."

        doc_part = types.Part.from_bytes(data=doc_bytes, mime_type=mime_type)

        prompt = f"""
        You are a strict KYC/KYB Business Document Analyst for a cybersecurity bug bounty platform.

        The user has uploaded a document which they claim is a "{document_type}".
        They have provided the following optional description: "{user_description}".

        Please analyze the provided document image/PDF and determine:
        1. Is this a legitimate, official, and readable business document?
        2. Does the content match the claimed document type?
        3. Are there any signs of tampering, poor quality, or irrelevance?

        Respond ONLY with valid JSON, strictly following this schema (no extra text):
        {{
            "score": "GOOD" | "MODERATE" | "BAD",
            "feedback": "A concise 2-3 sentence paragraph explaining your assessment."
        }}
        """

        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=[doc_part, prompt],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )

        result = json.loads(response.text)
        score = result.get("score", "MODERATE")
        feedback = result.get("feedback", "No feedback provided by AI.")

        if score not in ["GOOD", "MODERATE", "BAD"]:
            score = "MODERATE"

        return score, feedback

    except Exception as e:
        logger.exception("Failed to analyze document with Gemini: %s", e)
        return "MODERATE", f"[ERROR] Gemini AI query failed: {str(e)}"
