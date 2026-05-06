# -*- coding: utf-8 -*-
"""
Enrich existing database with triage workflow data.
Assigns reports, creates triage records, AI verifications, messages, and notes.
Safe to run multiple times — skips already-assigned reports and existing triage records.
"""
import sys, os, random
from datetime import datetime, timezone, timedelta

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.database import SessionLocal
from app.models.user import Staff, StaffType, User, Researcher
from app.models.report import Vulnerability_Report, Bug, ReportStatus, Severity, BugStatus
from app.models.triage import (
    Triage, TriageReviewStatus, TriageDecision, AISeverity,
    Similar_Bug, CypherAIVerification, AIVerificationStatus, AIVerificationResult,
    TriageMessage, TriageNote
)
from app.utils.uuid_helpers import generate_uuid_bin
from sqlalchemy import func

# ── Config ───────────────────────────────────────────────────────────────────
random.seed(42)

TERMINAL_STATUSES = {ReportStatus.ACCEPTED, ReportStatus.REJECTED, ReportStatus.RESOLVED}
ACTIVE_STATUSES   = {ReportStatus.SUBMITTED, ReportStatus.IN_REVIEW, ReportStatus.NEEDS_INFO}

AI_SUMMARIES = [
    "ML model detected a high-confidence authentication bypass with 94% similarity to CVE-2022-XXXX. Duplicate risk is elevated.",
    "NVIDIA NIM analysis confirms stored XSS vector via unescaped widget rendering. CVSS 8.1 aligned with manual assessment.",
    "Pattern match suggests IDOR vulnerability with weak object-level authorization. Similar to 3 prior reports in dataset.",
    "AI engine identifies SQL injection in search parameter with time-based blind exploitation path. Confidence 91%.",
    "SSRF vulnerability confirmed via DNS rebinding technique. Endpoint accepts arbitrary URLs without allowlist validation.",
    "Cryptographic flaw detected: RSA key pair reused across tenants enabling cross-account decryption.",
    "Race condition identified in coupon redemption API leading to negative balance manipulation.",
    "Path traversal via Unicode normalization bypass in file upload handler. High reproducibility score.",
    "JWT weak secret allows offline brute-force. Estimated crack time < 4 hours on consumer GPU.",
    "Prototype pollution in JSON parser enables RCE through polluted config object.",
]

AI_RESULT_SNIPPETS = [
    '{"verified": true, "cvss": 9.1, "vector": "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H", "cwe": "CWE-89"}',
    '{"verified": true, "cvss": 7.5, "vector": "CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:H/I:H/A:H", "cwe": "CWE-79"}',
    '{"verified": false, "reason": "Cannot reproduce — endpoint returns 403 on test environment.", "confidence": 0.34}',
    '{"verified": true, "cvss": 8.2, "vector": "CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N", "cwe": "CWE-22"}',
    '{"error": "endpoint_unreachable", "message": "Target host did not respond within 30s timeout."}',
    '{"verified": true, "cvss": 6.5, "vector": "CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N", "cwe": "CWE-200"}',
]

TRIAGE_MESSAGES = [
    ("Hi team, I've reviewed the initial evidence and the PoC looks solid. Could you confirm the affected version range?", True),
    ("Thanks for the quick triage. The vulnerability affects versions 2.1.0 through 2.4.3. I've updated the report.", False),
    ("Confirmed. I'm assigning this HIGH severity and moving to IN_REVIEW for org validation.", True),
    ("We need more clarity on the business impact. Can you provide a short video demonstrating data exfiltration?", True),
    ("Sure — I've attached a screen recording showing the full exploitation chain.", False),
    ("The AI verification returned a clean result. No duplicates found in our dataset.", True),
    ("Please hold — we are checking if this overlaps with an internal ticket already tracked.", True),
    ("Acknowledged. Let me know if you need any additional logs or reproduction steps.", False),
    ("After internal discussion, we are classifying this as ACCEPTED with a $2,500 bounty.", True),
    ("Thank you! Looking forward to the fix disclosure.", False),
]

