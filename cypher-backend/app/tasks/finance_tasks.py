import ipaddress
import logging
import socket
from urllib.parse import urlparse

from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)

# RFC1918 + loopback + link-local ranges blocked for SSRF safety
_BLOCKED_NETWORKS = [
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fc00::/7"),
]


def _is_safe_url(url: str, program_scope: list[str]) -> bool:
    """
    Return True only if:
    1. Scheme is http or https
    2. The hostname matches at least one scope entry (exact or wildcard prefix)
    3. The resolved IP does not fall inside any blocked private range
    """
    try:
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https"):
            return False

        hostname = parsed.hostname
        if not hostname:
            return False

        # Scope check
        in_scope = any(
            hostname == s or hostname.endswith("." + s.lstrip("*."))
            for s in program_scope
        )
        if not in_scope:
            return False

        # Resolve and check against blocked ranges
        resolved_ip = socket.gethostbyname(hostname)
        ip_obj = ipaddress.ip_address(resolved_ip)
        for net in _BLOCKED_NETWORKS:
            if ip_obj in net:
                return False

        return True
    except Exception:
        return False


@celery_app.task(name="analyze_report_ai")
def analyze_report_ai(report_id: str, database_url: str):
    """
    Celery task: TF-IDF duplicate detection + AI CVSS suggestion.
    Triggered after a new Vulnerability_Report is submitted.
    """
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    engine = create_engine(database_url)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        from app.services.ai_service import run_ai_analysis
        run_ai_analysis(db, report_id)
        logger.info(f"[AI] Completed analysis for report {report_id}")
    except Exception as e:
        logger.error(f"[AI] Failed analysis for report {report_id}: {e}")
    finally:
        db.close()


