# -*- coding: utf-8 -*-
"""
Enrich remaining gaps: bounty payouts, reviews, disputes, attachments, notifications.
Safe to run multiple times — skips existing records.
"""
import sys, os, random
from datetime import datetime, timezone, timedelta

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.database import SessionLocal
from app.models.user import User, Researcher, Staff
from app.models.report import Vulnerability_Report, Bug, Attachment
from app.models.finance import Wallet, Ledger_Entry, LedgerEntryType, LedgerReferenceType
from app.models.review import Review, Dispute, ReviewType, DisputeStatus
from app.models.notification import Notification, NotificationType
from app.models.program import Program
from app.models.application import Program_Researcher
from app.utils.uuid_helpers import generate_uuid_bin
from sqlalchemy import func

random.seed(43)

def now(): return datetime.now(timezone.utc)
def past(days=0, hours=0): return now() - timedelta(days=days, hours=hours)

REVIEW_COMMENTS = [
    "Excellent communication and thorough documentation. Would love to work with this researcher again.",
    "Report quality was good but PoC required multiple clarifications. Overall positive experience.",
    "Outstanding vulnerability discovery. The impact analysis saved us significant risk exposure.",
    "Decent report, but the reproduction steps were unclear at first. Final fix was validated successfully.",
    "Top-tier researcher. Fast turnaround, professional attitude, and deep technical expertise.",
]

DISPUTE_REASONS = [
    "Researcher believes bounty amount is too low for the demonstrated impact.",
    "Disagreement on severity classification — researcher argues for CRITICAL vs org's HIGH assessment.",
    "Report was marked duplicate but researcher claims prior submission was not acknowledged.",
    "Payment delay exceeded promised SLA. Researcher requesting compensation for late disbursement.",
    "Scope dispute — researcher claims affected endpoint was in-scope per program guidelines.",
]

ATTACHMENT_FILES = [
    ("poc_screenshot_1.png", 245000, "image/png"),
    ("exploit_demo.mp4", 1240000, "video/mp4"),
    ("burp_request.txt", 3500, "text/plain"),
    ("nmap_scan_results.xml", 28000, "application/xml"),
    ("payload_script.py", 4500, "text/x-python"),
    ("cvss_calculator_export.pdf", 125000, "application/pdf"),
]

NOTIFICATION_TEMPLATES = [
    ("Report Accepted", "Your report '{}' has been accepted by the triage team.", "REPORT_STATUS"),
    ("Bounty Paid", "A bounty of ${} has been credited to your wallet for report '{}'.", "PAYMENT"),
    ("New Message", "You have a new message from the triage team on report '{}'.", "MESSAGE"),
    ("Application Selected", "Congratulations! Your application to '{}' has been selected.", "APPLICATION"),
    ("Invoice Generated", "An invoice of ${} has been generated for your organization.", "INVOICE"),
    ("Dispute Resolved", "Your dispute for report '{}' has been resolved in your favor.", "DISPUTE"),
    ("AI Verification Complete", "AI verification for bug '{}' completed with status: {}.", "AI_VERIFICATION"),
    ("Program Update", "The program '{}' has been updated with new scope items.", "PROGRAM"),
]

