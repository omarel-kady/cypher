import os
import json
import logging
import joblib
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sentence_transformers import SentenceTransformer
from sklearn.metrics import (
    classification_report, confusion_matrix, recall_score, precision_score,
    f1_score, accuracy_score
)
import sys

# Suppress some output
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASETS_DIR = os.path.join(BASE_DIR, "data", "datasets")
MODELS_DIR = os.path.join(BASE_DIR, "models")
OUTPUT_DIR = os.path.join(BASE_DIR, "graduation_materials")

os.makedirs(OUTPUT_DIR, exist_ok=True)

SEVERITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "NONE"]

# Import the rule engine
sys.path.append(os.path.abspath(os.path.join(BASE_DIR, '..')))
try:
    from app.services.ai_service import apply_security_rules
except ImportError:
    logger.error("Failed to import apply_security_rules. Ensure PYTHONPATH is set.")
    sys.exit(1)

def evaluate_model(model_version: str, df: pd.DataFrame, X_enc: np.ndarray, y_true: list):
    model_dir = os.path.join(MODELS_DIR, model_version)
    model_path = os.path.join(model_dir, "sentence_transformer_clf.joblib")
    
    if not os.path.exists(model_path):
        return None
        
    logger.info(f"Evaluating {model_version}...")
    try:
        payload = joblib.load(model_path)
        if isinstance(payload, dict):
            clf = payload["model"]
            le = payload.get("label_encoder")
        else:
            clf = payload
            le = None
    except Exception as e:
        logger.error(f"Failed to load {model_version}: {e}")
        return None

    # Predictions
    if le:
        y_pred_enc_raw = clf.predict(X_enc)
        y_pred_raw = le.inverse_transform(y_pred_enc_raw)
    else:
        y_pred_raw = clf.predict(X_enc)

    y_pred = []
    
    # Apply Rule Engine override
    for idx, row in df.iterrows():
        bug_type = str(row.get("bug_type", ""))
        desc = str(row.get("description", ""))
        rule_res = apply_security_rules(bug_type, desc)
        
        if rule_res["triggered"]:
            y_pred.append(rule_res["severity"])
        else:
            y_pred.append(y_pred_raw[idx])
            
    # --- Metrics Computation ---
    
    # 1. Macro / Overall Metrics
    acc = accuracy_score(y_true, y_pred)
    macro_prec = precision_score(y_true, y_pred, average='macro', zero_division=0)
    macro_rec = recall_score(y_true, y_pred, average='macro', zero_division=0)
    macro_f1 = f1_score(y_true, y_pred, average='macro', zero_division=0)
    
    # HIGH/CRITICAL combined recall
    y_true_binary = [1 if y in ["HIGH", "CRITICAL"] else 0 for y in y_true]
    y_pred_binary = [1 if y in ["HIGH", "CRITICAL"] else 0 for y in y_pred]
    hc_rec = recall_score(y_true_binary, y_pred_binary, zero_division=0)
    hc_prec = precision_score(y_true_binary, y_pred_binary, zero_division=0)
    
    # 2. Confusion Matrix & Per-Class Metrics
    labels = SEVERITIES
    cm = confusion_matrix(y_true, y_pred, labels=labels)
    
    per_class_metrics = {}
    for i, cls in enumerate(labels):
        tp = cm[i, i]
        fn = cm[i, :].sum() - tp
        fp = cm[:, i].sum() - tp
        tn = cm.sum() - (tp + fp + fn)
        
        prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        fpr = fp / (fp + tn) if (fp + tn) > 0 else 0.0
        fnr = fn / (fn + tp) if (fn + tp) > 0 else 0.0
        
        per_class_metrics[cls] = {
            "Precision": prec,
            "Recall": rec,
            "FPR": fpr,
            "FNR": fnr
        }
        
    return {
        "version": model_version,
        "accuracy": acc,
        "macro_precision": macro_prec,
        "macro_recall": macro_rec,
        "macro_f1": macro_f1,
        "hc_recall": hc_rec,
        "hc_precision": hc_prec,
        "per_class": per_class_metrics,
        "cm": cm
    }

