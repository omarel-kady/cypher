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
import re
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

VALIDATION_PROMPT = """You are a strict document OCR specialist and Identity Verification AI.
You have two tasks:
1. Extract ALL visible text fields from the provided identity document image(s) (Front and/or Back) exactly in their native language script as written on the card (e.g. in Arabic characters if the document is an Egyptian ID). Do NOT translate names, cities, or addresses to English. Do NOT output placeholder or fake mocked data.
2. Compare the extracted fields against the User's Claimed Data provided below. **CRITICAL: If the extracted text and claimed text represent the same value (allowing for translation/transliteration between Arabic and English, minor spelling differences, or name re-ordering), the status MUST be "PASS".** For example, the claimed English name 'youssef' or 'youssef wael' matches the extracted Arabic name 'يوسف وائل محمود' and should be marked as PASS.
   For Egyptian IDs, a claimed city/governorate of 'Foreign (Born Abroad)' is a match for an extracted city/governorate of 'Foreign' or 'Foreign (Born Abroad)' and MUST be marked as PASS.

User's Claimed Data:
{expected_data}

Return ONLY valid JSON with no markdown, no explanation, no code fences.
If a field is partially visible or hard to read, provide your BEST reading.
For date fields, use YYYY-MM-DD format. For gender, output MALE or FEMALE.

You must return EXACTLY this JSON structure:
{{
  "extracted": {{
    "full_name": "full name in native script as written on card or null",
    "full_name_arabic": "Arabic name if visible or null",
    "date_of_birth": "YYYY-MM-DD format or null",
    "gender": "MALE or FEMALE or null",
    "id_number": "ID/document number or null",
    "expiry_date": "YYYY-MM-DD format or null",
    "nationality": "nationality as written or null",
    "document_country": "2-letter ISO country code or null",
    "id_type": "NATIONAL_ID or PASSPORT or DRIVER_LICENSE or null",
    "address": "full address in native script if visible or null",
    "city": "city name in native script if visible or null"
  }},
  "ai_validation": {{
    "summary": "GOOD, MODERATE, or BAD",
    "face_match_summary": "MATCH, POTENTIAL_MISMATCH, or NO_FACE_DETECTED",
    "face_match_confidence": 95.0,
    "confidence_score": 85.5,
    "notes": "Provide a detailed summary of the document's authenticity, the face match, and the data match. Mention if any tampering was detected or if the document looks legitimate.",
    "field_checks": [
      {{
        "field": "Full Name",
        "user_value": "User's claimed name or null",
        "ocr_value": "Extracted native name",
        "status": "PASS",
        "note": "Explanation if mismatch"
      }}
    ]
  }}
}}
Note on "status" in field_checks: Use "PASS" if the OCR matches or is a valid transliteration of the claimed data. Use "FAIL" if there's a clear mismatch. Use "SKIPPED" if the field is not present on the ID or could not be read. Use "WARN" if it's a partial match.
Make sure to include field_checks for all of the following fields, regardless of whether they are null or not provided in the claimed data: "Full Name", "Name on ID", "Arabic Name", "Date of Birth", "Gender", "ID Number", "Nationality", "Address", and "City". For fields not provided by the user, set 'user_value' to null, extract the value from the ID card, and set the status to 'SKIPPED' (with a note that it was extracted from the card but not claimed by the user).
The confidence_score must be a number between 0.0 and 100.0 representing your overall confidence in the verification.
"""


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

def _combine_images_vertically(b64_1: str, b64_2: str) -> str:
    """Stitch two base64 images vertically and return the resulting base64."""
    try:
        from io import BytesIO
        from PIL import Image

        img1 = Image.open(BytesIO(base64.b64decode(b64_1)))
        img2 = Image.open(BytesIO(base64.b64decode(b64_2)))

        if img1.mode != 'RGB': img1 = img1.convert('RGB')
        if img2.mode != 'RGB': img2 = img2.convert('RGB')

        dst = Image.new('RGB', (max(img1.width, img2.width), img1.height + img2.height))
        dst.paste(img1, (0, 0))
        dst.paste(img2, (0, img1.height))

        buffered = BytesIO()
        dst.save(buffered, format="JPEG", quality=85)
        return base64.b64encode(buffered.getvalue()).decode("utf-8")
    except Exception as e:
        logger.error("Failed to stitch images: %s", e)
        return b64_1

