"""
KYC cross-validation and report management service.
"""

from __future__ import annotations

import base64
import logging
import os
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


def decode_and_save_images(
    user_id: str,
    selfie_b64: str,
    id_front_b64: Optional[str] = None,
    id_back_b64: Optional[str] = None,
) -> tuple:
    """
    Decode and persist selfie + optional ID front/back images to disk.

    Returns:
        (selfie_path, id_front_path, id_back_path) — paths to saved JPEGs; front/back may be None.
    """
    kyc_dir = os.path.join(settings.UPLOAD_DIR, "kyc", user_id)
    os.makedirs(kyc_dir, exist_ok=True)

    # Selfie (always required)
    selfie_path = os.path.join(kyc_dir, "selfie.jpg")
    with open(selfie_path, "wb") as f:
        f.write(base64.b64decode(_strip_data_url(selfie_b64)))

    # ID front (optional)
    id_front_path = None
    if id_front_b64:
        id_front_path = os.path.join(kyc_dir, "id_front.jpg")
        with open(id_front_path, "wb") as f:
            f.write(base64.b64decode(_strip_data_url(id_front_b64)))

    # ID back (optional)
    id_back_path = None
    if id_back_b64:
        id_back_path = os.path.join(kyc_dir, "id_back.jpg")
        with open(id_back_path, "wb") as f:
            f.write(base64.b64decode(_strip_data_url(id_back_b64)))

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

def _normalize(value: Optional[str]) -> str:
    """Lower-case + strip for forgiving comparison."""
    return (value or "").strip().lower()


def _date_str(d: Optional[date]) -> Optional[str]:
    return d.isoformat() if d else None


def validate_kyc_data(
    user: User,
    researcher_or_org: Optional[Any],
    ocr_data: Dict[str, Any],
    face_confidence: float,
    face_threshold: float,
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
        "note": f"Threshold: {face_threshold:.0f}%",
    })

    # ---- Full Name ----
    user_name = _normalize(user.full_name)
    ocr_name = _normalize(ocr_data.get("full_name"))
    if ocr_name:
        name_match = ocr_name in user_name or user_name in ocr_name
        results.append({
            "field": "Full Name",
            "user_value": user.full_name,
            "ocr_value": ocr_data.get("full_name"),
            "status": "PASS" if name_match else "FAIL",
            "note": None,
        })

    # ---- Researcher-specific checks ----
    if researcher_or_org and isinstance(researcher_or_org, Researcher):
        researcher = researcher_or_org

        # Date of Birth
        researcher_dob = _date_str(researcher.date_of_birth)
        ocr_dob = ocr_data.get("date_of_birth")
        if researcher_dob or ocr_dob:
            results.append({
                "field": "Date of Birth",
                "user_value": researcher_dob,
                "ocr_value": ocr_dob,
                "status": "PASS" if researcher_dob == ocr_dob else (
                    "SKIPPED" if not researcher_dob else "FAIL"
                ),
                "note": "User has not entered DOB" if not researcher_dob else None,
            })

        # ID Number
        researcher_id_num = _normalize(researcher.id_number)
        ocr_id_num = _normalize(ocr_data.get("id_number"))
        if researcher_id_num or ocr_id_num:
            results.append({
                "field": "ID Number",
                "user_value": researcher.id_number,
                "ocr_value": ocr_data.get("id_number"),
                "status": "PASS" if (researcher_id_num and researcher_id_num == ocr_id_num) else (
                    "SKIPPED" if not researcher_id_num else "FAIL"
                ),
                "note": "User has not entered ID number" if not researcher_id_num else None,
            })

        # Nationality
        researcher_nat = _normalize(researcher.nationality)
        ocr_nat = _normalize(ocr_data.get("nationality"))
        if researcher_nat or ocr_nat:
            results.append({
                "field": "Nationality",
                "user_value": researcher.nationality,
                "ocr_value": ocr_data.get("nationality"),
                "status": "PASS" if (researcher_nat and researcher_nat in ocr_nat) else (
                    "SKIPPED" if not researcher_nat else "WARN"
                ),
                "note": None,
            })

    # ---- Egyptian ID structural validation ----
    if (
        researcher_or_org
        and isinstance(researcher_or_org, Researcher)
        and _normalize(getattr(researcher_or_org, "nationality", None)) == "eg"
        and researcher_or_org.id_number
    ):
        from app.utils.egyptian_id import parse_egyptian_id, validate_egyptian_id_structure

        is_valid, description = validate_egyptian_id_structure(researcher_or_org.id_number)
        results.append({
            "field": "Egyptian ID Structure",
            "user_value": researcher_or_org.id_number,
            "ocr_value": description,
            "status": "PASS" if is_valid else "FAIL",
            "note": None if is_valid else description,
        })

        # ---- Egyptian ID DOB cross-check ----
        if is_valid:
            parsed = parse_egyptian_id(researcher_or_org.id_number)
            researcher_dob = _date_str(researcher_or_org.date_of_birth) if researcher_or_org else None
            id_dob = parsed["date_of_birth"] if parsed else None
            if id_dob:
                results.append({
                    "field": "ID DOB Cross-check",
                    "user_value": researcher_dob,
                    "ocr_value": id_dob,
                    "status": (
                        "PASS" if researcher_dob == id_dob
                        else "SKIPPED" if not researcher_dob
                        else "FAIL"
                    ),
                    "note": (
                        "DOB not on file" if not researcher_dob
                        else None if researcher_dob == id_dob
                        else f"ID encodes {id_dob} but profile has {researcher_dob}"
                    ),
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
