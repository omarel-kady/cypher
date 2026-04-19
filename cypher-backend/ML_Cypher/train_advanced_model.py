"""
Train the advanced NLP severity classifier.
Reads pending_training.csv, trains an SGDClassifier on SentenceTransformer embeddings,
and saves the fitted model to models/sentence_transformer_clf.joblib.

Usage:
    python -m ML_Cypher.train_advanced_model
"""

import os
import logging
import numpy as np

logger = logging.getLogger(__name__)

DATA_PATH = os.path.join(os.path.dirname(__file__), "data", "pending_training.csv")
EMBED_PATH = os.path.join(os.path.dirname(__file__), "data", "embeddings.npy")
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
        import torch
        import pandas as pd
        import joblib
        from sentence_transformers import SentenceTransformer
        from sklearn.linear_model import SGDClassifier
        from sklearn.model_selection import train_test_split
        from sklearn.metrics import accuracy_score
    except ImportError as e:
        raise RuntimeError(f"Missing ML dependency: {e}. Install sentence-transformers, torch, scikit-learn, joblib, pandas.")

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

    # --- Embedding Logic (with Cache) ---
    embeddings = None
    if os.path.exists(EMBED_PATH):
        try:
            cached_embeds = np.load(EMBED_PATH)
            if len(cached_embeds) == len(df):
                logger.info(f"Loaded cached embeddings from {EMBED_PATH}")
                embeddings = cached_embeds
            else:
                logger.info("Cached embeddings size mismatch. Re-encoding...")
        except Exception as e:
            logger.warning(f"Failed to load cached embeddings: {e}")

    if embeddings is None:
        device = "cuda" if torch.cuda.is_available() else "cpu"
        logger.info(f"Using compute device for encoding: {device}")
        embedder = SentenceTransformer("all-MiniLM-L6-v2", device=device)
        logger.info(f"Encoding {len(df)} samples...")
        embeddings = embedder.encode(
            df["text"].tolist(), 
            show_progress_bar=True,
            batch_size=128 if device == "cuda" else 32
        )
        # Cache for next time
        try:
            np.save(EMBED_PATH, embeddings)
            logger.info(f"Saved embeddings to {EMBED_PATH}")
        except Exception as e:
            logger.warning(f"Failed to save embeddings cache: {e}")

    labels = df["final_severity"].tolist()

    X_train, X_test, y_train, y_test = train_test_split(
        embeddings, labels, test_size=0.2, random_state=42, stratify=labels if len(set(labels)) > 1 else None
    )

    logger.info(f"Training SGDClassifier (loss='log_loss') on {len(X_train)} samples...")
    # SGDClassifier is much faster for large datasets (~200k samples)
    clf = SGDClassifier(loss="log_loss", max_iter=1000, tol=1e-3, random_state=42)
    clf.fit(X_train, y_train)

    accuracy = accuracy_score(y_test, clf.predict(X_test))

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(clf, MODEL_PATH)

    logger.info(f"Model saved to {MODEL_PATH} — accuracy={accuracy:.3f}, samples={len(df)}")
    return {"accuracy": round(accuracy, 4), "samples": len(df)}


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    try:
        result = train_advanced_model()
        print(f"\n[DONE] Training complete: {result}")
    except Exception as e:
        logger.error(f"Training failed: {e}")
        exit(1)
