"""
OCR service — extracts identity data from ID card images using NVIDIA NIM vision API.
Falls back to empty fields if NVIDIA NIM is not configured or extraction fails.

Accepts base64-encoded image data directly so the Celery worker (a separate
Railway service with its own filesystem) doesn't need shared disk access.

Supports both raw image base64 and PDF base64 (first page auto-converted).
"""

import base64
import json
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

FRONT_PROMPT = """You are a strict document OCR specialist. Extract ALL visible text fields from this identity document FRONT image.
Return ONLY valid JSON with no markdown, no explanation, no code fences.
If a field is partially visible or hard to read, provide your BEST reading — do NOT leave it null unless the field is truly absent from the document.
For date fields, use YYYY-MM-DD format. For gender, output MALE or FEMALE.

{
  "full_name": "full name as written on card",
  "full_name_arabic": "Arabic name if visible or null",
  "date_of_birth": "YYYY-MM-DD format",
  "gender": "MALE or FEMALE or null",
  "id_number": "ID/document number",
  "expiry_date": "YYYY-MM-DD format or null",
  "nationality": "nationality as written or null",
  "document_country": "2-letter ISO country code",
  "id_type": "NATIONAL_ID or PASSPORT or DRIVER_LICENSE",
  "address": "address if visible or null",
  "mrz_line1": "first MRZ line if visible or null",
  "mrz_line2": "second MRZ line if visible or null"
}"""

BACK_PROMPT = """You are a strict document OCR specialist. Extract ALL visible text fields from this identity document BACK image.
Return ONLY valid JSON with no markdown, no explanation, no code fences.
If a field is partially visible or hard to read, provide your BEST reading — do NOT leave it null unless truly absent.

{
  "address": "full address if visible",
  "full_name": "full name if visible or null",
  "full_name_arabic": "Arabic name if visible or null",
  "id_number": "ID/document number or null",
  "id_type": "NATIONAL_ID or PASSPORT or DRIVER_LICENSE or null",
  "mrz_line1": "first MRZ line if visible or null",
  "mrz_line2": "second MRZ line if visible or null"
}"""


def _strip_data_url(b64: str) -> str:
    """Strip data URL prefix (e.g. 'data:image/jpeg;base64,') from base64 string."""
    if "," in b64:
        return b64.split(",", 1)[1]
    return b64


def _pdf_b64_to_image_b64(pdf_b64: str) -> Optional[str]:
    """Convert the first page of a PDF (base64) to a JPEG image (base64)."""
    try:
        import fitz  # PyMuPDF
        pdf_bytes = base64.b64decode(pdf_b64)
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        page = doc[0]
        pix = page.get_pixmap(dpi=200)  # high DPI for better OCR
        img_bytes = pix.tobytes("jpeg")
        doc.close()
        return base64.b64encode(img_bytes).decode()
    except Exception as e:
        logger.error("PDF→image conversion failed: %s", e)
        return None


def _detect_and_convert_pdf(image_b64: str) -> str:
    """If the base64 data is a PDF, convert first page to JPEG. Otherwise return as-is."""
    clean = _strip_data_url(image_b64)
    try:
        raw = base64.b64decode(clean[:16])
        if raw[:5] == b'%PDF-':
            logger.info("Detected PDF input — converting first page to JPEG for OCR")
            converted = _pdf_b64_to_image_b64(clean)
            if converted:
                return converted
            logger.warning("PDF conversion failed — falling back to raw base64")
    except Exception:
        pass
    return clean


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

        # Auto-detect PDF and convert to image
        clean_b64 = _detect_and_convert_pdf(image_b64)

        response = client.chat.completions.create(
            model="meta/llama-3.2-90b-vision-instruct",
            messages=[{
                "role": "user",
                "content": [
                    {
                        "type": "image_url",
                        "image_url": {"url": f"data:image/jpeg;base64,{clean_b64}"},
                    },
                    {"type": "text", "text": prompt},
                ],
            }],
            max_tokens=1024,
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

        # Try to find JSON object in the response
        import re
        json_match = re.search(r'\{.*\}', text, re.DOTALL)
        if json_match:
            text = json_match.group()

        result = json.loads(text)
        logger.info("NVIDIA NIM OCR extracted %d fields [side=%s]: %s",
                     len(result), side, {k: v for k, v in result.items() if v})
        return result

    except Exception as e:
        logger.error("NVIDIA NIM OCR failed [side=%s]: %s", side, e)
        return None


def _mock_data(side: str) -> Dict[str, Any]:
    if side == "front":
        return {
            "full_name": None,
            "full_name_arabic": None,
            "date_of_birth": None,
            "gender": None,
            "id_number": None,
            "expiry_date": None,
            "nationality": None,
            "document_country": None,
            "id_type": None,
            "address": None,
            "mrz_line1": None,
            "mrz_line2": None,
        }
    return {
        "address": None,
        "full_name": None,
        "full_name_arabic": None,
        "id_number": None,
        "id_type": None,
        "mrz_line1": None,
        "mrz_line2": None,
    }


def extract_id_data(image_b64: str, side: str = "front") -> Dict[str, Any]:
    """
    Extract identity fields from an ID card image using NVIDIA NIM vision.

    Args:
        image_b64: Raw base64-encoded JPEG/PNG/PDF image (data URL prefix accepted).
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
    # Always prefer the back's address field (usually on back of ID)
    if back.get("address"):
        merged["address"] = back["address"]
    # Merge Arabic name from whichever side has it
    if not merged.get("full_name_arabic") and back.get("full_name_arabic"):
        merged["full_name_arabic"] = back["full_name_arabic"]
    return merged
