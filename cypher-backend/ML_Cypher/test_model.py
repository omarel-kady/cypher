"""
Benchmark Suite for Cypher ML Severity Engine.
Evaluates model on high-quality benchmark datasets.
Focuses specifically on HIGH/CRITICAL recall to prevent dangerous false negatives.
"""

import os
import json
import logging
import joblib
import pandas as pd
import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.metrics import classification_report, confusion_matrix, recall_score, precision_score, f1_score

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASETS_DIR = os.path.join(BASE_DIR, "data", "datasets")
MODELS_DIR = os.path.join(BASE_DIR, "models")

SEVERITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "NONE"]

def evaluate_model(model_version: str):
    model_dir = os.path.join(MODELS_DIR, model_version)
    model_path = os.path.join(model_dir, "sentence_transformer_clf.joblib")
    
    if not os.path.exists(model_path):
        logger.error(f"Model {model_version} not found at {model_path}")
        return False
        
    logger.info(f"Loading model {model_version}...")
    try:
        payload = joblib.load(model_path)
        if isinstance(payload, dict):
            clf = payload["model"]
            le = payload.get("label_encoder")
        else:
            clf = payload
            le = None
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        return False

    embedder = SentenceTransformer("all-MiniLM-L6-v2", device="cpu")
    
    eval_files = [
        os.path.join(DATASETS_DIR, "evaluation_dataset.json"),
        os.path.join(DATASETS_DIR, "adversarial_test_cases.json")
    ]
    
    all_data = []
    for file in eval_files:
        if os.path.exists(file):
            with open(file, 'r') as f:
                all_data.extend(json.load(f))
                
    if not all_data:
        logger.error("No evaluation data found.")
        return False
        
    df = pd.DataFrame(all_data)
    logger.info(f"Loaded {len(df)} total evaluation samples.")
    
    # Prepare text
    df["text"] = (
        df["bug_type"].fillna("") + " " +
        df["cwe_type"].fillna("") + " " +
        df["description"].fillna("")
    ).str.strip()
    
    logger.info("Encoding text...")
    X = embedder.encode(df["text"].tolist(), show_progress_bar=False)
    y_true = df["final_severity"].tolist()
    
    logger.info("Running predictions...")
    
    # Import the rule engine
    import sys
    sys.path.append(os.path.abspath(os.path.join(BASE_DIR, '..')))
    try:
        from app.services.ai_service import apply_security_rules
    except ImportError:
        logger.error("Failed to import apply_security_rules. Ensure PYTHONPATH is set.")
        return False
        
    y_pred = []
    
    # Predict using the ML model first to get base predictions
    if le:
        y_pred_enc_raw = clf.predict(X)
        y_pred_raw = le.inverse_transform(y_pred_enc_raw)
    else:
        y_pred_raw = clf.predict(X)

    # Now apply the hybrid pipeline (Rule Engine overrides ML)
    for idx, row in df.iterrows():
        bug_type = str(row.get("bug_type", ""))
        desc = str(row.get("description", ""))
        
        # 1. Rule Engine (includes Phase A/B feature extraction internally)
        rule_res = apply_security_rules(bug_type, desc)
        
        if rule_res["triggered"]:
            # Rule Engine Floor Enforced
            y_pred.append(rule_res["severity"])
        else:
            # Fallback to ML
            y_pred.append(y_pred_raw[idx])
            
    if le:
        y_true_enc = le.transform(y_true)
        # Not computing y_pred_enc because we mix strings directly now
    else:
        y_true_enc = y_true

    # Calculate metrics
    # Focus on HIGH and CRITICAL
    y_true_binary = [1 if y in ["HIGH", "CRITICAL"] else 0 for y in y_true]
    y_pred_binary = [1 if y in ["HIGH", "CRITICAL"] else 0 for y in y_pred]
    
    recall_hc = recall_score(y_true_binary, y_pred_binary, zero_division=0)
    precision_hc = precision_score(y_true_binary, y_pred_binary, zero_division=0)
    f1_hc = f1_score(y_true_binary, y_pred_binary, zero_division=0)
    
    logger.info("\n--- SECURITY METRICS (HIGH/CRITICAL) ---")
    logger.info(f"Recall:    {recall_hc:.3f}  <-- MOST IMPORTANT")
    logger.info(f"Precision: {precision_hc:.3f}")
    logger.info(f"F1 Score:  {f1_hc:.3f}")
    
    logger.info("\n--- FULL CLASSIFICATION REPORT ---")
    report = classification_report(y_true, y_pred, zero_division=0)
    logger.info("\n" + report)
    
    logger.info("\n--- CONFUSION MATRIX ---")
    labels = sorted(list(set(y_true + list(y_pred))), key=lambda x: SEVERITIES.index(x) if x in SEVERITIES else 99)
    cm = confusion_matrix(y_true, y_pred, labels=labels)
    cm_df = pd.DataFrame(cm, index=[f"True {l}" for l in labels], columns=[f"Pred {l}" for l in labels])
    logger.info("\n" + cm_df.to_string())
    
    # Save metrics back to model version directory
    metrics = {
        "recall_high_critical": round(recall_hc, 3),
        "precision_high_critical": round(precision_hc, 3),
        "f1_high_critical": round(f1_hc, 3)
    }
    
    with open(os.path.join(model_dir, "metrics.json"), 'w') as f:
        json.dump(metrics, f, indent=2)
        
    logger.info(f"\n[DONE] Metrics saved to {model_dir}/metrics.json")
    
    if recall_hc < 0.90:
        logger.warning("HIGH/CRITICAL RECALL IS BELOW 90%! DO NOT DEPLOY.")
    else:
        logger.info("Recall thresholds look good.")
        
    return True

if __name__ == "__main__":
    import sys
    # Usage: python test_model.py v1
    version = sys.argv[1] if len(sys.argv) > 1 else "v1"
    evaluate_model(version)