TRIAGE_NOTES = [
    "Internal note: Researcher has strong reputation (score 4.8). Fast turnaround on info requests.",
    "Flagged for senior review — severity borderline between MEDIUM and HIGH.",
    "Auto-assigned to analyst with lowest load. Monitor for SLA compliance.",
    "Duplicate candidate: compare with report #4821 submitted last month.",
    "Org confirmed fix ETA is 14 days. Update researcher once patch is deployed.",
    "Payment hold cleared. Invoice generated and sent to finance team.",
    "Escalated to security lead — potential 0-day with active exploitation in the wild.",
    "Low priority — informational only. No bounty butHall of Fame eligible.",
]

# ── Helpers ──────────────────────────────────────────────────────────────────
def now(): return datetime.now(timezone.utc)
def past(days=0, hours=0): return now() - timedelta(days=days, hours=hours)

def severity_from_cvss(cvss: float) -> AISeverity:
    if cvss >= 9.0: return AISeverity.CRITICAL
    if cvss >= 7.0: return AISeverity.HIGH
    if cvss >= 4.0: return AISeverity.MEDIUM
    if cvss >= 0.1: return AISeverity.LOW
    return AISeverity.NONE

def pick_ai_summary() -> str:
    return random.choice(AI_SUMMARIES)

def pick_result_snippet() -> str:
    return random.choice(AI_RESULT_SNIPPETS)

