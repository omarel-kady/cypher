"""
KYC cross-validation and report management service.
"""

from __future__ import annotations

import base64
import logging
import os
import re
from datetime import date, datetime, timezone
from typing import List, Optional, Dict, Any

from sqlalchemy.orm import Session

from app.config import settings
from app.models.kyc import KYCVerificationReport, KYCStatus
from app.models.user import User, Researcher
from app.utils.uuid_helpers import generate_uuid_bin

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Image helpers
# ---------------------------------------------------------------------------

def _strip_data_url(b64: str) -> str:
    """Strip data URL prefix (e.g. 'data:image/jpeg;base64,') from base64 string."""
    if "," in b64:
        return b64.split(",", 1)[1]
    return b64


def _sanitize_email_for_path(email: str) -> str:
    """Sanitize email address for safe filesystem use."""
    safe = re.sub(r'[^a-zA-Z0-9._-]', '_', email or 'unknown')
    return safe[:64]  # limit length


def decode_and_save_images(
    user_id: str,
    user_email: str,
    selfie_b64: str,
    id_front_b64: Optional[str] = None,
    id_back_b64: Optional[str] = None,
) -> tuple:
    """
    Decode and persist selfie + optional ID front/back images to disk.
    Images are stored in uploads/kyc/{sanitized_email}/{user_id}/ for easy identification.

    Returns:
        (selfie_path, id_front_path, id_back_path) — paths to saved JPEGs; front/back may be None.
    """
    safe_email = _sanitize_email_for_path(user_email)
    kyc_dir = os.path.join(settings.UPLOAD_DIR, "kyc", safe_email, user_id)
    os.makedirs(kyc_dir, exist_ok=True)

    # Selfie (always required)
    selfie_path = os.path.join(kyc_dir, "selfie.jpg")
    with open(selfie_path, "wb") as f:
        f.write(base64.b64decode(_strip_data_url(selfie_b64)))

    # ID front (optional)
    id_front_path = None
    if id_front_b64:
        clean = _strip_data_url(id_front_b64)
        # Detect file type from base64 header
        try:
            raw = base64.b64decode(clean[:16])
            ext = "pdf" if raw[:5] == b'%PDF-' else "jpg"
        except Exception:
            ext = "jpg"
        id_front_path = os.path.join(kyc_dir, f"id_front.{ext}")
        with open(id_front_path, "wb") as f:
            f.write(base64.b64decode(clean))

    # ID back (optional)
    id_back_path = None
    if id_back_b64:
        clean = _strip_data_url(id_back_b64)
        try:
            raw = base64.b64decode(clean[:16])
            ext = "pdf" if raw[:5] == b'%PDF-' else "jpg"
        except Exception:
            ext = "jpg"
        id_back_path = os.path.join(kyc_dir, f"id_back.{ext}")
        with open(id_back_path, "wb") as f:
            f.write(base64.b64decode(clean))

    logger.info("[KYC] Images saved for user %s (%s) → %s", user_id, user_email, kyc_dir)
    return selfie_path, id_front_path, id_back_path


# ---------------------------------------------------------------------------
# Report factory
# ---------------------------------------------------------------------------

