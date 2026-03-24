"""
Mock OCR service — extracts identity data from ID card images.

The function signature and return type are designed to be a drop-in
replacement when integrating a real OCR provider.

TODO (AWS Rekognition): Replace the body of `extract_id_data` with:
    import boto3
    client = boto3.client('rekognition', region_name='us-east-1')
    with open(image_path, 'rb') as f:
        response = client.detect_text(Image={'Bytes': f.read()})
    # Parse response['TextDetections'] to extract structured fields.

TODO (Google Cloud Vision):
    from google.cloud import vision
    client = vision.ImageAnnotatorClient()
    with open(image_path, 'rb') as f:
        image = vision.Image(content=f.read())
    response = client.text_detection(image=image)
    # Parse response.text_annotations
"""

import random
import logging
from typing import Dict, Any

logger = logging.getLogger(__name__)


def extract_id_data(image_path: str, side: str = "front") -> Dict[str, Any]:
    """
    Extract identity fields from an ID card image.

    Args:
        image_path: Absolute path to the image file.
        side: "front" or "back" — affects which fields are expected.

    Returns:
        Dict matching OCRExtractedData schema fields.
    """
    logger.info("OCR extraction (mock) for %s [side=%s]", image_path, side)

    # -----------------------------------------------------------------
    # MOCK IMPLEMENTATION
    # In production, call your OCR provider here and parse the response.
    # The mock returns plausible data that the validation engine can use.
    # -----------------------------------------------------------------

    # Simulate a very small processing delay per spec
    # (real OCR APIs typically take 1-3 seconds)

    if side == "front":
        return {
            "full_name": "MOCK OCR NAME",          # will be compared to user profile
            "date_of_birth": "1990-01-15",
            "id_number": "EG-MOCK-123456",
            "expiry_date": "2028-12-31",
            "nationality": "Egyptian",
            "document_country": "EG",
            "id_type": "NATIONAL_ID",
            "mrz_line1": None,
            "mrz_line2": None,
        }
    else:  # back
        return {
            "address": "123 Mock Street, Cairo, Egypt",
            "full_name": "MOCK OCR NAME",
            "id_number": "EG-MOCK-123456",
            "id_type": "NATIONAL_ID",
            "mrz_line1": "IDEGYMOCK123456<<<<<<<<<<<<<<<",
            "mrz_line2": "9001151M2812318EGY<<<<<<<<<<<4",
        }


def merge_front_back_ocr(front: Dict[str, Any], back: Dict[str, Any]) -> Dict[str, Any]:
    """Merge front and back OCR results, preferring front for duplicates."""
    merged = {**back, **front}
    # back address is usually the authoritative address field
    if back.get("address"):
        merged["address"] = back["address"]
    return merged
