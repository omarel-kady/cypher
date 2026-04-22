import sys
import os
from datetime import datetime, timezone, timedelta

# Add the project root to sys.path to allow imports from app
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.database import SessionLocal
from app.models.user import User, UserType, Researcher
from app.models.org import Organization, Organization_Member, OrgVerifiedStatus
from app.models.program import Program, ProgramStatus, ProgramVisibility, Program_Setting, Program_Reward_Config
from app.models.report import Vulnerability_Report, ReportStatus, Bug, BugStatus, Severity
from app.models.finance import Wallet
from app.models.withdrawal import Currency
from app.utils.security import hash_password
from app.utils.uuid_helpers import generate_uuid_bin

def seed_blabn():
    try:
        with SessionLocal() as session:
            print("Starting seeding process for 'Blabn'...")
            
            pwd_hash = hash_password("test@1234")
            
            # 1. Create Org Owner
            owner_email = "blabn_owner@cypher.com"
            owner = session.query(User).filter(User.email == owner_email).first()
            if not owner:
                print(f"Creating owner: {owner_email}")
                owner = User(
                    email=owner_email,
                    password_hash=pwd_hash,
                    full_name="Blabn CEO",
                    username="blabn_owner",
                    user_type=UserType.ORG_MEMBER,
                    is_active=True,
                    is_verified=True
                )
                session.add(owner)
                session.flush()
            
            # 2. Create Organization
            org_name = "Blabn"
            org = session.query(Organization).filter(Organization.name == org_name).first()
            if not org:
                print(f"Creating organization: {org_name}")
                org = Organization(
                    organization_id=generate_uuid_bin(),
                    owner_id=owner.user_id,
                    name=org_name,
                    description="Blabn is a high-tech security firm focused on data privacy and encryption.",
                    website="https://blabn.io",
                    industry="Cybersecurity",
                    country="United States",
                    onboarding_completed=True,
                    verified_status=OrgVerifiedStatus.VERIFIED
                )
                session.add(org)
                session.flush()
                
                # Link owner
                member = Organization_Member(
                    organization_id=org.organization_id,
                    user_id=owner.user_id,
                    is_owner=True,
                    is_active=True
                )
                session.add(member)
            
            # 3. Create Org Wallet
            usd = session.query(Currency).filter(Currency.currency_code == "USD").first()
            if not usd:
                usd = Currency(currency_code="USD", name="US Dollar", symbol="$")
                session.add(usd)
                session.flush()
                
            wallet = session.query(Wallet).filter(Wallet.organization_id == org.organization_id).first()
            if not wallet:
                print("Creating wallet for Blabn")
                wallet = Wallet(
                    wallet_id=generate_uuid_bin(),
                    organization_id=org.organization_id,
                    current_balance=50000.00,
                    currency_code="USD",
                    is_active=True
                )
                session.add(wallet)
            
            # 4. Create a Program
            prog_title = "Blabn Core Security Program"
            program = session.query(Program).filter(Program.title == prog_title, Program.organization_id == org.organization_id).first()
            if not program:
                print(f"Creating program: {prog_title}")
                program = Program(
                    program_id=generate_uuid_bin(),
                    organization_id=org.organization_id,
                    title=prog_title,
                    description="Help us secure our core encryption engine and API endpoints.",
                    status=ProgramStatus.PUBLISHED,
                    visibility=ProgramVisibility.PUBLIC
                )
                session.add(program)
                session.flush()
                
                # Program Settings & Rewards
                setting = Program_Setting(
                    program_id=program.program_id,
                    reward_range="$500 - $10,000",
                    disclosure_policy="Standard disclosure policy applies.",
                    testing_limitation="No DDoS or physical attacks."
                )
                session.add(setting)
                
                reward = Program_Reward_Config(
                    program_id=program.program_id,
                    low_bounty_min=500, low_bounty_max=1000,
                    medium_bounty_min=1000, medium_bounty_max=3000,
                    high_bounty_min=3000, high_bounty_max=6000,
                    critical_bounty_min=6000, critical_bounty_max=10000
                )
                session.add(reward)
            
            # 5. Create a Dummy Researcher for the report
            res_email = "ninja_res@example.com"
            res_user = session.query(User).filter(User.email == res_email).first()
            if not res_user:
                print(f"Creating researcher user: {res_email}")
                res_user = User(
                    email=res_email,
                    password_hash=pwd_hash,
                    full_name="Shadow Ninja",
                    username="shadowninja",
                    user_type=UserType.RESEARCHER,
                    is_active=True,
                    is_verified=True
                )
                session.add(res_user)
                session.flush()
                
                researcher = Researcher(
                    researcher_id=generate_uuid_bin(),
                    user_id=res_user.user_id,
                    alias="shadowninja",
                    onboarding_completed=True
                )
                session.add(researcher)
                session.flush()
            else:
                researcher = session.query(Researcher).filter(Researcher.user_id == res_user.user_id).first()

            # 6. Create a Report
            report_title = "RCE in Blabn API Gateway"
            report = session.query(Vulnerability_Report).filter(Vulnerability_Report.title == report_title, Vulnerability_Report.program_id == program.program_id).first()
            if not report:
                print(f"Creating report: {report_title}")
                report = Vulnerability_Report(
                    report_id=generate_uuid_bin(),
                    researcher_id=researcher.researcher_id,
                    program_id=program.program_id,
                    title=report_title,
                    overview="I discovered an unauthenticated RCE in the main API gateway via log injection.",
                    status=ReportStatus.IN_REVIEW,
                    submitted_at=datetime.now(timezone.utc) - timedelta(days=2)
                )
                session.add(report)
                session.flush()
                
                bug = Bug(
                    bug_id=generate_uuid_bin(),
                    report_id=report.report_id,
                    bug_title="RCE via Log4j-like vulnerability",
                    bug_type="Remote Code Execution",
                    bug_description="Input is directly logged without sanitization.",
                    reported_severity=Severity.CRITICAL,
                    status=BugStatus.IN_REVIEW
                )
                session.add(bug)

            session.commit()
            print("Successfully seeded Blabn data!")
            
    except Exception as e:
        print(f"Error during seeding: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    seed_blabn()