def create_initial_report(
    db: Session,
    user_id: str,
    selfie_path: str,
    id_front_path: Optional[str] = None,
    id_back_path: Optional[str] = None,
    id_front_b64: Optional[str] = None,
    id_back_b64: Optional[str] = None,
    selfie_b64: Optional[str] = None,
    browser_liveness_score: Optional[float] = None,
) -> KYCVerificationReport:
    """Create a KYCVerificationReport in PROCESSING state and persist to DB."""
    report = KYCVerificationReport(
        report_id=generate_uuid_bin(),
        user_id=user_id,
        selfie_path=selfie_path,
        id_front_path=id_front_path,
        id_back_path=id_back_path,
        id_front_b64=id_front_b64,
        id_back_b64=id_back_b64,
        selfie_b64=selfie_b64,
        browser_liveness_score=browser_liveness_score,
        overall_status=KYCStatus.PROCESSING,
        submitted_at=datetime.now(timezone.utc),
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


# ---------------------------------------------------------------------------
# Cross-validation engine
# ---------------------------------------------------------------------------

ARABIC_TO_ENGLISH_MAP = {
    'أ': 'a', 'إ': 'i', 'آ': 'a', 'ا': 'a',
    'ب': 'b',
    'ت': 't', 'ة': 't',
    'ث': 'th',
    'ج': 'j',
    'ح': 'h',
    'خ': 'kh',
    'د': 'd',
    'ذ': 'z',
    'ر': 'r',
    'ز': 'z',
    'س': 's',
    'ش': 'sh',
    'ص': 's',
    'ض': 'd',
    'ط': 't',
    'ظ': 'z',
    'ع': 'a',
    'غ': 'gh',
    'ف': 'f',
    'ق': 'q',
    'ك': 'k',
    'ل': 'l',
    'م': 'm',
    'ن': 'n',
    'ه': 'h',
    'و': 'w',
    'ى': 'y', 'ي': 'y',
    'ئ': 'y', 'ؤ': 'w', 'ء': ''
}


def _normalize(value: Optional[str]) -> str:
    """Lower-case + strip for forgiving comparison."""
    return (value or "").strip().lower()


def _date_str(d: Optional[date]) -> Optional[str]:
    return d.isoformat() if d else None


def contains_arabic(text: str) -> bool:
    """Check if the string contains any Arabic characters."""
    return any(
        '\u0600' <= char <= '\u06FF' or
        '\u0750' <= char <= '\u077F' or
        '\u08A0' <= char <= '\u08FF' or
        '\uFB50' <= char <= '\uFDFF' or
        '\uFE70' <= char <= '\uFEFF'
        for char in text
    )


def normalize_arabic(text: str) -> str:
    """Clean Arabic text: remove diacritics, standardize letters, strip 'al' prefix."""
    if not text:
        return ""
    # Strip diacritics
    text = re.sub(r'[\u064B-\u0652]', '', text)
    # Join "عبد" to next word
    text = re.sub(r'\bعبد\s+', 'عبد', text)
    # Standardize common characters
    text = text.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا')
    text = text.replace('ة', 'ه')
    text = text.replace('ى', 'ي')
    
    # Strip "ال" prefix from words if they start with it
    words = text.split()
    cleaned_words = []
    for w in words:
        if w.startswith('ال') and len(w) > 3:
            w = w[2:]
        cleaned_words.append(w)
    
    text = " ".join(cleaned_words)
    text = re.sub(r'\s+', ' ', text).strip()
    return text


def normalize_name_string(name: str) -> str:
    """Merge compound prefixes, remove common articles/titles, and normalize spaces."""
    if not name:
        return ""
    s = name.strip().lower()
    
    # Merge common prefixes to next word for unified comparison
    s = re.sub(r'\bعبد\s+', 'عبد', s)
    s = re.sub(r'\babd\s+el\s+', 'abdel', s)
    s = re.sub(r'\babd\s+al\s+', 'abdal', s)
    s = re.sub(r'\babd\s+', 'abd', s)
    s = re.sub(r'\babu\s+', 'abu', s)
    s = re.sub(r'\babou\s+', 'abou', s)
    
    # Strip English/Latin articles "el ", "al ", "del " at the beginning of names
    s = re.sub(r'\b(el|al|del)\s+', '', s)
    return s


def clean_and_consonants(name: str) -> str:
    """Generate a consonant-only phonetic signature for Latin/transliterated words."""
    if not name:
        return ""
    
    # Transliterate Arabic letters
    chars = []
    for char in name:
        chars.append(ARABIC_TO_ENGLISH_MAP.get(char, char))
    s = "".join(chars).lower()
    
    # Remove duplicate consecutive letters
    s = re.sub(r'([a-z])\1+', r'\1', s)
    
    # Normalize similar phonemes
    s = s.replace("ph", "f")
    s = s.replace("gh", "g")
    s = s.replace("kh", "k")
    s = s.replace("th", "t")
    s = s.replace("sh", "x")
    s = s.replace("j", "g")  # Egyptian ID specific transliteration variant
    s = s.replace("c", "k")
    s = s.replace("q", "k")
    
    # Remove vowels and glides/soft sounds
    s = re.sub(r'[aeiouywh]', '', s)
    return s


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
        "foreignbornabroad": "foreign",
    }
    return mappings.get(c, c)


