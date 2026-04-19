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
        # Auto-delete stale cache if CSV is newer
        if os.path.getmtime(DATA_PATH) > os.path.getmtime(EMBED_PATH):
            logger.info("CSV newer than cache — deleting stale embeddings")
            try: os.remove(EMBED_PATH)
            except: pass
            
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

    # --- Label Encoding ---
    from sklearn.preprocessing import LabelEncoder
    le = LabelEncoder()
    y_encoded = le.fit_transform(labels)
    logger.info(f"Encoded labels: {dict(zip(le.classes_, le.transform(le.classes_)))}")

    X_train, X_test, y_train, y_test = train_test_split(
        embeddings, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded if len(set(y_encoded)) > 1 else None
    )

    # --- Class Balancing ---
    try:
        from imblearn.over_sampling import RandomOverSampler
        logger.info("Oversampling to balance classes...")
        ros = RandomOverSampler(random_state=42)
        X_train_bal, y_train_bal = ros.fit_resample(X_train, y_train)
    except ImportError:
        logger.warning("imbalanced-learn not installed — skipping oversampling")
        X_train_bal, y_train_bal = X_train, y_train

    # --- MLP Training ---
    from sklearn.neural_network import MLPClassifier
    logger.info(f"Training MLPClassifier (512, 256) on {len(X_train_bal)} balanced samples...")
    clf = MLPClassifier(
        hidden_layer_sizes=(512, 256),
        activation="relu",
        max_iter=200,
        random_state=42,
        early_stopping=True,
        validation_fraction=0.1,
        verbose=True,
    )
    clf.fit(X_train_bal, y_train_bal)

    y_pred = clf.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    
    # Save both model and encoder
    payload = {"model": clf, "label_encoder": le}
    joblib.dump(payload, MODEL_PATH)

    logger.info(f"Neural model + encoder saved to {MODEL_PATH} — accuracy={accuracy:.3f}, samples={len(df)}")
    return {"accuracy": round(accuracy, 4), "samples": len(df)}


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    try:
        result = train_advanced_model()
        print(f"\n[DONE] Training complete: {result}")
    except Exception as e:
        logger.error(f"Training failed: {e}")
        exit(1)
