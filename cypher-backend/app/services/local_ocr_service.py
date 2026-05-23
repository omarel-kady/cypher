import os
import re
import base64
import logging
from typing import Dict, Any, Optional, Tuple
import numpy as np
import cv2

logger = logging.getLogger(__name__)

# Directory containing model weights
WEIGHTS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "models", "weights")

DETECT_CARD_MODEL_PATH = os.path.join(WEIGHTS_DIR, "detect_id_card.pt")
DETECT_FIELDS_MODEL_PATH = os.path.join(WEIGHTS_DIR, "detect_odjects.pt")
DETECT_DIGITS_MODEL_PATH = os.path.join(WEIGHTS_DIR, "detect_id.pt")

# Lazy-loaded singletons to avoid loading models at startup
_easyocr_reader = None
_yolo_card = None
_yolo_fields = None
_yolo_digits = None

def get_ocr_reader():
    global _easyocr_reader
    if _easyocr_reader is None:
        import easyocr
        logger.info("Initializing EasyOCR reader (Arabic/English)...")
        _easyocr_reader = easyocr.Reader(['ar', 'en'], gpu=False)
    return _easyocr_reader

def get_yolo_card():
    global _yolo_card
    if _yolo_card is None:
        from ultralytics import YOLO
        logger.info(f"Loading YOLO card detection model: {DETECT_CARD_MODEL_PATH}")
        _yolo_card = YOLO(DETECT_CARD_MODEL_PATH)
    return _yolo_card

def get_yolo_fields():
    global _yolo_fields
    if _yolo_fields is None:
        from ultralytics import YOLO
        logger.info(f"Loading YOLO fields detection model: {DETECT_FIELDS_MODEL_PATH}")
        _yolo_fields = YOLO(DETECT_FIELDS_MODEL_PATH)
    return _yolo_fields

def get_yolo_digits():
    global _yolo_digits
    if _yolo_digits is None:
        from ultralytics import YOLO
        logger.info(f"Loading YOLO digits detection model: {DETECT_DIGITS_MODEL_PATH}")
        _yolo_digits = YOLO(DETECT_DIGITS_MODEL_PATH)
    return _yolo_digits


def _decode_b64_to_cv2(b64_str: str) -> Optional[np.ndarray]:
    """Convert base64 string (optionally containing data URL prefix) to OpenCV image."""
    try:
        if "," in b64_str:
            b64_str = b64_str.split(",", 1)[1]
        img_bytes = base64.b64decode(b64_str)
        nparr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return img
    except Exception as e:
        logger.error(f"Failed to decode base64 to cv2 image: {e}")
        return None


def preprocess_image(cropped_image: np.ndarray) -> np.ndarray:
    """Preprocess the image for OCR (convert to grayscale)."""
    return cv2.cvtColor(cropped_image, cv2.COLOR_BGR2GRAY)


def extract_text(image: np.ndarray, bbox: Tuple[int, int, int, int]) -> str:
    """Crop target box, preprocess, and run EasyOCR."""
    x1, y1, x2, y2 = bbox
    cropped_image = image[y1:y2, x1:x2]
    if cropped_image.size == 0:
        return ""
    gray = preprocess_image(cropped_image)
    reader = get_ocr_reader()
    results = reader.readtext(gray, detail=0, paragraph=True)
    return " ".join(results).strip()


def detect_national_id(cropped_nid: np.ndarray) -> str:
    """Run YOLO digits model on the NID box and sort results left-to-right."""
    if cropped_nid.size == 0:
        return ""
    model = get_yolo_digits()
    results = model(cropped_nid, verbose=False)
    detected_info = []

    for result in results:
        for box in result.boxes:
            cls = int(box.cls[0].item())
            x1 = int(box.xyxy[0][0].item())
            detected_info.append((cls, x1))

    # Sort digits left-to-right by their x1 coordinate
    detected_info.sort(key=lambda x: x[1])
    id_number = "".join([str(cls) for cls, _ in detected_info])
    return id_number


