"""
Train the advanced NLP severity classifier.
Reads pending_training.csv, trains a LogisticRegression on SentenceTransformer embeddings,
and saves the fitted model to models/sentence_transformer_clf.joblib.

Usage:
    python -m ML_Cypher.train_advanced_model
"""

import os
import logging

logger = logging.getLogger(__name__)

DATA_PATH = os.path.join(os.path.dirname(__file__), "data", "pending_training.csv")
MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "sentence_transformer_clf.joblib")


def train_advanced_model() -> dict:
    """
    Train and save the classifier.

    Returns:
        dict with keys: accuracy (float), samples (int)
    Raises:
        RuntimeError if training data is missing or insufficient.
    """
    try:
        import pandas as pd
        import joblib
        from sentence_transformers import SentenceTransformer
        from sklearn.linear_model import LogisticRegression
        from sklearn.model_selection import train_test_split
        from sklearn.metrics import accuracy_score
    except ImportError as e:
        raise RuntimeError(f"Missing ML dependency: {e}. Install sentence-transformers, scikit-learn, joblib, pandas.")

    if not os.path.exists(DATA_PATH):
        raise RuntimeError(f"Training data not found at {DATA_PATH}")

    df = pd.read_csv(DATA_PATH)
    required_cols = {"description", "bug_type", "cwe_type", "final_severity"}
    missing = required_cols - set(df.columns)
    if missing:
        raise RuntimeError(f"Training CSV missing columns: {missing}")

    df = df.dropna(subset=["description", "final_severity"])
    if len(df) < 10:
        raise RuntimeError(f"Insufficient training samples: {len(df)} (need at least 10)")

    df["text"] = (
        df["bug_type"].fillna("") + " " +
        df["cwe_type"].fillna("") + " " +
        df["description"].fillna("")
    ).str.strip()

    embedder = SentenceTransformer("all-MiniLM-L6-v2")
    logger.info(f"Encoding {len(df)} samples...")
    embeddings = embedder.encode(df["text"].tolist(), show_progress_bar=True)

    labels = df["final_severity"].tolist()

    X_train, X_test, y_train, y_test = train_test_split(
        embeddings, labels, test_size=0.2, random_state=42, stratify=labels if len(set(labels)) > 1 else None
    )

    clf = LogisticRegression(max_iter=1000, random_state=42)
    clf.fit(X_train, y_train)

    accuracy = accuracy_score(y_test, clf.predict(X_test))

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(clf, MODEL_PATH)

    logger.info(f"Model saved to {MODEL_PATH} — accuracy={accuracy:.3f}, samples={len(df)}")
    return {"accuracy": round(accuracy, 4), "samples": len(df)}


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    result = train_advanced_model()
    print(f"Training complete: {result}")
