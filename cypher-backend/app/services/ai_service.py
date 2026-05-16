import logging
from typing import List, Optional
from sqlalchemy.orm import Session
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

logger = logging.getLogger(__name__)

# CVSS keyword map for AI-suggested severity
CVSS_KEYWORD_MAP = {
    "rce": ("CRITICAL", 9.0),
    "remote code execution": ("CRITICAL", 9.0),
    "sql injection": ("HIGH", 8.0),
    "sqli": ("HIGH", 8.0),
    "ssrf": ("HIGH", 7.5),
    "xxe": ("HIGH", 7.5),
    "authentication bypass": ("CRITICAL", 9.0),
    "privilege escalation": ("HIGH", 8.0),
    "xss": ("MEDIUM", 6.0),
    "cross-site scripting": ("MEDIUM", 6.0),
    "idor": ("MEDIUM", 5.5),
    "insecure direct object": ("MEDIUM", 5.5),
    "csrf": ("MEDIUM", 5.0),
    "open redirect": ("LOW", 4.0),
    "information disclosure": ("LOW", 3.5),
    "path traversal": ("HIGH", 7.0),
    "lfi": ("HIGH", 7.0),
    "rfi": ("HIGH", 7.5),
    "command injection": ("CRITICAL", 9.0),
    "xxs": ("LOW", 3.0),
}

SIMILARITY_THRESHOLD = 0.80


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


def _suggest_cvss(bug_type: str, description: str) -> tuple:
    """Return (severity, cvss_score) based on bug_type and description keywords."""
    text = f"{bug_type} {description}".lower()
    for keyword, (severity, score) in CVSS_KEYWORD_MAP.items():
        if keyword in text:
            return severity, score
    return "LOW", 4.0


def reconcile_severity(cvss: float, fallback_severity: str) -> str:
    """
    Consensus Engine: Maps CVSS to formal severity levels.
    CVSS holds highest authority.
    """
    if cvss >= 9.0: return "CRITICAL"
    if cvss >= 7.0: return "HIGH"
    if cvss >= 4.0: return "MEDIUM"
    if cvss >= 0.1: return "LOW"
    return fallback_severity


def run_ai_analysis(db: Session, report_id: str):
    """
    Run TF-IDF duplicate detection and CVSS suggestion for all bugs in a report.
    Writes results to the Triage table.
    """
    from app.models.report import Vulnerability_Report, Bug, BugStatus
    from app.models.triage import Triage, Similar_Bug, TriageReviewStatus
    from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid, generate_uuid_bin
    from datetime import datetime, timezone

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

    # Get all confirmed bugs in the same program for comparison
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
        new_text = _get_bug_text(bug)
        ai_severity, ai_cvss = _suggest_cvss(bug.bug_type, bug.bug_description)

        # TF-IDF similarity
        ai_similarity = 0.0
        similar_bug_ids = []

        if confirmed_bugs:
            all_texts = [_get_bug_text(b) for b in confirmed_bugs]
            all_texts.append(new_text)

            try:
                vectorizer = TfidfVectorizer(stop_words="english", max_features=1000)
                tfidf_matrix = vectorizer.fit_transform(all_texts)
                new_vec = tfidf_matrix[-1]
                existing_vecs = tfidf_matrix[:-1]
                similarities = cosine_similarity(new_vec, existing_vecs)[0]

                for idx, score in enumerate(similarities):
                    if score > SIMILARITY_THRESHOLD:
                        similar_bug_ids.append(bin_to_uuid(confirmed_bugs[idx].bug_id))
                        ai_similarity = max(ai_similarity, float(score))

            except Exception as e:
                logger.error(f"[AI] TF-IDF failed for bug {bug.bug_id}: {e}")

        # NLP model enhancement (SentenceTransformer-based)
        nlp_note = ""
        try:
            from ML_Cypher.advanced_severity_classifier import predict_severity
            nlp_severity, confidence = predict_severity(
                bug.bug_description or "",
                getattr(bug, 'cwe_type', '') or '',
                bug.bug_type or '',
            )
            if nlp_severity and confidence:
                nlp_note = f"• NLP Model: {nlp_severity} ({confidence*100:.0f}% confidence)\n"
                if confidence > 0.80:
                    ai_severity = nlp_severity
        except Exception:
            pass  # fallback to legacy TF-IDF result

        # NVIDIA NIM deepseek-r1 deep reasoning
        nim_note = ""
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
            nim_attack = nim_result.get("attack_vector", "")
            nim_impact = nim_result.get("impact", "")
            if nim_cvss:
                try:
                    ai_cvss = float(nim_cvss)
                except ValueError:
                    pass

            # CONSENSUS ENGINE: Authority Hierarchy
            # 1. CVSS (Highest Authority - Rules everything)
            # 2. Llama-3.3-70B (Reasoning)
            # 3. BERT NLP (Local Context)
            
            # Use the explicit Final Decision Engine logic as requested
            if ai_cvss >= 9.0:
                ai_severity = "CRITICAL"
            elif ai_cvss >= 7.0:
                ai_severity = "HIGH"
            elif ai_cvss >= 4.0:
                ai_severity = "MEDIUM"
            elif ai_cvss >= 0.1:
                ai_severity = "LOW"
            else:
                ai_severity = nim_severity or nlp_severity or ai_severity

            nim_note = (
                f"[Llama-3.3-70B]\n"
                f"Severity: {nim_severity}\n"
                f"CVSS: {nim_cvss}\n"
                f"Vector: {nim_attack}\n"
                f"Impact: {nim_impact}\n"
                f"Reasoning: {nim_reasoning}"
            )
        except Exception as nim_exc:
            logger.warning("[AI] NIM analysis skipped: %s", nim_exc)

        ai_summary_text = (
            f"• BERT-Base NLP: {nlp_severity or 'N/A'} ({(confidence*100):.0f}% confidence)\n" if nlp_note else ""
        ) + (
            f"• ML Consensus: detected '{bug.bug_type}'. Final Authority suggests {ai_severity}.\n"
        ) + (
            f"• Duplicate Intel: {len(similar_bug_ids)} similar reports found.\n" if similar_bug_ids else ""
        ) + (
            f"\n{nim_note}" if nim_note else ""
        )

        # Create or update Triage record
        existing_triage = db.query(Triage).filter(Triage.bug_id == bug.bug_id).first()
        if not existing_triage:
            triage = Triage(
                triage_id=generate_uuid_bin(),
                bug_id=bug.bug_id,
                ai_similarity=ai_similarity if ai_similarity > 0 else None,
                ai_cvss=str(ai_cvss),
                ai_severity=ai_severity,
                ai_summary=ai_summary_text,
                similar_bug_ids=similar_bug_ids if similar_bug_ids else None,
                review_status=TriageReviewStatus.PENDING,
            )
            db.add(triage)
            db.flush()

            # Create Similar_Bug records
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
            existing_triage.ai_summary = "Re-analyzed: " + ai_summary_text
            existing_triage.similar_bug_ids = similar_bug_ids if similar_bug_ids else None

    db.commit()
    logger.info(f"[AI] Analysis complete for {len(new_bugs)} bugs in report {report_id}")
