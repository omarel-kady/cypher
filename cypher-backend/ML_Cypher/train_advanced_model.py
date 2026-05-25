"""
Train the advanced NLP severity classifier.
Reads the versioned clean dataset (training_v1.csv by default),
trains an SGDClassifier on SentenceTransformer embeddings with CalibratedClassifierCV,
and saves the fitted model to a versioned directory in models/.

Usage:
    python -m ML_Cypher.train_advanced_model [version]
"""

import os
import json
import logging
import numpy as np
from datetime import datetime

logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")

# Define severity ranking for threshold logic
SEVERITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "NONE"]

def train_advanced_model(version: str = "v2") -> dict:
    """
    Train and save the classifier as a candidate version.
    """
    try:
        import torch
        import pandas as pd
        import joblib
        from sentence_transformers import SentenceTransformer
        from sklearn.linear_model import SGDClassifier
        from sklearn.calibration import CalibratedClassifierCV
        from sklearn.model_selection import train_test_split
        from sklearn.metrics import accuracy_score
        from imblearn.over_sampling import RandomOverSampler
        from sklearn.preprocessing import LabelEncoder
    except ImportError as e:
        raise RuntimeError(f"Missing ML dependency: {e}.")

    # 1. Load Versioned Dataset
    dataset_path = os.path.join(BASE_DIR, "data", "datasets", "training_v1.csv")
    if not os.path.exists(dataset_path):
        raise RuntimeError(f"Training data not found at {dataset_path}")

    logger.info(f"Loading dataset: {dataset_path}")
    df = pd.read_csv(dataset_path)
    df = df.dropna(subset=["description", "final_severity"])
    if len(df) < 10:
        raise RuntimeError(f"Insufficient training samples: {len(df)}")

    # Features
    df["text"] = (
        df["bug_type"].fillna("") + " " +
        df["cwe_type"].fillna("") + " " +
        df["description"].fillna("")
    ).str.strip()

    # 2. Embeddings
    device = "cuda" if torch.cuda.is_available() else "cpu"
    logger.info(f"Encoding {len(df)} samples with all-MiniLM-L6-v2 on {device}...")
    embedder = SentenceTransformer("all-MiniLM-L6-v2", device=device)
    X = embedder.encode(df["text"].tolist(), show_progress_bar=False)
    
    labels = df["final_severity"].tolist()
    le = LabelEncoder()
    le.fit(SEVERITIES)
    y_encoded = le.transform(labels)

    # 3. Stratified Splitting
    # Crucial to prevent class distribution drift
    logger.info("Performing Stratified Train/Test Split...")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_encoded, 
        test_size=0.2, 
        random_state=42, 
        stratify=y_encoded
    )

    # 4. Class Balancing ONLY on Training Set (Prevent Leakage)
    logger.info("Oversampling to balance classes on training set ONLY...")
    ros = RandomOverSampler(random_state=42)
    X_train_bal, y_train_bal = ros.fit_resample(X_train, y_train)

    # 5. Base Model Setup
    logger.info("Training SGDClassifier...")
    base_clf = SGDClassifier(
        loss="log_loss",
        class_weight="balanced",
        max_iter=5000,
        random_state=42
    )
    
    # 6. Confidence Calibration
    # Uses 5-fold CV internally on the training data to calibrate probabilities
    logger.info("Applying CalibratedClassifierCV for realistic confidences...")
    clf = CalibratedClassifierCV(base_clf, cv=5)
    clf.fit(X_train_bal, y_train_bal)

    # Quick test accuracy
    y_pred = clf.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    logger.info(f"Holdout Accuracy: {accuracy:.3f}")

    # 7. Create Candidate Registry
    model_dir = os.path.join(MODELS_DIR, version)
    os.makedirs(model_dir, exist_ok=True)
    
    model_path = os.path.join(model_dir, "sentence_transformer_clf.joblib")
    
    # We save a wrapper class or dictionary. Let's save a dictionary so inference can do threshold tuning.
    # Actually, we'll let inference do the threshold tuning based on probabilities.
    payload = {
        "model": clf, 
        "label_encoder": le,
        "classes": SEVERITIES
    }
    joblib.dump(payload, model_path)
    
    import sklearn
    metadata = {
        "version": version,
        "status": "candidate",
        "model_type": "CalibratedClassifierCV(SGDClassifier)",
        "embeddings": "sentence-transformers/all-MiniLM-L6-v2",
        "sklearn_version": sklearn.__version__,
        "dataset": "training_v1.csv",
        "created_at": datetime.utcnow().isoformat(),
        "notes": "Candidate model. Needs benchmarking before promotion."
    }
    with open(os.path.join(model_dir, "metadata.json"), 'w') as f:
        json.dump(metadata, f, indent=2)

    logger.info(f"\n[DONE] Model {version} saved to {model_dir}. Status: CANDIDATE.")
    logger.info("Run `python -m ML_Cypher.test_model {version}` to benchmark.")
    
    return {"version": version, "accuracy": round(accuracy, 4), "samples": len(df)}

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    import sys
    version_arg = sys.argv[1] if len(sys.argv) > 1 else "v2"
    try:
        train_advanced_model(version_arg)
    except Exception as e:
        logger.error(f"Training failed: {e}")
        exit(1)