def main():
    logger.info("Loading Evaluation Data...")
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
        sys.exit(1)
        
    df = pd.DataFrame(all_data)
    df["text"] = (
        df["bug_type"].fillna("") + " " +
        df["cwe_type"].fillna("") + " " +
        df["description"].fillna("")
    ).str.strip()
    
    y_true = df["final_severity"].tolist()
    
    embedder = SentenceTransformer("all-MiniLM-L6-v2", device="cpu")
    logger.info("Encoding Evaluation Texts...")
    X_enc = embedder.encode(df["text"].tolist(), show_progress_bar=False)
    
    versions = ["v1", "v2", "v3"]
    results = {}
    
    for v in versions:
        res = evaluate_model(v, df, X_enc, y_true)
        if res:
            results[v] = res
            
    if not results:
        logger.error("No models were successfully evaluated.")
        sys.exit(1)
        
    logger.info("Generating Charts and Reports...")
    
    # 1. Confusion Matrix Plots
    for v, res in results.items():
        plt.figure(figsize=(8, 6))
        sns.heatmap(res["cm"], annot=True, fmt='d', cmap='Blues', 
                    xticklabels=SEVERITIES, yticklabels=SEVERITIES)
        plt.title(f"Confusion Matrix: {v}")
        plt.xlabel("Predicted")
        plt.ylabel("True")
        plt.tight_layout()
        plt.savefig(os.path.join(OUTPUT_DIR, f"confusion_matrix_{v}.png"), dpi=300)
        plt.close()
        
    # 2. Model Comparison: Overall Metrics
    models = list(results.keys())
    acc_scores = [results[m]["accuracy"] for m in models]
    hc_rec_scores = [results[m]["hc_recall"] for m in models]
    macro_f1_scores = [results[m]["macro_f1"] for m in models]
    
    x = np.arange(len(models))
    width = 0.25
    
    fig, ax = plt.subplots(figsize=(10, 6))
    ax.bar(x - width, acc_scores, width, label='Accuracy')
    ax.bar(x, hc_rec_scores, width, label='High/Critical Recall')
    ax.bar(x + width, macro_f1_scores, width, label='Macro F1')
    
    ax.set_ylabel('Scores')
    ax.set_title('Overall Performance Comparison (v1 vs v2 vs v3)')
    ax.set_xticks(x)
    ax.set_xticklabels(models)
    ax.legend()
    ax.set_ylim(0, 1.1)
    for i in range(len(models)):
        ax.text(x[i] - width, acc_scores[i] + 0.02, f'{acc_scores[i]:.2f}', ha='center', fontsize=9)
        ax.text(x[i], hc_rec_scores[i] + 0.02, f'{hc_rec_scores[i]:.2f}', ha='center', fontsize=9)
        ax.text(x[i] + width, macro_f1_scores[i] + 0.02, f'{macro_f1_scores[i]:.2f}', ha='center', fontsize=9)
        
    plt.tight_layout()
    plt.savefig(os.path.join(OUTPUT_DIR, "overall_comparison.png"), dpi=300)
    plt.close()
    
    # 3. Model Comparison: Per-Severity Recall
    fig, ax = plt.subplots(figsize=(12, 6))
    width = 0.8 / len(models)
    
    x_classes = np.arange(len(SEVERITIES))
    
    for i, m in enumerate(models):
        recalls = [results[m]["per_class"][cls]["Recall"] for cls in SEVERITIES]
        ax.bar(x_classes + (i * width) - (0.4 - width/2), recalls, width, label=m)
        
    ax.set_ylabel('Recall Score')
    ax.set_title('Per-Severity Recall Comparison')
    ax.set_xticks(x_classes)
    ax.set_xticklabels(SEVERITIES)
    ax.legend()
    ax.set_ylim(0, 1.1)
    
    plt.tight_layout()
    plt.savefig(os.path.join(OUTPUT_DIR, "per_severity_recall.png"), dpi=300)
    plt.close()
    
    # 4. Generate Markdown Report
    with open(os.path.join(OUTPUT_DIR, "METRICS_REPORT.md"), "w") as f:
        f.write("# Cypher ML Engine Graduation Metrics Report\n\n")
        f.write("This report contains the final evaluation metrics for the ML models, calculated against the official `evaluation_dataset.json` and `adversarial_test_cases.json`.\n\n")
        
        for m in models:
            res = results[m]
            f.write(f"## Model: {m}\n")
            f.write(f"- **Accuracy:** {res['accuracy']:.4f}\n")
            f.write(f"- **Macro Precision:** {res['macro_precision']:.4f}\n")
            f.write(f"- **Macro Recall:** {res['macro_recall']:.4f}\n")
            f.write(f"- **Macro F1 Score:** {res['macro_f1']:.4f}\n")
            f.write(f"- **HIGH/CRITICAL Combined Recall:** {res['hc_recall']:.4f}  *(Deployment Threshold: >0.90)*\n")
            f.write(f"- **HIGH/CRITICAL Combined Precision:** {res['hc_precision']:.4f}\n\n")
            
            f.write("### Per-Severity Metrics\n")
            f.write("| Severity | Precision | Recall | False Positive Rate (FPR) | False Negative Rate (FNR) |\n")
            f.write("|----------|-----------|--------|---------------------------|---------------------------|\n")
            for cls in SEVERITIES:
                pc = res['per_class'][cls]
                f.write(f"| **{cls}** | {pc['Precision']:.4f} | {pc['Recall']:.4f} | {pc['FPR']:.4f} | {pc['FNR']:.4f} |\n")
            f.write("\n---\n\n")
            
    logger.info(f"DONE. All graduation materials saved to {OUTPUT_DIR}")

if __name__ == "__main__":
    main()