def check_name_match(claimed: Optional[str], extracted: Optional[str]) -> tuple[str, Optional[str]]:
    """Strictly compare claimed name against extracted ID name using Arabic or phonetic checks."""
    if not claimed:
        return "SKIPPED", "Not claimed by user"
    if not extracted:
        return "FAIL", "Could not extract field from card"
        
    claimed_norm = normalize_name_string(claimed)
    extracted_norm = normalize_name_string(extracted)
    
    # If both contain Arabic characters, perform strict Arabic comparison
    if contains_arabic(claimed_norm) and contains_arabic(extracted_norm):
        c_clean = normalize_arabic(claimed_norm)
        e_clean = normalize_arabic(extracted_norm)
        
        c_words = c_clean.split()
        e_words = e_clean.split()
        
        if not c_words or not e_words:
            return "FAIL", "Empty name after normalization"
            
        # First word (First Name) must match exactly
        if c_words[0] != e_words[0]:
            return "FAIL", f"First name mismatch: claimed '{c_words[0]}' but card shows '{e_words[0]}'"
            
        # All claimed words must be present in extracted words to confirm identity
        missing_words = [w for w in c_words if w not in e_words]
        if missing_words:
            return "FAIL", f"Name mismatch: components {missing_words} are missing from card name"
            
        return "PASS", None
    else:
        # Cross-lingual or Latin phonetic consonant comparison
        c_consonants = [clean_and_consonants(w) for w in claimed_norm.split()]
        e_consonants = [clean_and_consonants(w) for w in extracted_norm.split()]
        
        # Strip empty words
        c_consonants = [w for w in c_consonants if w]
        e_consonants = [w for w in e_consonants if w]
        
        if not c_consonants or not e_consonants:
            return "FAIL", "Empty name after phonetic normalization"
            
        # First word must match phonetically
        if c_consonants[0] != e_consonants[0]:
            return "FAIL", f"First name mismatch: claimed phonetic '{c_consonants[0]}' but card shows '{e_consonants[0]}'"
            
        # All claimed phonetic components must be present in extracted card components
        missing_consonants = [w for w in c_consonants if w not in e_consonants]
        if missing_consonants:
            return "FAIL", f"Name mismatch: phonetic components {missing_consonants} not found on card"
            
        return "PASS", None


def check_id_number_match(claimed: Optional[str], extracted: Optional[str]) -> tuple[str, Optional[str]]:
    """Strictly compare claimed and extracted ID numbers."""
    if not claimed:
        return "SKIPPED", "Not claimed by user"
    if not extracted:
        return "FAIL", "Could not extract ID number from card"
    
    # Keep only digits for comparison
    c_clean = re.sub(r'\D', '', str(claimed))
    e_clean = re.sub(r'\D', '', str(extracted))
    
    if c_clean == e_clean and len(c_clean) > 0:
        return "PASS", None
    return "FAIL", f"ID Number mismatch: claimed '{claimed}' but card shows '{extracted}'"


def check_dob_match(claimed: Optional[Any], extracted: Optional[str]) -> tuple[str, Optional[str]]:
    """Strictly compare date of birth in YYYY-MM-DD format."""
    if not claimed:
        return "SKIPPED", "Not claimed by user"
    if not extracted:
        return "FAIL", "Could not extract date of birth from card"
        
    c_str = claimed.isoformat() if hasattr(claimed, 'isoformat') else str(claimed).strip()
    c_match = re.search(r'(\d{4})[-/](\d{2})[-/](\d{2})', c_str)
    e_match = re.search(r'(\d{4})[-/](\d{2})[-/](\d{2})', str(extracted).strip())
    
    if c_match and e_match:
        c_norm = f"{c_match.group(1)}-{c_match.group(2)}-{c_match.group(3)}"
        e_norm = f"{e_match.group(1)}-{e_match.group(2)}-{e_match.group(3)}"
        if c_norm == e_norm:
            return "PASS", None
            
    return "FAIL", f"Date of Birth mismatch: claimed '{claimed}' but card shows '{extracted}'"