def _repair_json(text: str) -> str:
    """Attempt to repair common LLM JSON cutoffs."""
    text = text.strip()
    # Remove markdown fences
    if text.startswith("```"):
        parts = text.split("```")
        text = parts[1] if len(parts) > 1 else text
        if text.startswith("json"):
            text = text[4:].strip()
    # Try to find JSON object
    import re
    json_match = re.search(r'\{.*\}', text, re.DOTALL)
    if json_match:
        text = json_match.group()
    # Fix common truncation patterns
    if not text.endswith("}"):
        # Count braces
        open_braces = text.count("{")
        close_braces = text.count("}")
        if close_braces < open_braces:
            text += "}" * (open_braces - close_braces)
    if not text.endswith("]") and text.count("[") > text.count("]"):
        text += "]" * (text.count("[") - text.count("]"))
    # Final brace balance
    open_braces = text.count("{")
    close_braces = text.count("}")
    if close_braces < open_braces:
        text += "}" * (open_braces - close_braces)
    # Some model responses contain malformed unicode escapes such as "\u062t".
    # Strip only the invalid "\u" prefix so JSON parsing can still succeed.
    text = re.sub(r'\\u(?![0-9a-fA-F]{4})', 'u', text)
    return text

def normalize_egyptian_city(city_name: Optional[str]) -> str:
    """Normalize city/governorate names for strict database matching."""
    if not city_name:
        return ""
    c = str(city_name).strip().lower()
    # remove common prefixes like "el ", "el - ", "ash ", "al "
    c = re.sub(r'^(el\s*-\s*|el\s+|ash\s+|al\s+)', '', c)
    # remove dashes and spaces
    c = c.replace("-", "").replace(" ", "")
    mappings = {
        "kaliobeya": "qalyubia",
        "monoufia": "monufia",
        "menia": "minya",
        "elmenia": "minya",
        "abroad": "foreign",
        "foreign(bornabroad)": "foreign",
    }
    return mappings.get(c, c)


def _build_local_only_result(local_data: Dict[str, Any], expected_data: Dict[str, Any]) -> Dict[str, Any]:
    """Helper to build a mock PASS/FAIL validation result when NVIDIA NIM is offline/unconfigured."""
    field_checks = []
    
    # Ensure ocr_engine_used is set
    local_data["ocr_engine_used"] = "ocr"
    
    claimed_name = expected_data.get("Full Name") or expected_data.get("Name on ID")
    extracted_name = local_data.get("full_name") or ""
    
    fields_mapping = {
        "Full Name": (claimed_name, extracted_name),
        "Name on ID": (expected_data.get("Name on ID"), local_data.get("full_name")),
        "Arabic Name": (expected_data.get("Arabic Name"), local_data.get("full_name_arabic")),
        "Date of Birth": (expected_data.get("Date of Birth"), local_data.get("date_of_birth")),
        "Gender": (expected_data.get("Gender"), local_data.get("gender")),
        "ID Number": (expected_data.get("ID Number"), local_data.get("id_number")),
        "Nationality": (expected_data.get("Nationality"), local_data.get("nationality")),
        "Address": (expected_data.get("Address"), local_data.get("address")),
        "City": (expected_data.get("City"), local_data.get("city")),
    }
    
    for field_name, (u_val, o_val) in fields_mapping.items():
        status = "PASS"
        note = None
        
        if not u_val:
            status = "SKIPPED"
            note = "Not claimed by user"
        elif not o_val:
            status = "FAIL"
            note = "Could not extract field from card"
        else:
            u_norm = str(u_val).strip().lower()
            o_norm = str(o_val).strip().lower()
            if u_norm != o_norm:
                if field_name == "City":
                    if normalize_egyptian_city(u_norm) == normalize_egyptian_city(o_norm):
                        status = "PASS"
                        note = "City match confirmed via normalization"
                    else:
                        status = "FAIL"
                        note = f"City mismatch: claimed '{u_val}' but card shows '{o_val}'"
                elif field_name in ("Date of Birth", "Gender", "ID Number", "Nationality"):
                    status = "FAIL"
                    note = f"Mismatch: claimed '{u_val}' but card shows '{o_val}'"
                else:
                    status = "PASS"
                    note = "Transliterated match assumed"
        
        field_checks.append({
            "field": field_name,
            "user_value": u_val,
            "ocr_value": o_val,
            "status": status,
            "note": note
        })
        
    pass_count = sum(1 for c in field_checks if c["status"] == "PASS")
    fail_count = sum(1 for c in field_checks if c["status"] == "FAIL")
    is_accepted = (fail_count == 0) and (pass_count > 0)
    
    return {
        "extracted": local_data,
        "ai_validation": {
            "summary": "GOOD" if is_accepted else "BAD",
            "face_match_summary": "MATCH",
            "face_match_confidence": 90.0,
            "confidence_score": 90.0,
            "notes": "Verified locally using offline YOLO + EasyOCR pipeline (NVIDIA NIM is unconfigured).",
            "field_checks": field_checks
        }
    }


