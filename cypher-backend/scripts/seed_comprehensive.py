import sys
import os
import random
from datetime import datetime, timezone, timedelta
from sqlalchemy import select, func

# Add the project root to sys.path to allow imports from app
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.database import SessionLocal
from app.models.user import User, UserType, Researcher
from app.models.org import Organization, Organization_Member, OrgVerifiedStatus
from app.models.verification import Verification_Document, DocumentType, VerificationStatus
from app.models.program import Program, ProgramStatus, ProgramVisibility, Program_Setting, Program_Reward_Config, Scope
from app.models.report import Vulnerability_Report, ReportStatus, Bug, BugStatus, Severity, Report_Comment, CommentAudience
from app.models.finance import Wallet, Ledger_Entry, Invoice, InvoiceStatus, LedgerEntryType, LedgerReferenceType, Payment, PaymentStatus, PaymentMethod
from app.models.withdrawal import Currency
from app.models.application import Application, ApplicationStatus, Program_Researcher, ProgramResearcherStatus, NDAStatus
from app.utils.security import hash_password
from app.utils.uuid_helpers import generate_uuid_bin

def seed_comprehensive():
    try:
        with SessionLocal() as session:
            print("--- Starting Comprehensive Seeding Process ---")
            pwd_hash = hash_password("test@1234")

            # 1. Ensure Currency
            usd = session.query(Currency).filter(Currency.currency_code == "USD").first()
            if not usd:
                usd = Currency(currency_code="USD", name="US Dollar", symbol="$")
                session.add(usd)
                session.flush()

            # 2. Researcher: cypherplatfrom@gmail.com
            res_email = "cypherplatfrom@gmail.com"
            res_user = session.query(User).filter(User.email == res_email).first()
            if not res_user:
                print(f"Creating researcher: {res_email}")
                res_user = User(
                    email=res_email, password_hash=pwd_hash, full_name="Global Elite Tester",
                    username="elite_tester", user_type=UserType.RESEARCHER,
                    is_active=True, is_verified=True
                )
                session.add(res_user)
                session.flush()
                
            researcher = session.query(Researcher).filter(Researcher.user_id == res_user.user_id).first()
            if not researcher:
                researcher = Researcher(
                    researcher_id=generate_uuid_bin(), user_id=res_user.user_id,
                    onboarding_completed=True, reputation_score=850
                )
                session.add(researcher)
                session.flush()

            # 3. Blabn Organization
            org_name = "Blabn"
            owner_email = "blabn_owner@cypher.com"
            owner = session.query(User).filter(User.email == owner_email).first()
            if not owner:
                owner = User(
                    email=owner_email, password_hash=pwd_hash,
                    full_name="Blabn CEO", username="blabn_owner",
                    user_type=UserType.ORG_MEMBER, is_active=True, is_verified=True
                )
                session.add(owner)
                session.flush()

            org = session.query(Organization).filter(Organization.name == org_name).first()
            if not org:
                org = Organization(
                    organization_id=generate_uuid_bin(), owner_id=owner.user_id,
                    name=org_name, description="Blabn is a premium cybersecurity entity specializing in military-grade encryption and automated threat defense. We protect over 4,000 corporate nodes globally.",
                    website="https://blabn.cyber", industry="Advanced Security",
                    country="United Kingdom", onboarding_completed=True,
                    verified_status=OrgVerifiedStatus.VERIFIED,
                    reputation_score=4.92
                )
                session.add(org)
                session.flush()
            
            # Org Owner Member
            if not session.query(Organization_Member).filter(Organization_Member.organization_id == org.organization_id, Organization_Member.user_id == owner.user_id).first():
                session.add(Organization_Member(organization_id=org.organization_id, user_id=owner.user_id, is_owner=True, is_active=True))

            # 4. Programs
            program_configs = [
                ("Blabn Alpha Core", ProgramStatus.PUBLISHED, ProgramVisibility.PUBLIC),
                ("Project Ghost (Private)", ProgramStatus.PUBLISHED, ProgramVisibility.PRIVATE),
                ("Legacy Systems", ProgramStatus.CLOSED, ProgramVisibility.PUBLIC),
                ("NextGen API v3", ProgramStatus.DRAFT, ProgramVisibility.PUBLIC),
            ]
            
            programs = []
            for title, status, visibility in program_configs:
                p = session.query(Program).filter(Program.title == title, Program.organization_id == org.organization_id).first()
                if not p:
                    print(f"Creating program: {title}")
                    p = Program(
                        program_id=generate_uuid_bin(), organization_id=org.organization_id,
                        title=title, description=f"Technical security oversight for {title}.",
                        status=status, visibility=visibility
                    )
                    session.add(p)
                    session.flush()
                    
                    # Reward Config
                    session.add(Program_Reward_Config(
                        program_id=p.program_id,
                        low_bounty_min=500, low_bounty_max=1500,
                        medium_bounty_min=1500, medium_bounty_max=4000,
                        high_bounty_min=4000, high_bounty_max=8000,
                        critical_bounty_min=8000, critical_bounty_max=15000
                    ))
                programs.append(p)

            # 5. Program Researchers (Social Stats)
            dummy_res_emails = ["res1@cypher.com", "res2@cypher.com", "res3@cypher.com"]
            for d_email in dummy_res_emails:
                u = session.query(User).filter(User.email == d_email).first()
                if not u:
                    u = User(email=d_email, password_hash=pwd_hash, full_name=f"Tester {d_email}", username=d_email.split('@')[0], user_type=UserType.RESEARCHER, is_active=True)
                    session.add(u)
                    session.flush()
                    r = Researcher(researcher_id=generate_uuid_bin(), user_id=u.user_id, onboarding_completed=True)
                    session.add(r)
                    session.flush()
                else:
                    r = session.query(Researcher).filter(Researcher.user_id == u.user_id).first()
                
                for p in programs[:2]:
                    if not session.query(Program_Researcher).filter(Program_Researcher.program_id == p.program_id, Program_Researcher.researcher_id == r.researcher_id).first():
                        session.add(Program_Researcher(
                            program_id=p.program_id, researcher_id=r.researcher_id, 
                            status=ProgramResearcherStatus.ACTIVE, nda_status=NDAStatus.SIGNED
                        ))

            # 6. Wallet & Ledger
            wallet = session.query(Wallet).filter(Wallet.organization_id == org.organization_id).first()
            if not wallet:
                wallet = Wallet(wallet_id=generate_uuid_bin(), organization_id=org.organization_id, current_balance=500000.00, currency_code="USD")
                session.add(wallet)
                session.flush()

            # 7. Invoices & Payments (Financial Stats)
            if session.query(Invoice).filter(Invoice.organization_id == org.organization_id).count() < 2:
                print("Adding Invoices and Payments...")
                for i in range(3):
                    p = programs[0]
                    inv = Invoice(
                        invoice_id=generate_uuid_bin(), organization_id=org.organization_id,
                        program_id=p.program_id, researcher_id=researcher.researcher_id,
                        total_bounty_amount=random.randint(2000, 5000),
                        currency="USD", status=InvoiceStatus.PAID,
                        paid_at=datetime.now(timezone.utc) - timedelta(days=i*5)
                    )
                    session.add(inv)
                    session.flush()
                    
                    session.add(Payment(
                        payment_id=generate_uuid_bin(), invoice_id=inv.invoice_id,
                        amount=inv.total_bounty_amount, currency="USD",
                        payment_method=PaymentMethod.BANK_TRANSFER, status=PaymentStatus.COMPLETED
                    ))
                    
                    session.add(Ledger_Entry(
                        wallet_id=wallet.wallet_id, amount=-inv.total_bounty_amount,
                        balance_after=400000 - (i*5000),
                        entry_type=LedgerEntryType.DEBIT, reference_type=LedgerReferenceType.BOUNTY_PAYOUT
                    ))

            # 8. Verification Documents for Owner
            doc_types = [DocumentType.PASSPORT, DocumentType.BUSINESS_REG, DocumentType.NATIONAL_ID]
            for dt in doc_types:
                if not session.query(Verification_Document).filter(Verification_Document.user_id == owner.user_id, Verification_Document.document_type == dt).first():
                    session.add(Verification_Document(
                        user_id=owner.user_id,
                        document_type=dt,
                        verification_status=VerificationStatus.APPROVED,
                        file_path=f"uploads/documents/blabn_{dt.value.lower()}.pdf",
                        submitted_at=datetime.now(timezone.utc) - timedelta(days=10),
                        ai_analysis_score="GOOD",
                        user_description=f"Official {dt.value} for Blabn Corporation."
                    ))

            # 9. Reports & Bugs
            for i in range(10):
                p = random.choice(programs[:2])
                rep_title = f"Vulnerability {i} in {p.title}"
                if not session.query(Vulnerability_Report).filter(Vulnerability_Report.title == rep_title).first():
                    rep = Vulnerability_Report(
                        report_id=generate_uuid_bin(), researcher_id=researcher.researcher_id,
                        program_id=p.program_id, title=rep_title,
                        overview=f"Automated threat detection audit for {rep_title}. Technical telemetry indicates potential heuristic bypass in node {i}.",
                        status=random.choice([ReportStatus.ACCEPTED, ReportStatus.RESOLVED]),
                        submitted_at=datetime.now(timezone.utc) - timedelta(days=random.randint(1, 15))
                    )
                    session.add(rep)
                    session.flush()

            session.commit()
            print("--- Comprehensive Seeding Process Completed Successfully ---")

    except Exception as e:
        print(f"Critical error during comprehensive seeding: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    seed_comprehensive()
