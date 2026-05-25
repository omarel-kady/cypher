"""
Data Analysis & Cleaning Pipeline for Cypher ML Severity Engine.
Analyzes class distribution, handles duplicates, flags mislabels,
and outputs a versioned, clean dataset.
"""

import os
import pandas as pd
import logging
from collections import Counter

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Severity policy: minimum expected severities for specific bug types/keywords
SEVERITY_POLICY = {
    "sql injection": "CRITICAL",
    "sqli": "CRITICAL",
    "remote code execution": "CRITICAL",
    "rce": "CRITICAL",
    "command injection": "CRITICAL",
    "authentication bypass": "CRITICAL",
    "privilege escalation": "HIGH",
    "ssrf": "HIGH",
    "path traversal": "HIGH",
    "xxe": "HIGH",
    "idor": "MEDIUM",
    "insecure direct object": "MEDIUM",
    "cross-site scripting": "MEDIUM",
    "xss": "LOW",  # baseline XSS, stored might be higher
    "csrf": "LOW",
}

SEVERITY_RANKS = {
    "CRITICAL": 4,
    "HIGH": 3,
    "MEDIUM": 2,
    "LOW": 1,
    "NONE": 0
}

def analyze_and_clean_data(input_csv: str, output_csv: str):
    if not os.path.exists(input_csv):
        logger.error(f"Input file not found: {input_csv}")
        return

    logger.info(f"Loading data from {input_csv}...")
    df = pd.read_csv(input_csv)
    initial_count = len(df)
    
    # 1. Basic Cleaning
    df = df.dropna(subset=["description", "final_severity"])
    df["description"] = df["description"].str.strip()
    
    # 2. Class Distribution (Before)
    logger.info(f"Initial Class Distribution:\n{df['final_severity'].value_counts()}")
    
    # 3. Duplicate Detection (Exact string match on description)
    # For a real pipeline, semantic matching (SentenceTransformers cosine similarity > 0.95) could also be used here.
    duplicates = df.duplicated(subset=['description'], keep='first')
    num_duplicates = duplicates.sum()
    if num_duplicates > 0:
        logger.warning(f"Found {num_duplicates} exact duplicate descriptions. Removing them.")
        df = df[~duplicates]
        
    # 4. Mislabel Detection
    def check_mislabel(row):
        text = str(row.get('description', '')).lower()
        bug_type = str(row.get('bug_type', '')).lower()
        actual_sev = row.get('final_severity', 'NONE').upper()
        
        combined_text = f"{bug_type} {text}"
        
        expected_min_sev = "NONE"
        expected_rank = 0
        
        for kw, min_sev in SEVERITY_POLICY.items():
            if kw in combined_text:
                if SEVERITY_RANKS[min_sev] > expected_rank:
                    expected_min_sev = min_sev
                    expected_rank = SEVERITY_RANKS[min_sev]
                    
        actual_rank = SEVERITY_RANKS.get(actual_sev, 0)
        
        # If the actual severity is LOWER than the policy minimum, it's a mislabel
        if actual_rank < expected_rank:
            return f"Expected >= {expected_min_sev} based on policy, but got {actual_sev}"
        return "OK"

    df["label_check"] = df.apply(check_mislabel, axis=1)
    
    mislabeled = df[df["label_check"] != "OK"]
    if len(mislabeled) > 0:
        logger.warning(f"Found {len(mislabeled)} potentially mislabeled reports based on policy. Flagging them.")
        # In a strict pipeline, we might drop these or auto-correct. We will drop them for the clean dataset.
        df = df[df["label_check"] == "OK"]
        
    # Drop the temporary column
    df = df.drop(columns=["label_check"])
    
    # 5. Class Distribution (After)
    logger.info(f"Clean Class Distribution:\n{df['final_severity'].value_counts()}")
    
    logger.info(f"Cleaned dataset: kept {len(df)} out of {initial_count} samples.")
    
    # Output to versioned location
    os.makedirs(os.path.dirname(output_csv), exist_ok=True)
    df.to_csv(output_csv, index=False)
    logger.info(f"Cleaned dataset saved to {output_csv}")


if __name__ == "__main__":
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    INPUT = os.path.join(BASE_DIR, "data", "pending_training.csv")
    OUTPUT = os.path.join(BASE_DIR, "data", "datasets", "training_v1.csv")
    
    analyze_and_clean_data(INPUT, OUTPUT)