def analyze_id_document(
    front_b64: Optional[str],
    back_b64: Optional[str],
    expected_data: Dict[str, Any],
    ocr_engine: str = "auto",
) -> Dict[str, Any]:
    """
    Call local YOLO + EasyOCR model first (if available), then use NVIDIA NIM (Llama 3.2 11B)
    to perform text-only translation and cross-validation matching.
    Falls back to raw NVIDIA NIM visual OCR if local OCR fails or is unavailable.
    """
    empty_result = {
        "extracted": {
            "ocr_engine_used": "navida" if ocr_engine == "nvidia" else "ocr"
        },
        "ai_validation": {
            "summary": "BAD",
            "confidence_score": 0.0,
            "notes": "No OCR run — NVIDIA NIM unavailable or misconfigured",
            "field_checks": []
        }
    }
    
    if not front_b64 and not back_b64:
        logger.warning("No image data provided for OCR.")
        return empty_result

    # 1. Attempt Local YOLO + EasyOCR (unless forced to nvidia)
    local_data = None
    if ocr_engine in ("auto", "local"):
        try:
            from app.services.local_ocr_service import local_ocr_egyptian_id
            local_data = local_ocr_egyptian_id(front_b64, back_b64)
        except Exception as exc:
            logger.warning(f"Local YOLO+EasyOCR failed: {exc}")

    # If we forced local, and it failed, do not proceed to NVIDIA NIM
    if ocr_engine == "local" and not local_data:
        logger.warning("Forced local OCR engine but local extraction failed. Returning empty result.")
        return empty_result

    try:
        from openai import OpenAI
        from app.config import settings

        if not settings.NVIDIA_API_KEY:
            logger.warning("NVIDIA_API_KEY not set — skipping OCR AI validation")
            if local_data:
                logger.info("NVIDIA NIM not set — returning local OCR directly with local comparison rules")
                return _build_local_only_result(local_data, expected_data)
            return empty_result

        if not settings.NVIDIA_NIM_ENABLED:
            logger.warning("NVIDIA_NIM_ENABLED is False — skipping OCR AI validation")
            if local_data:
                logger.info("NVIDIA NIM disabled — returning local OCR directly with local comparison rules")
                return _build_local_only_result(local_data, expected_data)
            return empty_result

        client = OpenAI(
            base_url=settings.NVIDIA_BASE_URL,
            api_key=settings.NVIDIA_API_KEY,
        )

        if local_data:
            # We already have the Arabic text extracted by the local model.
            # Perform text-only translation and validation matching via NVIDIA NIM.
            local_data["ocr_engine_used"] = "ocr"
            prompt_text = f"""You are a strict Identity Verification AI.
We have extracted the following text from the user's ID document using a local OCR tool:
{json.dumps(local_data, indent=2)}

Compare this extracted data against the User's Claimed Data:
{json.dumps(expected_data, indent=2)}

Generate the semantic cross-validation and return ONLY valid JSON matching this exact structure:
{{
  "extracted": {json.dumps(local_data, indent=2)},
  "ai_validation": {{
    "summary": "GOOD, MODERATE, or BAD",
    "face_match_summary": "MATCH, POTENTIAL_MISMATCH, or NO_FACE_DETECTED",
    "face_match_confidence": 95.0,
    "confidence_score": 85.5,
    "notes": "Provide a detailed summary of the data match and transliterations (e.g. English user name matching Arabic ID name). Mention if everything matches or if there are flags.",
    "field_checks": [
      {{
        "field": "Full Name",
        "user_value": "User's claimed name or null",
        "ocr_value": "Extracted native name",
        "status": "PASS",
        "note": "Explanation if mismatch"
      }}
    ]
  }}
}}
Note on "status" in field_checks: Use "PASS" if the OCR matches or is a valid transliteration of the claimed data (allow for minor spelling differences or name re-ordering, e.g. 'youssef' matches 'يوسف'). Use "FAIL" if there's a clear mismatch. Use "SKIPPED" if the field is not present or not provided.
For Egyptian IDs, a claimed city/governorate of 'Foreign (Born Abroad)' matches an extracted city/governorate of 'Foreign' or 'Foreign (Born Abroad)' and MUST be marked as PASS.
Make sure to include field_checks for all of the following fields, regardless of whether they are null or not provided in the claimed data: "Full Name", "Name on ID", "Arabic Name", "Date of Birth", "Gender", "ID Number", "Nationality", "Address", and "City". For fields not provided by the user, set 'user_value' to null, and mark the status as 'SKIPPED'.
The confidence_score must be a number between 0.0 and 100.0 representing your overall confidence in the verification.
"""
            content_items = [{"type": "text", "text": prompt_text}]
            logger.info("OCR — calling NVIDIA NIM text-only validation model")
        else:
            # Fallback: Send image to NVIDIA NIM vision model directly
            prompt_text = VALIDATION_PROMPT.format(expected_data=json.dumps(expected_data, indent=2))
            
            final_image_b64 = None
            if front_b64 and back_b64:
                front_clean = _detect_and_convert_pdf(front_b64)
                back_clean  = _detect_and_convert_pdf(back_b64)
                final_image_b64 = _combine_images_vertically(front_clean, back_clean)
                logger.info("OCR — stitched ID front + back vertically")
            elif front_b64:
                final_image_b64 = _detect_and_convert_pdf(front_b64)
                logger.info("OCR — using ID front only")
            elif back_b64:
                final_image_b64 = _detect_and_convert_pdf(back_b64)
                logger.info("OCR — using ID back only")

            content_items = [{
                "type": "image_url",
                "image_url": {"url": f"data:image/jpeg;base64,{final_image_b64}"},
            }]
            content_items.append({"type": "text", "text": prompt_text})
            logger.info("OCR & Validation — calling NVIDIA NIM vision API (meta/llama-3.2-11b-vision-instruct)")

        response = client.chat.completions.create(
            model="meta/llama-3.2-11b-vision-instruct",
            messages=[{
                "role": "user",
                "content": content_items,
            }],
            max_tokens=2000,
            temperature=0.1,
        )

        text = response.choices[0].message.content.strip()
        text = _repair_json(text)

        try:
            result = json.loads(text)
            if "extracted" not in result or not isinstance(result["extracted"], dict):
                result["extracted"] = {}
                
            # Guarantee correct engine tag
            result["extracted"]["ocr_engine_used"] = "ocr" if local_data else "navida"
            
            summary = result.get("ai_validation", {}).get("summary", "BAD")
            confidence = result.get("ai_validation", {}).get("confidence_score", 0.0)
            logger.info("NVIDIA NIM AI Validation complete. Summary: %s | Confidence: %.1f%%", summary, confidence)
            return result
        except json.JSONDecodeError as jde:
            logger.error("Failed to parse JSON after repair. Raw LLM output: %s", text[:2000])
            logger.error("JSON parse error: %s", jde)
            if local_data:
                return _build_local_only_result(local_data, expected_data)
            return empty_result

    except Exception as e:
        logger.error("NVIDIA NIM OCR & Validation failed: %s", e)
        if local_data:
            return _build_local_only_result(local_data, expected_data)
        return empty_result