@celery_app.task(name="execute_cypher_ai_verification", bind=True, max_retries=2)
def execute_cypher_ai_verification(self, verification_id: str, database_url: str):
    """
    Celery task: Execute SSRF-safe HTTP verification for a bug after admin approval.
    Classifies result as VERIFIED / FAILED / ERROR.
    """
    import requests
    from datetime import datetime, timezone
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    engine = create_engine(database_url)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        from app.models.triage import CypherAIVerification, AIVerificationStatus, AIVerificationResult
        from app.models.report import Bug
        from app.models.program import Program, Scope
        from app.utils.uuid_helpers import uuid_to_bin, bin_to_uuid
        from app.utils.audit import write_audit

        record = db.query(CypherAIVerification).filter(
            CypherAIVerification.verification_id == uuid_to_bin(verification_id)
        ).first()

        if not record:
            logger.error(f"[AI-VERIFY] Verification {verification_id} not found")
            return

        record.status = AIVerificationStatus.RUNNING
        db.commit()

        bug = db.query(Bug).filter(Bug.bug_id == record.bug_id).first()
        if not bug or not bug.endpoint_url:
            record.status = AIVerificationStatus.FAILED
            record.result = AIVerificationResult.ERROR
            record.error_message = "Bug has no endpoint_url to verify."
            record.completed_at = datetime.now(timezone.utc)
            db.commit()
            return

        # Load program scope
        from app.models.report import Vulnerability_Report
        report = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.report_id == bug.report_id
        ).first()

        scope_entries = []
        if report:
            scopes = db.query(Scope).filter(Scope.program_id == report.program_id).all()
            scope_entries = [s.scope_value for s in scopes if s.scope_value]

        # SSRF safety check
        if not _is_safe_url(bug.endpoint_url, scope_entries):
            record.status = AIVerificationStatus.FAILED
            record.result = AIVerificationResult.ERROR
            record.error_message = f"URL '{bug.endpoint_url}' failed SSRF safety check or is out of scope."
            record.completed_at = datetime.now(timezone.utc)
            db.commit()
            logger.warning(f"[AI-VERIFY] SSRF check blocked {bug.endpoint_url}")
            return

        # Parse reproduction steps for any override method/payload hints
        method = "GET"
        if bug.reproduction_steps:
            steps_lower = bug.reproduction_steps.lower()
            for m in ("post", "put", "patch", "delete"):
                if m in steps_lower:
                    method = m.upper()
                    break

        # Execute the request
        try:
            session = requests.Session()
            session.max_redirects = 3
            resp = session.request(method, bug.endpoint_url, timeout=10, verify=True)
            snippet = resp.text[:500] if resp.text else ""

            # Classify: a 2xx with non-empty body → VERIFIED, otherwise FAILED
            if 200 <= resp.status_code < 300 and snippet.strip():
                result = AIVerificationResult.VERIFIED
            else:
                result = AIVerificationResult.FAILED

            record.result = result
            record.result_response_snippet = f"[{resp.status_code}] {snippet}"
            record.status = AIVerificationStatus.COMPLETED

        except requests.RequestException as req_err:
            record.result = AIVerificationResult.ERROR
            record.error_message = str(req_err)[:500]
            record.status = AIVerificationStatus.COMPLETED

        record.completed_at = datetime.now(timezone.utc)
        db.commit()

        write_audit(
            db=db,
            action="AI_VERIFY_COMPLETED",
            target_type="cypher_ai_verification",
            target_id=verification_id,
            performed_by=str(bin_to_uuid(record.requested_by_staff_id)) if record.requested_by_staff_id else None,
            new_payload={"result": record.result.value if record.result else None},
        )
        db.commit()

        logger.info(f"[AI-VERIFY] Completed {verification_id}: {record.result}")

    except Exception as exc:
        logger.error(f"[AI-VERIFY] Task failed for {verification_id}: {exc}")
        try:
            from app.models.triage import CypherAIVerification, AIVerificationStatus, AIVerificationResult
            from app.utils.uuid_helpers import uuid_to_bin
            from datetime import datetime, timezone
            r = db.query(CypherAIVerification).filter(
                CypherAIVerification.verification_id == uuid_to_bin(verification_id)
            ).first()
            if r:
                r.status = AIVerificationStatus.FAILED
                r.result = AIVerificationResult.ERROR
                r.error_message = str(exc)[:500]
                r.completed_at = datetime.now(timezone.utc)
                db.commit()
        except Exception:
            pass
        raise self.retry(exc=exc, countdown=60)
    finally:
        db.close()


# ─── MLOps Feedback Loop Tasks ────────────────────────────────────────────────

ML_RETRAIN_THRESHOLD = 50


@celery_app.task(name="append_to_ml_training", queue="ml_ops")
def append_to_ml_training(bug_id: str, database_url: str):
    """
    Append a finalized bug's features to the ML training CSV.
    Auto-triggers retrain when the CSV reaches ML_RETRAIN_THRESHOLD rows.
    """
    import csv
    import os
    from datetime import datetime
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    engine = create_engine(database_url)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        from app.models.report import Bug
        from app.utils.uuid_helpers import uuid_to_bin

        bug = db.query(Bug).filter(Bug.bug_id == uuid_to_bin(bug_id)).first()
        if not bug:
            logger.warning(f"[MLOPS] Bug {bug_id} not found for training append")
            return

        if bug.contributed_to_training:
            logger.info(f"[MLOPS] Bug {bug_id} already in training set — skipping")
            return

        final_severity = bug.final_severity.value if bug.final_severity else None
        if not final_severity:
            logger.info(f"[MLOPS] Bug {bug_id} has no final_severity — skipping")
            return

        data_path = os.path.join(
            os.path.dirname(__file__), "..", "..", "ML_Cypher", "data", "pending_training.csv"
        )
        data_path = os.path.normpath(data_path)
        os.makedirs(os.path.dirname(data_path), exist_ok=True)

        file_exists = os.path.exists(data_path)
        row_count = 0

        with open(data_path, "a", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=["description", "bug_type", "cwe_type", "final_severity"])
            if not file_exists:
                writer.writeheader()
            writer.writerow({
                "description": bug.bug_description or "",
                "bug_type": bug.bug_type or "",
                "cwe_type": getattr(bug, "cwe_type", "") or "",
                "final_severity": final_severity,
            })

        # Count rows
        with open(data_path, "r", encoding="utf-8") as f:
            row_count = sum(1 for _ in f) - 1  # minus header

        bug.contributed_to_training = True
        db.commit()

        logger.info(f"[MLOPS] Appended bug {bug_id} → {row_count} rows in training set")

        if row_count >= ML_RETRAIN_THRESHOLD:
            retrain_ml_model.apply_async(args=[database_url], queue="ml_ops")
            logger.info(f"[MLOPS] Threshold {ML_RETRAIN_THRESHOLD} reached — queued retrain")

    except Exception as e:
        logger.error(f"[MLOPS] append_to_ml_training failed for bug {bug_id}: {e}")
    finally:
        db.close()


