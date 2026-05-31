import logging
from typing import List, Optional
from sqlalchemy.orm import Session
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

logger = logging.getLogger(__name__)

SIMILARITY_THRESHOLD = 0.80

# Layer 1: Security Rules Engine
# Fixed policy that overrides ML if triggered. Enforces minimum severity floors.
SECURITY_RULES = {
    # CRITICAL Variants
    "remote code execution": ("CRITICAL", 9.5),
    "rce": ("CRITICAL", 9.5),
    "command injection": ("CRITICAL", 9.5),
    "sql injection": ("CRITICAL", 9.0),
    "sqli": ("CRITICAL", 9.0),
    "authentication bypass": ("CRITICAL", 9.0),
    "auth bypass": ("CRITICAL", 9.0),
    "account takeover": ("CRITICAL", 9.0),
    "ato": ("CRITICAL", 9.0),
    "arbitrary file upload": ("CRITICAL", 9.0),
    "insecure deserialization": ("CRITICAL", 9.0),
    "jwt forgery": ("CRITICAL", 9.0),
    "admin access": ("CRITICAL", 9.0),
    "admin takeover": ("CRITICAL", 9.0),
    
    # HIGH Variants
    "ssrf internal": ("HIGH", 8.0),
    "server-side request forgery": ("HIGH", 7.5),
    "ssrf": ("HIGH", 7.5),
    "arbitrary file read": ("HIGH", 7.5),
    "path traversal": ("HIGH", 7.5),
    "local file inclusion": ("HIGH", 7.5),
    "lfi": ("HIGH", 7.5),
    "xxe": ("HIGH", 7.5),
    "xml external entity": ("HIGH", 7.5),
    "privilege escalation": ("HIGH", 8.0),
    "privesc": ("HIGH", 8.0),
    "sensitive data exposure": ("HIGH", 7.5),
    "idor": ("HIGH", 7.0), # Upgraded floor to HIGH as per user instruction for severe IDOR/BOLA
    "bola": ("HIGH", 7.0),
    "insecure direct object": ("HIGH", 7.0),
    
    # Conversational Phase C Extensions
    "changing the number in the url": ("HIGH", 7.5),
    "other users' data became visible": ("HIGH", 7.5),
    "diagnostic tool executes commands": ("CRITICAL", 9.5),
    "admin panel accessible without login": ("CRITICAL", 9.5),
    "reset token predictable": ("CRITICAL", 9.0),
    "impersonate another user": ("CRITICAL", 9.0)
}

def apply_security_rules(bug_type: str, description: str) -> dict:
    """
    Checks input against strict security rules and conversational features.
    Returns: {"triggered": bool, "severity": str, "cvss": float, "rule": str}
    """
    import sys
    import os
    # Ensure ML_Cypher is in path
    ml_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    if ml_path not in sys.path:
        sys.path.append(ml_path)
        
    try:
        from ML_Cypher.feature_extraction import extract_conversational_features, infer_vulnerability_type
        features = extract_conversational_features(f"{bug_type} {description}")
        inferred_type = infer_vulnerability_type(features, bug_type)
        
        # Enforce floors based on inferred type from conversational features
        if inferred_type in ["RCE", "RCE_UPLOAD", "BUSINESS_LOGIC_SEVERE"]:
            return {"triggered": True, "severity": "CRITICAL", "cvss": 9.5, "rule": f"Inferred {inferred_type} Feature"}
        if inferred_type in ["SQLI", "AUTH_BYPASS"]:
            return {"triggered": True, "severity": "CRITICAL", "cvss": 9.0, "rule": f"Inferred {inferred_type} Feature"}
        if inferred_type in ["PATH_TRAVERSAL", "IDOR_SEVERE", "SSRF"]:
            return {"triggered": True, "severity": "HIGH", "cvss": 7.5, "rule": f"Inferred {inferred_type} Feature"}
            
    except ImportError as e:
        logger.warning(f"[AI] Feature Extraction unavailable: {e}")

    text = f"{bug_type} {description}".lower()
    for keyword, (sev, cvss) in SECURITY_RULES.items():
        if keyword in text:
            return {"triggered": True, "severity": sev, "cvss": cvss, "rule": keyword}
    return {"triggered": False, "severity": "LOW", "cvss": 4.0, "rule": None}