def check_gender_match(claimed: Optional[str], extracted: Optional[str]) -> tuple[str, Optional[str]]:
    """Strictly compare gender (MALE/FEMALE)."""
    if not claimed:
        return "SKIPPED", "Not claimed by user"
    if not extracted:
        return "FAIL", "Could not extract gender from card"
    
    c_norm = str(claimed).strip().upper()
    e_norm = str(extracted).strip().upper()
    
    if c_norm == e_norm:
        return "PASS", None
    return "FAIL", f"Gender mismatch: claimed '{claimed}' but card shows '{extracted}'"


def normalize_nationality(val: Optional[str]) -> str:
    """Normalize nationality identifiers to standard 2-letter codes or lowercase names."""
    if not val:
        return ""
    v = str(val).strip().lower()
    if v in ("eg", "egypt", "egyptian", "مصر", "مصري", "مصرية"):
        return "eg"
    return v


def check_nationality_match(claimed: Optional[str], extracted: Optional[str]) -> tuple[str, Optional[str]]:
    """Compare claimed and extracted nationality."""
    if not claimed:
        return "SKIPPED", "Not claimed by user"
    if not extracted:
        return "FAIL", "Could not extract nationality from card"
        
    c_norm = normalize_nationality(claimed)
    e_norm = normalize_nationality(extracted)
    
    if c_norm == e_norm or c_norm in e_norm or e_norm in c_norm:
        return "PASS", None
    return "FAIL", f"Nationality mismatch: claimed '{claimed}' but card shows '{extracted}'"


def check_city_match(claimed: Optional[str], extracted: Optional[str]) -> tuple[str, Optional[str]]:
    """Compare claimed and extracted city/governorate."""
    if not claimed:
        return "SKIPPED", "Not claimed by user"
    if not extracted:
        return "FAIL", "Could not extract city from card"
        
    c_norm = normalize_egyptian_city(claimed)
    e_norm = normalize_egyptian_city(extracted)
    
    if c_norm == e_norm:
        return "PASS", None
    return "FAIL", f"City mismatch: claimed '{claimed}' but card shows '{extracted}'"


def check_address_match(claimed: Optional[str], extracted: Optional[str]) -> tuple[str, Optional[str]]:
    """Compare claimed and extracted addresses loosely but securely."""
    if not claimed:
        return "SKIPPED", "Not claimed by user"
    if not extracted:
        return "FAIL", "Could not extract address from card"
        
    c_norm = normalize_name_string(claimed)
    e_norm = normalize_name_string(extracted)
    
    if c_norm == e_norm or c_norm in e_norm or e_norm in c_norm:
        return "PASS", None
        
    c_words = set(re.findall(r'\w+', c_norm))
    e_words = set(re.findall(r'\w+', e_norm))
    
    # Remove common filler words
    noise = {'شارع', 'ش', 'محافظه', 'محافظة', 'مدينه', 'مدينة', 'مصر', 'street', 'st', 'cairo', 'egypt'}
    c_words_filtered = c_words - noise
    e_words_filtered = e_words - noise
    
    # Check exact word overlap
    overlap = c_words_filtered & e_words_filtered
    if len(overlap) >= 1:
        return "PASS", "Address partial match confirmed"
        
    # Check phonetic consonant overlap
    c_consonants = {clean_and_consonants(w) for w in c_words_filtered if clean_and_consonants(w)}
    e_consonants = {clean_and_consonants(w) for w in e_words_filtered if clean_and_consonants(w)}
    overlap_consonants = c_consonants & e_consonants
    if len(overlap_consonants) >= 1:
        return "PASS", "Address phonetic partial match confirmed"
        
    return "FAIL", f"Address mismatch: claimed '{claimed}' but card shows '{extracted}'"


