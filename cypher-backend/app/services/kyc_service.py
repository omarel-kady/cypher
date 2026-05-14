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
from app.models.meta import Audit_Log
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

def _normalize(value: Optional[str]) -> str:
    """Lower-case + strip for forgiving comparison."""
    return (value or "").strip().lower()


def _date_str(d: Optional[date]) -> Optional[str]:
    return d.isoformat() if d else None


def _fuzzy_name_match(a: str, b: str) -> bool:
    """Check if two names match loosely (order-independent word match)."""
    if not a or not b:
        return False
    a_norm = _normalize(a)
    b_norm = _normalize(b)
    # Exact substring match
    if a_norm in b_norm or b_norm in a_norm:
        return True
    # Word-set overlap (handles different name ordering)
    a_words = set(a_norm.split())
    b_words = set(b_norm.split())
    if len(a_words) == 0 or len(b_words) == 0:
        return False
    overlap = a_words & b_words
    # At least 50% of the shorter set must overlap
    min_len = min(len(a_words), len(b_words))
    return len(overlap) >= max(1, min_len * 0.5)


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
        "note": f"Threshold: {face_threshold:.0f}%",
    })

    # ---- AI Field Validations ----
    if ai_validation and "field_checks" in ai_validation:
        for check in ai_validation.get("field_checks", []):
            results.append({
                "field": check.get("field", "Unknown Field"),
                "user_value": check.get("user_value"),
                "ocr_value": check.get("ocr_value"),
                "status": check.get("status", "WARN"),
                "note": check.get("note"),
            })
    else:
        results.append({
            "field": "AI Document Validation",
            "user_value": None,
            "ocr_value": None,
            "status": "SKIPPED",
            "note": "AI validation was not performed or failed.",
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

            # Egyptian ID gender cross-check
            if parsed and parsed.get("gender") and researcher_or_org.gender:
                eg_gender = parsed["gender"]
                user_gender = _normalize(researcher_or_org.gender)
                results.append({
                    "field": "Gender (from ID#)",
                    "user_value": researcher_or_org.gender.upper(),
                    "ocr_value": eg_gender.upper(),
                    "status": "PASS" if user_gender == _normalize(eg_gender) else "FAIL",
                    "note": "Extracted from 14-digit ID pattern",
                })

    # ---- Gender Cross-check (Generic OCR) ----
    if researcher_or_org and hasattr(researcher_or_org, 'gender') and researcher_or_org.gender:
        claimed_gender = _normalize(researcher_or_org.gender)
        ocr_gender = _normalize(ocr_data.get("gender"))
        
        # Only add if not already covered by the structural check
        if ocr_gender and not any("Gender" in r.get("field", "") for r in results):
            results.append({
                "field": "Gender",
                "user_value": researcher_or_org.gender.upper(),
                "ocr_value": ocr_gender.upper(),
                "status": "PASS" if claimed_gender == ocr_gender else "FAIL",
                "note": None if claimed_gender == ocr_gender else "Gender mismatch",
            })

    # ---- Nationality / Country Match ----
    # Compare researcher.nationality (2-letter code) against OCR document_country or nationality
    if researcher_or_org and hasattr(researcher_or_org, 'nationality') and researcher_or_org.nationality:
        claimed_nat = _normalize(researcher_or_org.nationality)
        ocr_nat = _normalize(ocr_data.get("document_country") or ocr_data.get("nationality"))
        
        # Simple check for 2-letter code or fuzzy name match
        is_match = (claimed_nat == ocr_nat)
        if not is_match and len(ocr_nat) > 2:
            # Maybe the OCR extracted the full name (e.g. "Egypt") but we have "eg"
            # This is hard to check without a map, but we'll let the AI handle it mostly.
            # However, we can add a basic check if the claimed_nat is a substring of ocr_nat
            pass

        # We only add this if it's not already in ai_validation results to avoid duplicates
        if not any(r.get("field") == "Nationality" for r in results):
            results.append({
                "field": "Nationality",
                "user_value": researcher_or_org.nationality.upper(),
                "ocr_value": (ocr_data.get("document_country") or ocr_data.get("nationality") or "Unknown").upper(),
                "status": "PASS" if is_match else "WARN" if not ocr_nat else "FAIL",
                "note": None if is_match else "Country/Nationality mismatch" if ocr_nat else "Could not extract country from document",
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


def backfill_ai_review_fields(
    report: KYCVerificationReport,
    *,
    face_threshold: float = 70.0,
) -> bool:
    """
    Reconstruct derived AI review fields for reports created by older workers.

    Some existing rows already contain OCR output and validation results but are
    missing summary fields such as risk/rating/reasoning. This helper rebuilds
    those fields deterministically from the persisted validation data.
    """
    validation_results = report.validation_results or []
    if not validation_results:
        return False

    fail_count = sum(1 for r in validation_results if r.get("status") == "FAIL")
    warn_count = sum(1 for r in validation_results if r.get("status") == "WARN")
    pass_count = sum(1 for r in validation_results if r.get("status") == "PASS")

    face_confidence = float(report.face_match_confidence or 0.0)
    ai_confidence = float(report.ai_confidence_score or 0.0)

    rating = 10.0
    rating -= fail_count * 2.5
    rating -= warn_count * 0.5
    if face_confidence < face_threshold:
        rating -= 4.0
    rating = max(0.0, min(10.0, rating))

    if rating >= 8.0:
        risk_level = "LOW"
        derived_summary = "GOOD"
    elif rating >= 5.0:
        risk_level = "MEDIUM"
        derived_summary = "MODERATE"
    else:
        risk_level = "HIGH"
        derived_summary = "BAD"

    reasoning_lines = [
        "=== KYC AI Verification Report ===",
        f"Face Match: {face_confidence:.1f}% (threshold: {face_threshold:.0f}%) - {'PASS' if face_confidence >= face_threshold else 'FAIL'}",
        f"AI OCR Confidence: {ai_confidence:.1f}%",
        f"Validation Results: {pass_count} PASS, {warn_count} WARN, {fail_count} FAIL",
        "",
        "Field-by-field breakdown:",
    ]

    status_marker = {
        "PASS": "[PASS]",
        "WARN": "[WARN]",
        "FAIL": "[FAIL]",
        "SKIPPED": "[SKIPPED]",
    }
    for vr in validation_results:
        marker = status_marker.get(vr.get("status"), "[UNKNOWN]")
        label = vr.get("field") or "Unknown"
        note = vr.get("note") or vr.get("status") or "No details"
        reasoning_lines.append(f"  {marker} {label}: {note}")

    if fail_count > 0:
        reasoning_lines.append("")
        reasoning_lines.append(f"{fail_count} critical failure(s) detected. Manual review strongly recommended.")
    elif warn_count > 0:
        reasoning_lines.append("")
        reasoning_lines.append(f"{warn_count} warning(s) detected. Review advised.")
    else:
        reasoning_lines.append("")
        reasoning_lines.append("All checks passed. Submission looks genuine.")

    changed = False

    if report.verification_rating is None:
        report.verification_rating = rating
        changed = True
    if not report.risk_level:
        report.risk_level = risk_level
        changed = True
    if not report.ai_summary:
        report.ai_summary = derived_summary
        changed = True
    if report.ai_confidence_score is None:
        report.ai_confidence_score = ai_confidence
        changed = True
    if not report.ai_notes:
        report.ai_notes = (
            "Recovered from persisted validation results."
            if ai_confidence == 0.0
            else "Recovered from persisted validation results and OCR output."
        )
        changed = True
    if not report.detailed_reasoning:
        report.detailed_reasoning = "\n".join(reasoning_lines)
        changed = True

    return changed


def reconcile_review_status_from_audit(
    db: Session,
    report: KYCVerificationReport,
) -> bool:
    """
    Repair reports that were reviewed but left in PENDING_ADMIN_REVIEW.

    Older failing review requests wrote audit rows and review metadata but did
    not persist the final KYC status. We recover the intended final state from
    the latest KYC_REVIEWED audit payload.
    """
    if report.overall_status != KYCStatus.PENDING_ADMIN_REVIEW:
        return False
    if not report.reviewed_at and not report.reviewed_by_user_id and not report.admin_feedback:
        return False

    audit = (
        db.query(Audit_Log)
        .filter(
            Audit_Log.action == "KYC_REVIEWED",
            Audit_Log.target_entity == "kyc_verification_report",
            Audit_Log.target_entity_id == report.report_id,
        )
        .order_by(Audit_Log.timestamp.desc())
        .first()
    )
    if not audit or not isinstance(audit.new_payload, dict):
        return False

    approved = audit.new_payload.get("approved")
    if approved is True:
        report.overall_status = KYCStatus.APPROVED
    elif approved is False:
        report.overall_status = KYCStatus.REJECTED
    else:
        return False

    if not report.admin_feedback:
        report.admin_feedback = audit.new_payload.get("admin_feedback")
    if not report.admin_override_reason:
        report.admin_override_reason = audit.new_payload.get("override_reason")

    return True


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