def enrich():
    db = SessionLocal()
    try:
        print("=" * 60)
        print("REMAINING DATA ENRICHMENT")
        print("=" * 60)

        # ── 1. Ledger Credits (Bounty Earnings) ─────────────────────────────
        existing_ledger = db.query(Ledger_Entry).filter(Ledger_Entry.reference_type == LedgerReferenceType.BOUNTY_PAYOUT).count()
        if existing_ledger == 0:
            print("\n--- Creating Ledger Credits ---")
            accepted_reports = (
                db.query(Vulnerability_Report)
                .filter(Vulnerability_Report.status.in_(['ACCEPTED', 'RESOLVED']))
                .all()
            )
            ledger_created = 0

            # Get researcher wallets
            wallets = db.query(Wallet).filter(Wallet.user_id.isnot(None)).all()
            wallet_map = {w.user_id: w for w in wallets}

            for report in accepted_reports:
                bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
                researcher = db.query(Researcher).filter(Researcher.researcher_id == report.researcher_id).first()
                if not researcher or not bugs:
                    continue

                # Find or create wallet for this researcher
                wallet = wallet_map.get(researcher.user_id)
                if not wallet:
                    wallet = Wallet(
                        user_id=researcher.user_id,
                        currency_code="USD",
                        current_balance=0.0,
                        is_active=True,
                    )
                    db.add(wallet)
                    db.flush()
                    wallet_map[researcher.user_id] = wallet

                for bug in bugs:
                    if bug.status not in ['CONFIRMED', 'FIXED']:
                        continue

                    bounty_amount = round(random.uniform(500, 5000), 2)

                    # Credit researcher wallet
                    new_balance = float(wallet.current_balance or 0) + bounty_amount
                    wallet.current_balance = new_balance
                    wallet.last_updated_at = now()

                    ledger = Ledger_Entry(
                        wallet_id=wallet.wallet_id,
                        entry_type=LedgerEntryType.CREDIT,
                        amount=bounty_amount,
                        reference_type=LedgerReferenceType.BOUNTY_PAYOUT,
                        balance_after=new_balance,
                        created_at=past(days=random.randint(1, 60)),
                    )
                    db.add(ledger)
                    ledger_created += 1

            print(f"  Ledger credits created: {ledger_created}")
        else:
            print(f"\n  Ledger bounty credits already exist ({existing_ledger}), skipping.")

        # ── 2. Reviews ───────────────────────────────────────────────────────
        existing_reviews = db.query(Review).count()
        if existing_reviews == 0:
            print("\n--- Creating Reviews ---")
            program_researchers = db.query(Program_Researcher).filter(Program_Researcher.status == 'ACTIVE').limit(20).all()
            reviews_created = 0
            reports_for_reviews = db.query(Vulnerability_Report).filter(
                Vulnerability_Report.status.in_(['ACCEPTED', 'RESOLVED'])
            ).limit(25).all()
            for report in reports_for_reviews:
                researcher = db.query(Researcher).filter(Researcher.researcher_id == report.researcher_id).first()
                if not researcher:
                    continue
                review = Review(
                    report_id=report.report_id,
                    reviewer_user_id=researcher.user_id,
                    rating=random.randint(3, 5),
                    comment=random.choice(REVIEW_COMMENTS),
                    review_type=ReviewType.RESEARCHER_REVIEWED,
                    created_at=past(days=random.randint(1, 90)),
                )
                db.add(review)
                reviews_created += 1
            print(f"  Reviews created: {reviews_created}")
        else:
            print(f"\n  Reviews already exist ({existing_reviews}), skipping.")

        # ── 3. Disputes ──────────────────────────────────────────────────────
        existing_disputes = db.query(Dispute).count()
        if existing_disputes == 0:
            print("\n--- Creating Disputes ---")
            accepted_reports = (
                db.query(Vulnerability_Report)
                .filter(Vulnerability_Report.status.in_(['ACCEPTED', 'RESOLVED', 'REJECTED']))
                .limit(15)
                .all()
            )
            disputes_created = 0
            for report in accepted_reports:
                researcher = db.query(Researcher).filter(Researcher.researcher_id == report.researcher_id).first()
                if not researcher:
                    continue
                dispute = Dispute(
                    report_id=report.report_id,
                    created_by_user_id=researcher.user_id,
                    reason=random.choice(DISPUTE_REASONS),
                    status=random.choice([DisputeStatus.PENDING, DisputeStatus.UNDER_REVIEW, DisputeStatus.RESOLVED]),
                    resolution_note="Under review by moderation team." if random.random() < 0.5 else "Resolved after internal deliberation.",
                    created_at=past(days=random.randint(1, 45)),
                    resolved_at=past(days=random.randint(0, 10)) if random.random() < 0.4 else None,
                )
                db.add(dispute)
                disputes_created += 1
            print(f"  Disputes created: {disputes_created}")
        else:
            print(f"\n  Disputes already exist ({existing_disputes}), skipping.")

        # ── 4. Attachments ───────────────────────────────────────────────────
        existing_attachments = db.query(Attachment).count()
        if existing_attachments == 0:
            print("\n--- Creating Attachments ---")
            reports = db.query(Vulnerability_Report).filter(Vulnerability_Report.status != 'DRAFT').all()
            attachments_created = 0
            for report in reports:
                if random.random() < 0.7:
                    file_name, file_size, file_type = random.choice(ATTACHMENT_FILES)
                    attachment = Attachment(
                        report_id=report.report_id,
                        file_name=file_name,
                        file_path=f"/uploads/reports/{report.report_id}/{file_name}",
                        file_size=file_size,
                        file_type=file_type,
                        uploaded_at=past(days=random.randint(1, 60)),
                    )
                    db.add(attachment)
                    attachments_created += 1
            print(f"  Attachments created: {attachments_created}")
        else:
            print(f"\n  Attachments already exist ({existing_attachments}), skipping.")

        # ── 5. Notifications ─────────────────────────────────────────────────
        existing_notifications = db.query(Notification).count()
        if existing_notifications < 50:
            print("\n--- Creating Notifications ---")
            users = db.query(User).filter(User.is_active == True).limit(30).all()
            reports = db.query(Vulnerability_Report).filter(Vulnerability_Report.status != 'DRAFT').limit(20).all()
            programs = db.query(Program).filter(Program.status == 'PUBLISHED').limit(10).all()
            notifications_created = 0

            for user in users:
                count = random.randint(2, 6)
                for _ in range(count):
                    template = random.choice(NOTIFICATION_TEMPLATES)
                    title = template[0]
                    if template[2] == "REPORT_STATUS" and reports:
                        body = template[1].format(random.choice(reports).title)
                    elif template[2] == "PAYMENT":
                        body = template[1].format(random.randint(500, 3000), random.choice(reports).title if reports else "N/A")
                    elif template[2] == "MESSAGE" and reports:
                        body = template[1].format(random.choice(reports).title)
                    elif template[2] == "APPLICATION" and programs:
                        body = template[1].format(random.choice(programs).title)
                    elif template[2] == "INVOICE":
                        body = template[1].format(random.randint(1000, 10000))
                    elif template[2] == "DISPUTE" and reports:
                        body = template[1].format(random.choice(reports).title)
                    elif template[2] == "AI_VERIFICATION" and reports:
                        body = template[1].format("SQL Injection", "VERIFIED")
                    elif template[2] == "PROGRAM" and programs:
                        body = template[1].format(random.choice(programs).title)
                    else:
                        body = "You have a new update in the platform."

                    # Map our template types to valid NotificationType values
                    type_map = {
                        "REPORT_STATUS": NotificationType.ALERT,
                        "PAYMENT": NotificationType.SYSTEM,
                        "MESSAGE": NotificationType.MESSAGE,
                        "APPLICATION": NotificationType.ACTION_REQUIRED,
                        "INVOICE": NotificationType.SYSTEM,
                        "DISPUTE": NotificationType.ALERT,
                        "AI_VERIFICATION": NotificationType.SYSTEM,
                        "PROGRAM": NotificationType.SYSTEM,
                    }
                    notif = Notification(
                        user_id=user.user_id,
                        title=title,
                        message=body,
                        notification_type=type_map.get(template[2], NotificationType.SYSTEM),
                        is_read=random.random() < 0.6,
                        created_at=past(days=random.randint(0, 30)),
                    )
                    db.add(notif)
                    notifications_created += 1

            print(f"  Notifications created: {notifications_created}")
        else:
            print(f"\n  Notifications already sufficient ({existing_notifications}), skipping.")

        db.commit()
        print("=" * 60)
        print("ENRICHMENT COMPLETE")
        print("=" * 60)

        # Verification
        print(f"\nDatabase totals:")
        print(f"  Ledger Entries:   {db.query(Ledger_Entry).count()}")
        print(f"  Reviews:          {db.query(Review).count()}")
        print(f"  Disputes:         {db.query(Dispute).count()}")
        print(f"  Attachments:      {db.query(Attachment).count()}")
        print(f"  Notifications:    {db.query(Notification).count()}")

    except Exception as e:
        db.rollback()
        print(f"ERROR: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()

if __name__ == "__main__":
    enrich()