def expand_bbox_height(bbox: Tuple[int, int, int, int], scale: float = 1.5, image_shape: tuple = None) -> Tuple[int, int, int, int]:
    """Expand bounding box height for better digit detection."""
    x1, y1, x2, y2 = bbox
    height = y2 - y1
    center_y = y1 + height // 2
    new_height = int(height * scale)
    new_y1 = max(center_y - new_height // 2, 0)
    new_y2 = min(center_y + new_height // 2, image_shape[0])
    return (x1, new_y1, x2, new_y2)


def decode_egyptian_id(id_number: str) -> Dict[str, Any]:
    """Decode the 14-digit Egyptian ID to extract birth date, governorate, and gender."""
    governorates = {
        '01': 'Cairo', '02': 'Alexandria', '03': 'Port Said', '04': 'Suez',
        '11': 'Damietta', '12': 'Dakahlia', '13': 'Ash Sharqia', '14': 'Kaliobeya',
        '15': 'Kafr El - Sheikh', '16': 'Gharbia', '17': 'Monoufia', '18': 'El Beheira',
        '19': 'Ismailia', '21': 'Giza', '22': 'Beni Suef', '23': 'Fayoum',
        '24': 'El Menia', '25': 'Assiut', '26': 'Sohag', '27': 'Qena',
        '28': 'Aswan', '29': 'Luxor', '31': 'Red Sea', '32': 'New Valley',
        '33': 'Matrouh', '34': 'North Sinai', '35': 'South Sinai', '88': 'Foreign'
    }

    if not id_number or len(id_number) < 14 or not id_number.isdigit():
        return {'Birth Date': None, 'Governorate': None, 'Gender': None}

    try:
        century_digit = int(id_number[0])
        year = int(id_number[1:3])
        month = int(id_number[3:5])
        day = int(id_number[5:7])
        governorate_code = id_number[7:9]
        gender_code = int(id_number[12:13])

        if century_digit == 2:
            full_year = 1900 + year
        elif century_digit == 3:
            full_year = 2000 + year
        else:
            full_year = 2000 + year

        gender = "MALE" if gender_code % 2 != 0 else "FEMALE"
        governorate = governorates.get(governorate_code, "Unknown")
        birth_date = f"{full_year:04d}-{month:02d}-{day:02d}"

        return {
            'Birth Date': birth_date,
            'Governorate': governorate,
            'Gender': gender
        }
    except Exception as e:
        logger.error(f"Error decoding Egyptian ID number: {e}")
        return {'Birth Date': None, 'Governorate': None, 'Gender': None}


def local_ocr_egyptian_id(front_b64: Optional[str], back_b64: Optional[str]) -> Optional[Dict[str, Any]]:
    """
    Perform local Egyptian ID OCR using YOLO and EasyOCR models.
    Returns structured results aligned with local schema, or None if extraction fails.
    """
    if not front_b64:
        logger.warning("No front ID image provided for local OCR.")
        return None

    try:
        image = _decode_b64_to_cv2(front_b64)
        if image is None:
            return None

        # 1. Detect and Crop ID Card
        card_model = get_yolo_card()
        card_results = card_model(image, verbose=False)
        cropped_image = image

        for result in card_results:
            if len(result.boxes) > 0:
                # Crop utilizing the best confidence card box detected
                best_box = max(result.boxes, key=lambda b: b.conf[0].item())
                x1, y1, x2, y2 = map(int, best_box.xyxy[0])
                cropped_image = image[y1:y2, x1:x2]
                break

        # 2. Detect fields inside the ID Card (try rotations to auto-handle rotated image uploads)
        fields_model = get_yolo_fields()
        best_rotation = cropped_image
        best_fields_count = -1
        best_results = None

        rotations = [
            (0, cropped_image),
            (90, cv2.rotate(cropped_image, cv2.ROTATE_90_CLOCKWISE)),
            (180, cv2.rotate(cropped_image, cv2.ROTATE_180)),
            (270, cv2.rotate(cropped_image, cv2.ROTATE_90_COUNTERCLOCKWISE))
        ]

        for angle, rot_img in rotations:
            field_results = fields_model(rot_img, verbose=False)
            boxes_count = sum(len(res.boxes) for res in field_results)
            if boxes_count > best_fields_count:
                best_fields_count = boxes_count
                best_rotation = rot_img
                best_results = field_results

        cropped_image = best_rotation
        field_results = best_results

        first_name = ""
        last_name = ""
        nid = ""
        address = ""
        serial = ""

        for result in field_results:
            for box in result.boxes:
                bbox = [int(coord) for coord in box.xyxy[0].tolist()]
                class_id = int(box.cls[0].item())
                class_name = result.names[class_id]

                if class_name == 'firstName':
                    first_name = extract_text(cropped_image, bbox)
                elif class_name == 'lastName':
                    last_name = extract_text(cropped_image, bbox)
                elif class_name == 'serial':
                    serial = extract_text(cropped_image, bbox)
                elif class_name == 'address':
                    address = extract_text(cropped_image, bbox)
                elif class_name == 'nid':
                    expanded = expand_bbox_height(bbox, scale=1.5, image_shape=cropped_image.shape)
                    cropped_nid = cropped_image[expanded[1]:expanded[3], expanded[0]:expanded[2]]
                    nid = detect_national_id(cropped_nid)

        full_name_arabic = f"{first_name} {last_name}".strip()
        decoded = decode_egyptian_id(nid)

        logger.info(f"Local YOLO+EasyOCR result: name='{full_name_arabic}', ID='{nid}'")

        # Map back to our standard OCR service format
        return {
            "full_name": full_name_arabic,  # native
            "full_name_arabic": full_name_arabic,
            "date_of_birth": decoded["Birth Date"],
            "gender": decoded["Gender"],
            "id_number": nid,
            "expiry_date": None,
            "nationality": "EG",
            "document_country": "EG",
            "id_type": "NATIONAL_ID",
            "address": address if address else None,
            "city": decoded["Governorate"]
        }

    except Exception as e:
        logger.exception(f"Local Egyptian ID OCR failed: {e}")
        return None