# ── Main ─────────────────────────────────────────────────────────────────────
def enrich():
    db = SessionLocal()
    try:
        print("=" * 60)
        print("TRIAGE DATA ENRICHMENT")
        print("=" * 60)

        # 1. Gather triage staff
        triage_staff = (
            db.query(Staff, User)
            .join(User, User.user_id == Staff.user_id)
            .filter(Staff.staff_type == StaffType.TRIAGE, Staff.is_active == True)
            .all()
        )
        if not triage_staff:
            print("No active triage staff found. Run setup_staff.py first.")
            return
        print(f"Found {len(triage_staff)} active triage staff")

        # 2. Gather unassigned reports (exclude DRAFT)
        unassigned_reports = (
            db.query(Vulnerability_Report)
            .filter(
                Vulnerability_Report.assigned_staff_id.is_(None),
                Vulnerability_Report.status != ReportStatus.DRAFT
            )
            .all()
        )
        print(f"Unassigned reports (excl. DRAFT): {len(unassigned_reports)}")

        # Also get already-assigned reports for triage record creation
        assigned_reports = (
            db.query(Vulnerability_Report)
            .filter(Vulnerability_Report.assigned_staff_id.isnot(None))
            .all()
        )
        print(f"Already assigned reports: {len(assigned_reports)}")

        # 3. Assign reports to staff with realistic distribution
        # Give each staff member a varied load
        staff_cycle = list(triage_staff)
        random.shuffle(staff_cycle)
        for idx, report in enumerate(unassigned_reports):
            staff, user = staff_cycle[idx % len(staff_cycle)]
            report.assigned_staff_id = staff.staff_id
            # Optionally update status from SUBMITTED -> IN_REVIEW for some
            if report.status == ReportStatus.SUBMITTED and random.random() < 0.6:
                report.status = ReportStatus.IN_REVIEW
        db.flush()
        print(f"Assigned {len(unassigned_reports)} reports")

        # 4. Create Triage records for ALL bugs in assigned reports
        all_assigned = (
            db.query(Vulnerability_Report)
            .filter(Vulnerability_Report.assigned_staff_id.isnot(None))
            .all()
        )

        existing_triage_bug_ids = {
            t.bug_id for t in db.query(Triage.bug_id).all()
        }

        triage_records_created = 0
        similar_bugs_created = 0
        ai_verifications_created = 0
        messages_created = 0
        notes_created = 0

        # Pre-load all bugs + researcher user mappings
        all_bugs = db.query(Bug).all()
        bugs_by_report = {}
        for bug in all_bugs:
            bugs_by_report.setdefault(str(bug.report_id), []).append(bug)

        # Map staff_id -> user_id for AI verification sender fields (all staff, not just triage)
        all_staff_rows = db.query(Staff).all()
        staff_user_map = {s.staff_id: s.user_id for s in all_staff_rows}

        # Map researcher_id -> user_id for message sender fields
        researcher_rows = db.query(Researcher).all()
        researcher_user_map = {r.researcher_id: r.user_id for r in researcher_rows}

        for report in all_assigned:
            bugs = bugs_by_report.get(str(report.report_id), [])
            if not bugs:
                continue

            # Quality scores for report
            if report.quality_score_overall is None:
                report.quality_score_overall = random.randint(55, 98)
                report.quality_score_reproducibility = random.randint(50, 100)
                report.quality_score_evidence = random.randint(45, 100)
                report.quality_score_clarity = random.randint(60, 100)

            reviewed_count = 0
            for bug in bugs:
                if bug.bug_id in existing_triage_bug_ids:
                    reviewed_count += 1
                    continue

                # Decide if this bug has been reviewed
                is_reviewed = random.random() < 0.65
                ai_cvss = round(random.uniform(3.0, 10.0), 1)
                ai_sim = round(random.uniform(0.15, 0.95), 2)

                triage_decision = None
                review_status = TriageReviewStatus.PENDING
                reviewed_at = None

                if is_reviewed:
                    review_status = TriageReviewStatus.COMPLETED
                    reviewed_at = past(days=random.randint(1, 30), hours=random.randint(0, 12))
                    triage_decision = random.choice([
                        TriageDecision.ACCEPTED,
                        TriageDecision.REJECTED,
                        TriageDecision.DUPLICATE,
                        TriageDecision.NEEDS_INFO,
                    ])
                    reviewed_count += 1

                    # Update bug final fields
                    bug.final_severity = bug.reported_severity or random.choice(list(Severity))
                    bug.final_cvss_score = str(ai_cvss)
                    bug.status = random.choice([
                        BugStatus.CONFIRMED, BugStatus.FIXED,
                        BugStatus.WONT_FIX, BugStatus.DUPLICATE
                    ])
                    bug.finalized_at = reviewed_at
                else:
                    bug.status = BugStatus.IN_REVIEW

                triage = Triage(
                    bug_id=bug.bug_id,
                    ai_similarity=ai_sim,
                    ai_cvss=str(ai_cvss),
                    ai_severity=severity_from_cvss(ai_cvss),
                    ai_summary=pick_ai_summary(),
                    triage_comment="Automated triage review completed." if is_reviewed else None,
                    triage_decision=triage_decision,
                    review_status=review_status,
                    reviewed_at=reviewed_at,
                    created_at=past(days=random.randint(5, 60)),
                )
                db.add(triage)
                db.flush()
                triage_records_created += 1

                # Similar bug links for high similarity
                if ai_sim > 0.75:
                    # Pick a random other bug to link
                    other_bugs = [b for b in all_bugs if b.bug_id != bug.bug_id]
                    if other_bugs:
                        similar = Similar_Bug(
                            triage_id=triage.triage_id,
                            similar_bug_id=random.choice(other_bugs).bug_id,
                            similarity_score=ai_sim,
                            created_at=now(),
                        )
                        db.add(similar)
                        similar_bugs_created += 1

                # AI Verification records (only for some bugs)
                if random.random() < 0.35:
                    statuses = list(AIVerificationStatus)
                    status = random.choice(statuses)
                    result = None
                    completed_at = None
                    approved_at = None
                    error_msg = None
                    snippet = None

                    if status == AIVerificationStatus.COMPLETED:
                        result = random.choice([AIVerificationResult.VERIFIED, AIVerificationResult.FAILED])
                        snippet = pick_result_snippet()
                        completed_at = past(days=random.randint(1, 10))
                    elif status == AIVerificationStatus.FAILED:
                        result = AIVerificationResult.ERROR
                        error_msg = "Endpoint timeout or unreachable during probe phase."
                        completed_at = past(days=random.randint(1, 10))
                    elif status == AIVerificationStatus.APPROVED:
                        approved_at = past(days=random.randint(1, 5))
                    elif status == AIVerificationStatus.REJECTED:
                        result = AIVerificationResult.FAILED
                        error_msg = "Rejected by admin — insufficient evidence for AI probe."
                        completed_at = past(days=random.randint(1, 5))

                    ai_verif = CypherAIVerification(
                        bug_id=bug.bug_id,
                        requested_by_staff_id=staff_user_map.get(report.assigned_staff_id),
                        status=status,
                        result=result,
                        result_response_snippet=snippet,
                        error_message=error_msg,
                        created_at=past(days=random.randint(5, 20)),
                        approved_at=approved_at,
                        completed_at=completed_at,
                    )
                    db.add(ai_verif)
                    ai_verifications_created += 1

            # Update report reviewed_bugs / review_complete
            report.total_bugs_submitted = len(bugs)
            # Note: the frontend may compute reviewed_bugs from triage records, but we set metadata if fields existed
            # The actual Vulnerability_Report model doesn't have reviewed_bugs/review_complete columns;
            # those are computed in the backend queue endpoint. Skip direct column updates.

            # Messages
            if random.random() < 0.6 and bugs:
                msg_count = random.randint(2, 4)
                for i in range(msg_count):
                    content, is_from_triage = random.choice(TRIAGE_MESSAGES)
                    sender_id = staff_user_map.get(report.assigned_staff_id) if is_from_triage else researcher_user_map.get(report.researcher_id)
                    msg = TriageMessage(
                        report_id=report.report_id,
                        sender_id=sender_id,
                        content=content,
                        is_from_triage=is_from_triage,
                        is_read=random.random() < 0.7,
                        created_at=past(days=random.randint(1, 20), hours=i * 3),
                    )
                    db.add(msg)
                    messages_created += 1

            # Notes
            if random.random() < 0.5:
                note = TriageNote(
                    report_id=report.report_id,
                    staff_user_id=staff_user_map.get(report.assigned_staff_id),
                    note_text=random.choice(TRIAGE_NOTES),
                    created_at=past(days=random.randint(1, 15)),
                )
                db.add(note)
                notes_created += 1

        db.flush()

        # 5. Recalculate staff stats
        for staff, user in triage_staff:
            assigned_to_staff = (
                db.query(Vulnerability_Report)
                .filter(Vulnerability_Report.assigned_staff_id == staff.staff_id)
                .all()
            )

            active_count = sum(1 for r in assigned_to_staff if r.status in ACTIVE_STATUSES)
            terminal_count = sum(1 for r in assigned_to_staff if r.status in TERMINAL_STATUSES)

            staff.current_load = active_count
            staff.total_reviewed = terminal_count
            print(f"  {user.email}: load={active_count}, reviewed={terminal_count}, total_assigned={len(assigned_to_staff)}")

        db.commit()

        print("=" * 60)
        print("ENRICHMENT COMPLETE")
        print("=" * 60)
        print(f"Triage records created:     {triage_records_created}")
        print(f"Similar bug links created:  {similar_bugs_created}")
        print(f"AI verifications created:   {ai_verifications_created}")
        print(f"Messages created:           {messages_created}")
        print(f"Notes created:              {notes_created}")

        # Final verification
        total_assigned_now = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.assigned_staff_id.isnot(None)
        ).count()
        total_triage = db.query(Triage).count()
        total_ai = db.query(CypherAIVerification).count()
        total_msgs = db.query(TriageMessage).count()
        total_notes = db.query(TriageNote).count()

        print(f"\nDatabase totals after run:")
        print(f"  Assigned reports:         {total_assigned_now}")
        print(f"  Triage records:           {total_triage}")
        print(f"  AI verifications:         {total_ai}")
        print(f"  Triage messages:          {total_msgs}")
        print(f"  Triage notes:             {total_notes}")

    except Exception as e:
        db.rollback()
        print(f"ERROR: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()


if __name__ == "__main__":
    enrich()
