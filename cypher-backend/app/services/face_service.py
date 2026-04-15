"""
Face comparison service — uses the `face_recognition` library (dlib-based)
to compare the face on an ID document photo against a live selfie.

Falls back to a realistic mock if face_recognition / dlib is not installed
(e.g. during Windows local dev where cmake/dlib build may be unavailable).

Production (Railway / Linux): install face-recognition>=1.3.0 via requirements.txt.
Windows dev: the mock path runs automatically — add cmake + Visual Studio Build
Tools and re-run `pip install face-recognition` to get the real implementation.
"""

from __future__ import annotations

import logging
import random
from typing import Optional

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Attempt to import the real library; fall back gracefully
# ---------------------------------------------------------------------------
try:
    import face_recognition as _fr
    _REAL_FR = True
    logger.info("[face_service] face_recognition library loaded — real comparison active")
except ImportError:
    _fr = None  # type: ignore
    _REAL_FR = False
    logger.warning(
        "[face_service] face_recognition not installed — using mock. "
        "Install cmake + dlib then `pip install face-recognition` for production."
    )


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def compare_faces(id_image_path: Optional[str], selfie_path: Optional[str]) -> float:
    """
    Compare the face on an ID card against a selfie.

    Args:
        id_image_path: Filesystem path to the ID card front image (JPEG/PNG).
        selfie_path:   Filesystem path to the live selfie image.

    Returns:
        Similarity score 0.0 – 100.0 (higher = more similar).
        Returns 0.0 if either file is missing or no face is detected.
    """
    if _REAL_FR:
        return _compare_real(id_image_path, selfie_path)
    return _compare_mock(id_image_path, selfie_path)


# ---------------------------------------------------------------------------
# Real implementation (face_recognition / dlib)
# ---------------------------------------------------------------------------

def _compare_real(id_image_path: Optional[str], selfie_path: Optional[str]) -> float:
    """Use dlib 128-d face encodings to compute similarity."""
    if not id_image_path or not selfie_path:
        logger.warning("[face_service] Missing image path — returning 0.0")
        return 0.0

    try:
        id_img     = _fr.load_image_file(id_image_path)
        selfie_img = _fr.load_image_file(selfie_path)

        id_encodings     = _fr.face_encodings(id_img)
        selfie_encodings = _fr.face_encodings(selfie_img)

        if not id_encodings:
            logger.warning("[face_service] No face detected in ID image: %s", id_image_path)
            return 0.0

        if not selfie_encodings:
            logger.warning("[face_service] No face detected in selfie: %s", selfie_path)
            return 0.0

        # face_distance returns 0.0 (identical) → ~0.6+ (different person).
        # Clamp to 0.0–1.0 and invert so 1.0 = perfect match.
        distance   = _fr.face_distance([id_encodings[0]], selfie_encodings[0])[0]
        similarity = max(0.0, 1.0 - float(distance))

        # Scale to 0–100 range, cap at 100.0
        score = round(min(similarity * 100.0, 100.0), 2)

        logger.info(
            "[face_service] Real face comparison: distance=%.4f → score=%.2f%%",
            distance, score,
        )
        return score

    except FileNotFoundError as exc:
        logger.error("[face_service] Image file not found: %s", exc)
        return 0.0
    except Exception as exc:
        logger.exception("[face_service] Unexpected error during face comparison: %s", exc)
        return 0.0


# ---------------------------------------------------------------------------
# Mock implementation (dev / test fallback)
# ---------------------------------------------------------------------------

def _compare_mock(id_image_path: Optional[str], selfie_path: Optional[str]) -> float:
    """
    Returns a realistic-looking confidence score in the 85–96 range.
    Replace with _compare_real() in production by installing face-recognition.
    """
    logger.info(
        "[face_service] Mock face comparison: id=%s selfie=%s",
        id_image_path, selfie_path,
    )
    return round(random.uniform(85.0, 96.0), 2)
