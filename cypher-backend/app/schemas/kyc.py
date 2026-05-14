"""
Pydantic schemas for the KYC pipeline.
"""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, field_validator
import base64


# ---------------------------------------------------------------------------
# Sub-schemas
# ---------------------------------------------------------------------------

class OCRExtractedData(BaseModel):
    full_name: Optional[str] = None
    full_name_arabic: Optional[str] = None
    date_of_birth: Optional[str] = None   # kept as string for flexibility ("1990-05-12")
    gender: Optional[str] = None          # "MALE" | "FEMALE"
    id_number: Optional[str] = None
    expiry_date: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None            # City extracted from ID
    nationality: Optional[str] = None
    document_country: Optional[str] = None
    id_type: Optional[str] = None         # "NATIONAL_ID" | "PASSPORT" | "DRIVER_LICENSE"
    mrz_line1: Optional[str] = None
    mrz_line2: Optional[str] = None


class ValidationResult(BaseModel):
    field: str                  # e.g. "Full Name", "Date of Birth"
    user_value: Optional[str]   # value from user's profile
    ocr_value: Optional[str]    # value extracted by OCR
    status: str                 # "PASS" | "FAIL" | "WARN" | "SKIPPED"
    note: Optional[str] = None  # brief explanation


# ---------------------------------------------------------------------------
# User-facing schemas
# ---------------------------------------------------------------------------

_MAX_IMAGE_BYTES = 5_000_000  # 5 MB — allows high-quality scans / PDF pages

class KYCVerificationCreate(BaseModel):
    """Full KYC submission: selfie + ID front/back + personal identity fields."""
    selfie_b64:   str
    id_front_b64: Optional[str] = None
    id_back_b64:  Optional[str] = None
    nationality:       Optional[str] = None   # ISO-3166-1 alpha-2 (e.g. "EG")
    id_number:         Optional[str] = None   # raw user-entered value
    id_type:           Optional[str] = None   # "NATIONAL_ID" | "PASSPORT" | "DRIVER_LICENSE"
    date_of_birth:     Optional[str] = None   # YYYY-MM-DD
    gender:            Optional[str] = None   # "MALE" | "FEMALE"
    full_name_on_id:   Optional[str] = None   # name exactly as printed on the ID
    address:           Optional[str] = None
    full_name_arabic:  Optional[str] = None   # Arabic name on the ID
    liveness_score:    Optional[float] = None # 0.0 - 1.0 from browser-side check

    @field_validator("selfie_b64", "id_front_b64", "id_back_b64", mode="before")
    @classmethod
    def validate_base64_size(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        # Strip data URL prefix if present (data:image/jpeg;base64,...)
        raw_b64 = v
        if "," in raw_b64:
            raw_b64 = raw_b64.split(",", 1)[1]
        try:
            raw = base64.b64decode(raw_b64)
        except Exception:
            raise ValueError("Invalid base64 image data")
        if len(raw) > _MAX_IMAGE_BYTES:
            raise ValueError(
                f"Image too large ({len(raw):,} bytes). Maximum is {_MAX_IMAGE_BYTES // 1_000_000} MB per image."
            )
        return v


class KYCVerificationResponse(BaseModel):
    report_id: str
    status: str
    message: str


class KYCStatusResponse(BaseModel):
    report_id: str
    overall_status: str
    submitted_at: datetime
    reviewed_at: Optional[datetime] = None
    validation_results: Optional[List[ValidationResult]] = None
    face_match_confidence: Optional[float] = None
    admin_feedback: Optional[str] = None
    ai_summary: Optional[str] = None
    ai_notes: Optional[str] = None
    ai_confidence_score: Optional[float] = None
    verification_rating: Optional[float] = None
    risk_level: Optional[str] = None
    detailed_reasoning: Optional[str] = None


# ---------------------------------------------------------------------------
# Admin-facing schemas
# ---------------------------------------------------------------------------

class AdminKYCReviewRequest(BaseModel):
    approved: bool
    admin_feedback: Optional[str] = None
    override_reason: Optional[str] = None   # required if approving with FAIL flags


class AdminKYCListItem(BaseModel):
    report_id: str
    user_id: str
    user_email: Optional[str] = None
    user_full_name: Optional[str] = None
    overall_status: str
    submitted_at: datetime
    face_match_confidence: Optional[float] = None
    fail_count: int = 0   # number of FAIL validation results
    ai_summary: Optional[str] = None
    ai_notes: Optional[str] = None
    ai_confidence_score: Optional[float] = None
    risk_level: Optional[str] = None
    verification_rating: Optional[float] = None


class AdminKYCReportDetail(BaseModel):
    report_id: str
    user_id: str
    user_email: Optional[str] = None
    user_full_name: Optional[str] = None
    nationality: Optional[str] = None
    gender: Optional[str] = None
    # Image URLs (served via /static/...)
    id_front_url: Optional[str] = None
    id_back_url: Optional[str] = None
    selfie_url: Optional[str] = None
    # AI results
    ocr_extracted_data: Optional[OCRExtractedData] = None
    face_match_confidence: Optional[float] = None
    validation_results: Optional[List[ValidationResult]] = None
    ai_summary: Optional[str] = None
    ai_notes: Optional[str] = None
    ai_confidence_score: Optional[float] = None
    risk_level: Optional[str] = None
    verification_rating: Optional[float] = None
    detailed_reasoning: Optional[str] = None
    # Status
    overall_status: str
    submitted_at: datetime
    reviewed_at: Optional[datetime] = None
    reviewed_by_user_id: Optional[str] = None
    admin_feedback: Optional[str] = None
    admin_override_reason: Optional[str] = None