@celery_app.task(name="retrain_ml_model", queue="ml_ops")
def retrain_ml_model(database_url: str):
    """
    Retrain the NLP severity classifier from pending_training.csv,
    then archive the CSV and write an audit entry.
    """
    import os
    import shutil
    from datetime import datetime

    try:
        from ML_Cypher.train_advanced_model import train_advanced_model
        metrics = train_advanced_model()
        logger.info(f"[MLOPS] Retrain complete: {metrics}")

        # Archive the used CSV
        data_path = os.path.normpath(os.path.join(
            os.path.dirname(__file__), "..", "..", "ML_Cypher", "data", "pending_training.csv"
        ))
        if os.path.exists(data_path):
            archive_name = f"trained_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
            archive_path = os.path.join(os.path.dirname(data_path), archive_name)
            shutil.move(data_path, archive_path)
            logger.info(f"[MLOPS] Archived training data → {archive_name}")

        # Write audit entry
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker

        engine = create_engine(database_url)
        SessionLocal = sessionmaker(bind=engine)
        db = SessionLocal()
        try:
            from app.utils.audit import write_audit
            write_audit(
                db=db,
                action="MLOPS_RETRAIN_COMPLETED",
                target_type="ml_model",
                target_id="sentence_transformer_clf",
                performed_by=None,
                new_payload=metrics,
            )
            db.commit()
        finally:
            db.close()

    except Exception as e:
        logger.error(f"[MLOPS] retrain_ml_model failed: {e}")
        raise


@celery_app.task(name="recalculate_reputation")
def recalculate_reputation(target_id: str, target_type: str, database_url: str):
    """
    Recalculate reputation score for a researcher or organization after a new review.
    target_type: 'researcher' | 'organization'
    """
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    engine = create_engine(database_url)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        from app.services.reputation_service import recalculate_entity_reputation
        recalculate_entity_reputation(db, target_id, target_type)
        logger.info(f"[REPUTATION] Recalculated {target_type} {target_id}")
    except Exception as e:
        logger.error(f"[REPUTATION] Failed for {target_type} {target_id}: {e}")
    finally:
        db.close()


@celery_app.task(name="process_withdrawal")
def process_withdrawal(withdrawal_id: str, database_url: str):
    """Process a researcher withdrawal request. Stub: marks as COMPLETED after validation."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    from datetime import datetime, timezone

    engine = create_engine(database_url)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        from app.models.withdrawal import Withdrawal, WithdrawalStatus
        from app.utils.uuid_helpers import uuid_to_bin

        w = db.query(Withdrawal).filter(Withdrawal.withdrawal_id == uuid_to_bin(withdrawal_id)).first()
        if w:
            # Stub: In production, call bank/telecom API here
            logger.info(f"[WITHDRAWAL] Processing {withdrawal_id} via {w.method}")
            w.status = WithdrawalStatus.COMPLETED
            w.processed_at = datetime.now(timezone.utc)
            db.commit()
    except Exception as e:
        logger.error(f"[WITHDRAWAL] Failed processing {withdrawal_id}: {e}")
    finally:
        db.close()
