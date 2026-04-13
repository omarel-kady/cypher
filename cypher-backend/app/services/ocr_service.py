"""
OCR service — extracts identity data from ID card images using Gemini Vision API.
Falls back to mock data if Gemini is not configured or extraction fails.
"""

import base64
import json
import logging
from typing import Dict, Any

logger = logging.getLogger(__name__)


def _image_to_base64(image_path: str) -> str:
    with open(image_path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


def _extract_with_gemini(image_path: str, side: str) -> Dict[str, Any] | None:
    try:
        from app.config import settings
        import google.generativeai as genai

        if not settings.GEMINI_API_KEY:
            return None

        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")

        image_data = _image_to_base64(image_path)
        mime_type = "image/jpeg"
        if image_path.lower().endswith(".png"):
            mime_type = "image/png"

        if side == "front":
            prompt = """Extract the following fields from this ID card image and return ONLY valid JSON with no markdown or explanation:
{
  "full_name": "full name as written on card or null",
  "date_of_birth": "YYYY-MM-DD format or null",
  "id_number": "ID/document number or null",
  "expiry_date": "YYYY-MM-DD format or null",
  "nationality": "nationality or null",
  "document_country": "2-letter country code or null",
  "id_type": "NATIONAL_ID or PASSPORT or DRIVERS_LICENSE or null",
  "mrz_line1": "first MRZ line if visible or null",
  "mrz_line2": "second MRZ line if visible or null"
}"""
        else:
            prompt = """Extract the following fields from this ID card back image and return ONLY valid JSON with no markdown or explanation:
{
  "address": "full address if visible or null",
  "full_name": "full name if visible or null",
  "id_number": "ID/document number or null",
  "id_type": "NATIONAL_ID or PASSPORT or DRIVERS_LICENSE or null",
  "mrz_line1": "first MRZ line if visible or null",
  "mrz_line2": "second MRZ line if visible or null"
}"""

        response = model.generate_content([
            {"mime_type": mime_type, "data": image_data},
            prompt,
        ])

        text = response.text.strip()
        # Strip markdown code fences if present
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        text = text.strip()

        result = json.loads(text)
        logger.info("Gemini OCR extracted %d fields from %s [side=%s]", len(result), image_path, side)
        return result

    except Exception as e:
        logger.error("Gemini OCR failed for %s [side=%s]: %s", image_path, side, e)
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


def extract_id_data(image_path: str, side: str = "front") -> Dict[str, Any]:
    """
    Extract identity fields from an ID card image using Gemini Vision.
    Falls back to empty fields if extraction fails.
    """
    logger.info("OCR extraction for %s [side=%s]", image_path, side)
    result = _extract_with_gemini(image_path, side)
    if result is None:
        logger.warning("Gemini OCR unavailable — using empty fallback for %s", image_path)
        return _mock_data(side)
    return result


def merge_front_back_ocr(front: Dict[str, Any], back: Dict[str, Any]) -> Dict[str, Any]:
    """Merge front and back OCR results, preferring front for duplicates."""
    merged = {**back, **front}
    if back.get("address"):
        merged["address"] = back["address"]
    return merged
