"""
NLP-based severity classifier using SentenceTransformers + LogisticRegression.
Falls back gracefully if model file or dependencies are unavailable.
"""

import os
import logging

logger = logging.getLogger(__name__)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "sentence_transformer_clf.joblib")


def predict_severity(description: str, cwe_type: str = "", bug_type: str = "") -> tuple:
    """
    Predict severity label from bug description + metadata.

    Returns:
        (severity_label, confidence) where severity_label is one of
        CRITICAL, HIGH, MEDIUM, LOW, NONE — or (None, None) on failure.
    """
    try:
        import joblib
        from sentence_transformers import SentenceTransformer

        if not os.path.exists(MODEL_PATH):
            return (None, None)

        clf = joblib.load(MODEL_PATH)

        # Build combined text input
        combined = f"{bug_type} {cwe_type} {description}".strip()
        if not combined:
            return (None, None)

        # Use a lightweight model for embedding
        embedder = SentenceTransformer("all-MiniLM-L6-v2")
        embedding = embedder.encode([combined])

        label = clf.predict(embedding)[0]
        proba = clf.predict_proba(embedding)[0]
        confidence = float(max(proba))

        return (label, confidence)

    except ImportError:
        # sentence-transformers / torch not installed in this environment
        return (None, None)
    except Exception as e:
        logger.warning(f"NLP severity prediction failed: {e}")
        return (None, None)
