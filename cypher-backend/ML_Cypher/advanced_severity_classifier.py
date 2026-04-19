"""
NLP-based severity classifier using SentenceTransformers + SGDClassifier.
Falls back gracefully if model file or dependencies are unavailable.
Uses global caching to ensure sub-millisecond inference after first load.
"""

import os
import logging

logger = logging.getLogger(__name__)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "sentence_transformer_clf.joblib")

# Global cache to prevent model reloading
_CACHE = {
    "clf": None,
    "le": None,
    "embedder": None,
    "last_loaded": None
}

def _load_models():
    """Load models into global cache if not already loaded or if file changed."""
    try:
        import joblib
        from sentence_transformers import SentenceTransformer
        
        current_mtime = os.path.getmtime(MODEL_PATH) if os.path.exists(MODEL_PATH) else None
        
        if _CACHE["clf"] is None or _CACHE["last_loaded"] != current_mtime:
            if not os.path.exists(MODEL_PATH):
                return False
            
            payload = joblib.load(MODEL_PATH)
            if isinstance(payload, dict):
                _CACHE["clf"] = payload["model"]
                _CACHE["le"] = payload["label_encoder"]
            else:
                # Fallback for old single-object models
                _CACHE["clf"] = payload
                _CACHE["le"] = None
            
            if _CACHE["embedder"] is None:
                # Use CPU for single-item inference to avoid VRAM overhead in worker processes
                _CACHE["embedder"] = SentenceTransformer("all-MiniLM-L6-v2", device="cpu")
            
            _CACHE["last_loaded"] = current_mtime
            logger.info("ML models (Neural + Encoder) loaded/refreshed in memory.")
        
        return True
    except Exception as e:
        logger.warning(f"Failed to load ML models: {e}")
        return False

def predict_severity(description: str, cwe_type: str = "", bug_type: str = "") -> tuple:
    """
    Predict severity label from bug description + metadata.

    Returns:
        (severity_label, confidence) where severity_label is one of
        CRITICAL, HIGH, MEDIUM, LOW, NONE — or (None, None) on failure.
    """
    if not _load_models():
        return (None, None)

    try:
        clf = _CACHE["clf"]
        le = _CACHE["le"]
        embedder = _CACHE["embedder"]

        # Build combined text input
        combined = f"{bug_type} {cwe_type} {description}".strip()
        if not combined:
            return (None, None)

        # Single string encoding
        embedding = embedder.encode([combined], show_progress_bar=False)

        pred_idx = clf.predict(embedding)[0]
        
        # Convert back to label string if encoder exists
        label = le.inverse_transform([pred_idx])[0] if le else pred_idx
        
        proba = clf.predict_proba(embedding)[0]
        confidence = float(max(proba))

        return (label, confidence)

    except Exception as e:
        logger.warning(f"NLP severity prediction failed: {e}")
        return (None, None)
