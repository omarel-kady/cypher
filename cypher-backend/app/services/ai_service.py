import os
import sys
# Ensure cypher-backend root is in python path for Celery workers
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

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


def run_ai_analysis(db: Session, report_id: str, engine: Optional[str] = None):
    """
    Run TF-IDF duplicate detection and CVSS suggestion for all bugs in a report.
    Writes results to the Triage table. Supports targeting specific 'engine': 'ml', 'duplicates', 'nim'.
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

    # Determine which segments to run
    run_tfidf = (engine is None or engine == "duplicates")
    run_bert = (engine is None or engine == "ml")
    run_nim = (engine is None or engine == "nim")

    # Get all confirmed bugs in the same program for comparison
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

        # Initialize defaults or inherit from existing
        ai_severity = "LOW"
        ai_cvss = 4.0
        ai_similarity = 0.0
        similar_bug_ids = []
        nlp_severity = None
        confidence = 0.0
        nlp_note = ""
        nim_note = ""
        nim_severity = None
        nim_cvss = None
        nim_attack = None
        nim_impact = None
        nim_reasoning = None

        if existing_triage:
            ai_severity = existing_triage.ai_severity or "LOW"
            ai_cvss = float(existing_triage.ai_cvss) if existing_triage.ai_cvss else 4.0
            ai_similarity = existing_triage.ai_similarity or 0.0
            similar_bug_ids = existing_triage.similar_bug_ids or []

            # Extract existing NLP model info if not re-running it
            if existing_triage.ai_summary:
                # Parse BERT severity and confidence
                bert_match = re.search(r"• BERT-Base NLP:\s*(CRITICAL|HIGH|MEDIUM|LOW|NONE)\s*\((\d+)%\s*confidence\)", existing_triage.ai_summary, re.I)
                if bert_match:
                    nlp_severity = bert_match.group(1).upper()
                    confidence = float(bert_match.group(2)) / 100.0
                    nlp_note = f"• NLP Model: {nlp_severity} ({confidence*100:.0f}% confidence)\n"

                # Parse existing Llama/NIM note
                summary_text = existing_triage.ai_summary
                for tag in ["[Llama-3.3-70B]", "[NVIDIA NIM]", "[NIM deepseek-r1]", "[NIM llama-3.3-70b]"]:
                    tag_idx = summary_text.find(tag)
                    if tag_idx != -1:
                        nim_note = summary_text[tag_idx:].strip()
                        break
                
                if nim_note:
                    # Parse parts of nim_note
                    sev_match = re.search(r"Severity:\s*(CRITICAL|HIGH|MEDIUM|LOW|NONE)", nim_note, re.I)
                    if sev_match:
                        nim_severity = sev_match.group(1).upper()
                    cvss_match = re.search(r"CVSS:\s*([0-9.]+)", nim_note, re.I)
                    if cvss_match:
                        nim_cvss = cvss_match.group(1)

        # 1. RUN TF-IDF Duplicate Finder
        if run_tfidf:
            ai_similarity = 0.0
            similar_bug_ids = []
            new_text = _get_bug_text(bug)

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

        # 2. RUN local BERT NLP model
        if run_bert:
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
            except Exception as e:
                logger.error(f"[AI] Local BERT classifier failed: {e}")

        # 3. RUN Llama-3.3-70B (NVIDIA NIM)
        if run_nim:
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

        # CONSENSUS ENGINE: Authority Hierarchy (Recompute always to reflect changes)
        # Use keyword fallback if CVSS is default/none
        kw_severity, kw_cvss = _suggest_cvss(bug.bug_type, bug.bug_description)
        if not run_nim and existing_triage and existing_triage.ai_cvss:
            try:
                ai_cvss = float(existing_triage.ai_cvss)
            except ValueError:
                ai_cvss = kw_cvss
        elif run_nim and not nim_cvss:
            ai_cvss = kw_cvss

        if ai_cvss >= 9.0:
            ai_severity = "CRITICAL"
        elif ai_cvss >= 7.0:
            ai_severity = "HIGH"
        elif ai_cvss >= 4.0:
            ai_severity = "MEDIUM"
        elif ai_cvss >= 0.1:
            ai_severity = "LOW"
        else:
            ai_severity = nim_severity or nlp_severity or kw_severity

        ai_summary_text = (
            f"• BERT-Base NLP: {nlp_severity or 'N/A'} ({(confidence*100):.0f}% confidence)\n" if nlp_severity else ""
        ) + (
            f"• ML Consensus: detected '{bug.bug_type}'. Final Authority suggests {ai_severity}.\n"
        ) + (
            f"• Duplicate Intel: {len(similar_bug_ids)} similar reports found.\n" if similar_bug_ids else ""
        ) + (
            f"\n{nim_note}" if nim_note else ""
        )

        # Create or update Triage record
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
            existing_triage.ai_summary = ai_summary_text
            existing_triage.similar_bug_ids = similar_bug_ids if similar_bug_ids else None

            # Clean up and re-write similar bug records if duplicates engine ran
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
    logger.info(f"[AI] Analysis complete for {len(new_bugs)} bugs in report {report_id} (Engine: {engine or 'all'})")
