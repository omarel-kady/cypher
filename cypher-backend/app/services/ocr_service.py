"""
OCR service — extracts identity data from ID card images using NVIDIA NIM vision API.
Falls back to empty fields if NVIDIA NIM is not configured or extraction fails.

Accepts base64-encoded image data directly so the Celery worker (a separate
Railway service with its own filesystem) doesn't need shared disk access.
"""

import json
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

FRONT_PROMPT = """Extract the following fields from this ID card front image and return ONLY valid JSON with no markdown or explanation:
{
  "full_name": "full name as written on card or null",
  "date_of_birth": "YYYY-MM-DD format or null",
  "id_number": "ID/document number or null",
  "expiry_date": "YYYY-MM-DD format or null",
  "nationality": "nationality or null",
  "document_country": "2-letter country code or null",
  "id_type": "NATIONAL_ID or PASSPORT or DRIVER_LICENSE or null",
  "mrz_line1": "first MRZ line if visible or null",
  "mrz_line2": "second MRZ line if visible or null"
}"""

BACK_PROMPT = """Extract the following fields from this ID card back image and return ONLY valid JSON with no markdown or explanation:
{
  "address": "full address if visible or null",
  "full_name": "full name if visible or null",
  "id_number": "ID/document number or null",
  "id_type": "NATIONAL_ID or PASSPORT or DRIVER_LICENSE or null",
  "mrz_line1": "first MRZ line if visible or null",
  "mrz_line2": "second MRZ line if visible or null"
}"""


def _extract_with_nvidia(image_b64: str, side: str) -> Optional[Dict[str, Any]]:
    """Call NVIDIA NIM vision model to extract structured identity data from an ID image."""
    try:
        from openai import OpenAI
        from app.config import settings

        if not settings.NVIDIA_API_KEY or not settings.NVIDIA_NIM_ENABLED:
            logger.warning("NVIDIA NIM not configured or disabled — skipping OCR")
            return None

        client = OpenAI(
            base_url=settings.NVIDIA_BASE_URL,
            api_key=settings.NVIDIA_API_KEY,
        )

        prompt = FRONT_PROMPT if side == "front" else BACK_PROMPT

        response = client.chat.completions.create(
            model="meta/llama-3.2-90b-vision-instruct",
            messages=[{
                "role": "user",
                "content": [
                    {
                        "type": "image_url",
                        "image_url": {"url": f"data:image/jpeg;base64,{image_b64}"},
                    },
                    {"type": "text", "text": prompt},
                ],
            }],
            max_tokens=512,
            temperature=0.1,
        )

        text = response.choices[0].message.content.strip()

        # Strip markdown code fences if present
        if text.startswith("```"):
            parts = text.split("```")
            text = parts[1] if len(parts) > 1 else text
            if text.startswith("json"):
                text = text[4:]
        text = text.strip()

        result = json.loads(text)
        logger.info("NVIDIA NIM OCR extracted %d fields [side=%s]", len(result), side)
        return result

    except Exception as e:
        logger.error("NVIDIA NIM OCR failed [side=%s]: %s", side, e)
        return None


def _mock_data(side: str) -> Dict[str, Any]:
    if side == "front":
        return {
            "full_name": None,
            "date_of_birth": None,
            "id_number": None,
            "expiry_date": None,
            "nationality": None,
            "document_country": None,
            "id_type": None,
            "mrz_line1": None,
            "mrz_line2": None,
        }
    return {
        "address": None,
        "full_name": None,
        "id_number": None,
        "id_type": None,
        "mrz_line1": None,
        "mrz_line2": None,
    }


def extract_id_data(image_b64: str, side: str = "front") -> Dict[str, Any]:
    """
    Extract identity fields from an ID card image using NVIDIA NIM vision.

    Args:
        image_b64: Raw base64-encoded JPEG image (no data URL prefix).
        side: "front" or "back".

    Falls back to empty fields if extraction fails or NIM is not configured.
    """
    if not image_b64:
        logger.warning("No image data provided for OCR [side=%s] — using empty fallback", side)
        return _mock_data(side)

    logger.info("OCR extraction [side=%s] — calling NVIDIA NIM vision API", side)
    result = _extract_with_nvidia(image_b64, side)
    if result is None:
        logger.warning("NVIDIA NIM OCR unavailable — using empty fallback [side=%s]", side)
        return _mock_data(side)
    return result


def merge_front_back_ocr(front: Dict[str, Any], back: Dict[str, Any]) -> Dict[str, Any]:
    """Merge front and back OCR results, preferring front for shared fields."""
    merged = {**back, **front}
    # Always prefer the back's address field
    if back.get("address"):
        merged["address"] = back["address"]
    return merged
