"""
NLP-based severity classifier using SentenceTransformers + CalibratedClassifierCV.
Reads active version from models/active_model.json.
Provides threshold tuning (prioritizing CRITICAL/HIGH) and explainability logging.
"""

import os
import json
import logging

logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")
ACTIVE_MODEL_JSON = os.path.join(MODELS_DIR, "active_model.json")

# Global cache
_CACHE = {
    "clf": None,
    "le": None,
    "classes": None,
    "embedder": None,
    "active_version": None,
    "last_loaded": None
}

def _get_active_version() -> str:
    if os.path.exists(ACTIVE_MODEL_JSON):
        with open(ACTIVE_MODEL_JSON, 'r') as f:
            data = json.load(f)
            return data.get("active_model", "v1")
    return "v1"

def _load_models():
    """Load models into global cache based on active_model.json."""
    active_version = _get_active_version()
    model_path = os.path.join(MODELS_DIR, active_version, "sentence_transformer_clf.joblib")
    
    try:
        current_mtime = os.path.getmtime(model_path) if os.path.exists(model_path) else None
        
        if _CACHE["clf"] is None or _CACHE["active_version"] != active_version or _CACHE["last_loaded"] != current_mtime:
            if not os.path.exists(model_path):
                logger.error(f"Active model file not found at {model_path}")
                return False
                
            import joblib
            from sentence_transformers import SentenceTransformer
            
            payload = joblib.load(model_path)
            if isinstance(payload, dict):
                _CACHE["clf"] = payload.get("model")
                _CACHE["le"] = payload.get("label_encoder")
                _CACHE["classes"] = payload.get("classes", ["CRITICAL", "HIGH", "MEDIUM", "LOW", "NONE"])
            else:
                _CACHE["clf"] = payload
                _CACHE["le"] = None
                _CACHE["classes"] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "NONE"]
                
            if _CACHE["embedder"] is None:
                _CACHE["embedder"] = SentenceTransformer("all-MiniLM-L6-v2", device="cpu")
                
            _CACHE["active_version"] = active_version
            _CACHE["last_loaded"] = current_mtime
            logger.info(f"Loaded ML model version {active_version} into memory.")
            
        return True
    except Exception as e:
        logger.warning(f"Failed to load ML models: {e}")
        return False

def predict_severity(description: str, cwe_type: str = "", bug_type: str = "") -> dict:
    """
    Predict severity label from bug description + metadata.
    Returns an explainability dictionary:
    {
      "prediction": "HIGH",
      "confidence": 0.85,
      "reasoning": "ML Threshold Tuned",
      "probabilities": {"CRITICAL": 0.2, ...}
    }
    """
    if not _load_models():
        return {"prediction": None, "confidence": None, "reasoning": "Model Load Failed"}

    try:
        clf = _CACHE["clf"]
        le = _CACHE["le"]
        classes = _CACHE["classes"]
        embedder = _CACHE["embedder"]

        combined = f"{bug_type} {cwe_type} {description}".strip()
        if not combined:
            return {"prediction": None, "confidence": None, "reasoning": "Empty Input"}

        embedding = embedder.encode([combined], show_progress_bar=False)
        
        probas = clf.predict_proba(embedding)[0]
        
        # Determine mapping from probas to classes
        if le is not None:
            class_labels = le.classes_
        else:
            class_labels = clf.classes_ if hasattr(clf, "classes_") else (classes or ["CRITICAL", "HIGH", "MEDIUM", "LOW", "NONE"])
            
        proba_dict = {str(class_labels[i]): float(probas[i]) for i in range(len(class_labels))}
        
        # Threshold Tuning Logic (Layer 3 - Confidence Calibration)
        # Security Priority: Minimize False Negatives for Severe Vulns.
        # We massively lower the threshold for CRITICAL and HIGH to boost Recall.
        # False positives (flagging MEDIUM as HIGH) are acceptable and will be fixed via ml_feedback.
        critical_prob = proba_dict.get("CRITICAL", 0.0)
        high_prob = proba_dict.get("HIGH", 0.0)
        
        prediction = "NONE"
        confidence = 0.0
        reasoning = "Standard argmax"
        
        if critical_prob >= 0.25:
            # Aggressive lowered threshold for CRITICAL
            prediction = "CRITICAL"
            confidence = critical_prob
            reasoning = f"CRITICAL threshold met (>=0.25). Prob: {critical_prob:.2f}"
        elif high_prob >= 0.30:
            # Aggressive lowered threshold for HIGH
            prediction = "HIGH"
            confidence = high_prob
            reasoning = f"HIGH threshold met (>=0.30). Prob: {high_prob:.2f}"
        else:
            # Standard max probability
            best_class = max(proba_dict, key=lambda k: proba_dict[k])
            prediction = best_class
            confidence = proba_dict[best_class]
            
        return {
            "prediction": prediction,
            "confidence": confidence,
            "reasoning": reasoning,
            "probabilities": proba_dict
        }

    except Exception as e:
        logger.warning(f"NLP prediction failed: {e}")
        return {"prediction": None, "confidence": None, "reasoning": f"Exception: {e}"}