def _get_bug_text(bug) -> str:
    """Combine bug fields into a single string for TF-IDF vectorization."""
    parts = [
        bug.bug_title or "",
        bug.bug_type or "",
        bug.bug_summary or "",
        bug.bug_description or "",
        bug.asset_domain or "",
        bug.vulnerable_parameter or "",
        bug.reproduction_steps or "",
        bug.poc_details or "",
        bug.impact or "",
        bug.recommendation or "",
    ]
    return " ".join(parts)


def run_ai_analysis(db: Session, report_id: str, engine: Optional[str] = None):
    """
    Hybrid Severity Classification: Layer 1 (Rules) -> Layer 2 (ML) -> NIM -> Consensus.
    """
    from app.models.report import Vulnerability_Report, Bug, BugStatus
    from app.models.triage import Triage, Similar_Bug, TriageReviewStatus
    from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid, generate_uuid_bin
    from datetime import datetime, timezone
    import re

    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(report_id)
    ).first()
    if not report:
        logger.error(f"[AI] Report {report_id} not found")
        return

    new_bugs = db.query(Bug).filter(Bug.report_id == uuid_to_bin(report_id)).all()
    if not new_bugs:
        logger.info(f"[AI] No bugs in report {report_id}")
        return

    run_tfidf = (engine is None or engine == "duplicates")
    run_ml = (engine is None or engine == "ml")
    run_nim = (engine is None or engine == "nim")

    confirmed_bugs = []
    if run_tfidf:
        confirmed_bugs = (
            db.query(Bug)
            .join(Vulnerability_Report, Bug.report_id == Vulnerability_Report.report_id)
            .filter(
                Vulnerability_Report.program_id == report.program_id,
                Bug.status == BugStatus.CONFIRMED,
            )
            .all()
        )

    for bug in new_bugs:
        existing_triage = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()

        ai_severity = "LOW"
        ai_cvss = 4.0
        ai_similarity = 0.0
        similar_bug_ids = []
        
        ml_prediction = None
        ml_confidence = 0.0
        ml_reasoning = ""
        
        nim_note = ""
        nim_severity = None
        nim_cvss = None
        nim_reasoning = None
        consensus_source = "DEFAULT"

        if existing_triage:
            ai_similarity = existing_triage.ai_similarity or 0.0
            similar_bug_ids = existing_triage.similar_bug_ids or []
            
            ml_prediction = existing_triage.ml_severity
            ml_confidence = existing_triage.ml_confidence or 0.0
            ml_reasoning = existing_triage.ml_reasoning or ""
            
            nim_severity = existing_triage.nim_severity
            nim_cvss = existing_triage.nim_cvss
            nim_reasoning = existing_triage.nim_reasoning or ""
            if nim_severity or nim_cvss or nim_reasoning:
                nim_note = f"[Llama-3.3-70B] Severity: {nim_severity}, CVSS: {nim_cvss}\nReasoning: {nim_reasoning}"

        # 1. RUN TF-IDF Duplicate Finder
        if run_tfidf:
            ai_similarity = 0.0
            similar_bug_ids = []
            new_text = _get_bug_text(bug)

            comparison_bugs = [b for b in confirmed_bugs if b.bug_id != bug.bug_id]
            if comparison_bugs:
                all_texts = [_get_bug_text(b) for b in comparison_bugs]
                all_texts.append(new_text)

                try:
                    vectorizer = TfidfVectorizer(stop_words="english", max_features=1000)
                    tfidf_matrix = vectorizer.fit_transform(all_texts)
                    new_vec = tfidf_matrix[-1]
                    existing_vecs = tfidf_matrix[:-1]
                    similarities = cosine_similarity(new_vec, existing_vecs)[0]

                    for idx, score in enumerate(similarities):
                        if score > SIMILARITY_THRESHOLD:
                            similar_bug_ids.append(bin_to_uuid(comparison_bugs[idx].bug_id))
                            ai_similarity = max(ai_similarity, float(score))

                except Exception as e:
                    logger.error(f"[AI] TF-IDF failed: {e}")

        # 2. RUN Layer 1: Rule Engine
        rule_result = apply_security_rules(bug.bug_type or "", bug.bug_description or "")
        
        # 3. RUN Layer 2: ML Classifier (Only if rule didn't force a CRITICAL/HIGH, though we can run it anyway for logging)
        if run_ml:
            try:
                from ML_Cypher.advanced_severity_classifier import predict_severity
                ml_res = predict_severity(
                    bug.bug_description or "",
                    getattr(bug, 'cwe_type', '') or '',
                    bug.bug_type or '',
                )
                ml_prediction = ml_res.get("prediction")
                ml_confidence = ml_res.get("confidence", 0.0)
                ml_reasoning = ml_res.get("reasoning", "")
            except Exception as e:
                logger.error(f"[AI] Local ML classifier failed: {e}")

        # 4. RUN Layer 3: NVIDIA NIM
        if run_nim:
            try:
                from app.services.nvidia_nim_service import analyze_vulnerability
                nim_result = analyze_vulnerability(
                    bug_type=bug.bug_type or "",
                    description=bug.bug_description or "",
                    cwe=getattr(bug, 'cwe_type', None),
                )
                nim_severity = nim_result.get("severity", "")
                nim_cvss = nim_result.get("cvss_estimate", "")
                nim_reasoning = nim_result.get("reasoning", "")
                nim_note = f"[Llama-3.3-70B] Severity: {nim_severity}, CVSS: {nim_cvss}\nReasoning: {nim_reasoning}"
            except Exception as e:
                logger.warning(f"[AI] NIM skipped: {e}")

        # 5. CONSENSUS ENGINE
        SEVERITY_ORDER = {"NONE": 0, "LOW": 1, "MEDIUM": 2, "HIGH": 3, "CRITICAL": 4}

        # Determine base AI prediction
        base_severity = "LOW"
        base_cvss = 4.0
        predicted_source = "DEFAULT"
        predicted_note = "Fallback to Default."

        if ml_prediction:
            base_severity = ml_prediction
            predicted_source = "ML"
            predicted_note = f"Layer 2 ML output used. Reason: {ml_reasoning}"
            # Use NIM's CVSS if available, otherwise map it
            if nim_cvss:
                try:
                    base_cvss = float(nim_cvss)
                except ValueError:
                    cvss_map = {"CRITICAL": 9.5, "HIGH": 7.5, "MEDIUM": 5.5, "LOW": 3.0, "NONE": 0.0}
                    base_cvss = cvss_map.get(base_severity, 4.0)
            else:
                cvss_map = {"CRITICAL": 9.5, "HIGH": 7.5, "MEDIUM": 5.5, "LOW": 3.0, "NONE": 0.0}
                base_cvss = cvss_map.get(base_severity, 4.0)
        elif nim_severity:
            base_severity = nim_severity
            try:
                base_cvss = float(nim_cvss) if nim_cvss else 4.0
            except ValueError:
                base_cvss = 4.0
            predicted_source = "NIM"
            predicted_note = "Fallback to NIM."

        # Apply Rule Engine as a MINIMUM FLOOR
        if rule_result["triggered"]:
            rule_sev = rule_result["severity"]
            rule_cvss = rule_result["cvss"]
            
            # If the rule severity is strictly higher than base AI prediction, enforce rule (floor)
            if SEVERITY_ORDER.get(rule_sev, 0) > SEVERITY_ORDER.get(base_severity, 0):
                ai_severity = rule_sev
                ai_cvss = rule_cvss
                consensus_source = "RULE"
                consensus_note = f"Layer 1 Rule triggered on '{rule_result['rule']}'. Enforcing floor of {ai_severity}."
                logger.info(f"[MONITOR] Rule-Triggered Override (Floor Enforced): rule='{rule_result['rule']}', enforced_severity={ai_severity}")
            else:
                # Otherwise, keep the higher AI prediction
                ai_severity = base_severity
                ai_cvss = base_cvss
                consensus_source = predicted_source
                consensus_note = f"{predicted_note} (Rule '{rule_result['rule']}' matched but overridden by higher AI prediction)."
                logger.info(f"[MONITOR] Rule '{rule_result['rule']}' matched but AI prediction was higher ({base_severity})")
        else:
            ai_severity = base_severity
            ai_cvss = base_cvss
            consensus_source = predicted_source
            consensus_note = predicted_note

        logger.info(f"[MONITOR] Final Triage Output: report_id={report_id}, bug_id={bug.bug_id}, final_severity={ai_severity}")

        ai_summary_text = (
            f"• Consensus ({consensus_source}): {consensus_note}\n"
            f"• ML Prediction: {ml_prediction} ({ml_confidence*100:.1f}%) | {ml_reasoning}\n"
        )
        if similar_bug_ids:
            ai_summary_text += f"• Duplicates: {len(similar_bug_ids)} similar reports > {SIMILARITY_THRESHOLD*100:.0f}%\n"
        if nim_note:
            ai_summary_text += f"• {nim_note}\n"

        if not existing_triage:
            triage = Triage(
                triage_id=generate_uuid_bin(),
                bug_id=bug.bug_id,
                ai_similarity=ai_similarity if ai_similarity > 0 else None,
                ai_cvss=str(ai_cvss),
                ai_severity=ai_severity,
                ai_summary=ai_summary_text,
                ml_severity=ml_prediction,
                ml_confidence=ml_confidence,
                ml_reasoning=ml_reasoning,
                nim_severity=nim_severity,
                nim_cvss=str(nim_cvss) if nim_cvss else None,
                nim_reasoning=nim_reasoning,
                consensus_source=consensus_source,
                similar_bug_ids=similar_bug_ids if similar_bug_ids else None,
                review_status=TriageReviewStatus.PENDING,
            )
            db.add(triage)
            db.flush()

            for sim_bug_id in similar_bug_ids:
                sim_record = Similar_Bug(
                    triage_id=triage.triage_id,
                    similar_bug_id=uuid_to_bin(sim_bug_id),
                    similarity_score=ai_similarity,
                )
                db.add(sim_record)
        else:
            existing_triage.ai_similarity = ai_similarity if ai_similarity > 0 else None
            existing_triage.ai_cvss = str(ai_cvss)
            existing_triage.ai_severity = ai_severity
            existing_triage.ai_summary = ai_summary_text
            existing_triage.ml_severity = ml_prediction
            existing_triage.ml_confidence = ml_confidence
            existing_triage.ml_reasoning = ml_reasoning
            existing_triage.nim_severity = nim_severity
            existing_triage.nim_cvss = str(nim_cvss) if nim_cvss else None
            existing_triage.nim_reasoning = nim_reasoning
            existing_triage.consensus_source = consensus_source
            existing_triage.similar_bug_ids = similar_bug_ids if similar_bug_ids else None

            if run_tfidf:
                db.query(Similar_Bug).filter(Similar_Bug.triage_id == existing_triage.triage_id).delete()
                for sim_bug_id in similar_bug_ids:
                    sim_record = Similar_Bug(
                        triage_id=existing_triage.triage_id,
                        similar_bug_id=uuid_to_bin(sim_bug_id),
                        similarity_score=ai_similarity,
                    )
                    db.add(sim_record)

    db.commit()
    logger.info(f"[AI] Analysis complete for {len(new_bugs)} bugs in report {report_id}")