def validate_kyc_data(
    user: User,
    researcher_or_org: Optional[Any],
    ocr_data: Dict[str, Any],
    face_confidence: float,
    face_threshold: float,
    ai_validation: Optional[Dict[str, Any]] = None,
) -> List[Dict[str, Any]]:
    """
    Compare OCR-extracted fields against the user's stored profile.

    Returns a list of ValidationResult dicts.
    """
    results: List[Dict[str, Any]] = []

    # ---- Facial Match ----
    results.append({
        "field": "Facial Match",
        "user_value": "Live Selfie",
        "ocr_value": f"{face_confidence:.1f}%",
        "status": "PASS" if face_confidence >= face_threshold else "FAIL",
        "note": f"Browser liveness score (threshold: {face_threshold:.0f}%)",
    })

    # Expected values from user claims
    expected_full_name = user.full_name
    expected_name_on_id = researcher_or_org.full_name_on_id if researcher_or_org and hasattr(researcher_or_org, 'full_name_on_id') else None
    expected_arabic_name = researcher_or_org.full_name_arabic if researcher_or_org and hasattr(researcher_or_org, 'full_name_arabic') else None
    expected_dob = researcher_or_org.date_of_birth if researcher_or_org and hasattr(researcher_or_org, 'date_of_birth') else None
    expected_gender = researcher_or_org.gender if researcher_or_org and hasattr(researcher_or_org, 'gender') else None
    expected_id_number = researcher_or_org.id_number if researcher_or_org and hasattr(researcher_or_org, 'id_number') else None
    expected_nationality = researcher_or_org.nationality if researcher_or_org and hasattr(researcher_or_org, 'nationality') else None
    expected_address = researcher_or_org.kyc_address if researcher_or_org and hasattr(researcher_or_org, 'kyc_address') else None
    expected_city = researcher_or_org.kyc_city if researcher_or_org and hasattr(researcher_or_org, 'kyc_city') else None

    # Extracted values from document OCR
    extracted_full_name = ocr_data.get("full_name") or ocr_data.get("full_name_arabic")
    extracted_name_on_id = ocr_data.get("full_name")
    extracted_arabic_name = ocr_data.get("full_name_arabic")
    extracted_dob = ocr_data.get("date_of_birth")
    extracted_gender = ocr_data.get("gender")
    extracted_id_number = ocr_data.get("id_number")
    extracted_nationality = ocr_data.get("document_country") or ocr_data.get("nationality")
    extracted_address = ocr_data.get("address")
    extracted_city = ocr_data.get("city")

    checks = [
        ("Full Name", expected_full_name, extracted_full_name, check_name_match),
        ("Name on ID", expected_name_on_id, extracted_name_on_id, check_name_match),
        ("Arabic Name", expected_arabic_name, extracted_arabic_name, check_name_match),
        ("Date of Birth", expected_dob, extracted_dob, check_dob_match),
        ("Gender", expected_gender, extracted_gender, check_gender_match),
        ("ID Number", expected_id_number, extracted_id_number, check_id_number_match),
        ("Nationality", expected_nationality, extracted_nationality, check_nationality_match),
        ("Address", expected_address, extracted_address, check_address_match),
        ("City", expected_city, extracted_city, check_city_match),
    ]

    for field_name, u_val, o_val, validator in checks:
        status, note = validator(u_val, o_val)
        if status == "FAIL" and not note:
            note = f"Mismatch: claimed '{u_val}' but card shows '{o_val}'"
        
        results.append({
            "field": field_name,
            "user_value": str(u_val) if u_val is not None else None,
            "ocr_value": str(o_val) if o_val is not None else None,
            "status": status,
            "note": note,
        })

    # ---- Expiry date check ----
    expiry_str = ocr_data.get("expiry_date")
    if expiry_str:
        try:
            expiry = date.fromisoformat(expiry_str)
            is_valid = expiry >= date.today()
            results.append({
                "field": "Document Expiry",
                "user_value": None,
                "ocr_value": expiry_str,
                "status": "PASS" if is_valid else "FAIL",
                "note": "Document is expired" if not is_valid else None,
            })
        except ValueError:
            results.append({
                "field": "Document Expiry",
                "user_value": None,
                "ocr_value": expiry_str,
                "status": "WARN",
                "note": "Could not parse expiry date",
            })
            
    return results


def count_submissions_today(db: Session, user_id: str) -> int:
    """Count KYC submissions by this user within the current UTC day."""
    today_start = datetime.now(timezone.utc).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    return (
        db.query(KYCVerificationReport)
        .filter(
            KYCVerificationReport.user_id == user_id,
            KYCVerificationReport.submitted_at >= today_start,
        )
        .count()
    )
