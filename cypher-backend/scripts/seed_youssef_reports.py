import sys
import os
from dotenv import load_dotenv

# Load .env from the backend directory BEFORE any app imports
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
load_dotenv(os.path.join(backend_dir, '.env'))

from datetime import datetime, timezone, timedelta
import random

# Add the project root to sys.path to allow imports from app
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.database import SessionLocal
from app.models.user import User, UserType, Researcher
from app.models.org import Organization
from app.models.program import Program, ProgramStatus, ProgramVisibility
from app.models.report import Vulnerability_Report, ReportStatus, Bug, BugStatus, Severity
from app.utils.security import hash_password
from app.utils.uuid_helpers import generate_uuid_bin
from dotenv import load_dotenv

# Load .env from the backend directory
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
load_dotenv(os.path.join(backend_dir, '.env'))

def seed_youssef_reports():
    try:
        with SessionLocal() as session:
            print("Starting seeding process for 'youssef.wael.eng@cypher-test.com'...")
            
            pwd_hash = hash_password("test@1234")
            
            # 1. Create/Get Researcher
            res_email = "youssef.wael.eng@cypher-test.com"
            res_user = session.query(User).filter(User.email == res_email).first()
            if not res_user:
                print(f"Creating researcher user: {res_email}")
                res_user = User(
                    email=res_email,
                    password_hash=pwd_hash,
                    full_name="Youssef Wael",
                    username="youssefwael",
                    user_type=UserType.RESEARCHER,
                    is_active=True,
                    is_verified=True
                )
                session.add(res_user)
                session.flush()
                
                researcher = Researcher(
                    researcher_id=generate_uuid_bin(),
                    user_id=res_user.user_id,
                    alias="youssefwael",
                    onboarding_completed=True,
                    reputation_score=150
                )
                session.add(researcher)
                session.flush()
            else:
                researcher = session.query(Researcher).filter(Researcher.user_id == res_user.user_id).first()
                if not researcher:
                    researcher = Researcher(
                        researcher_id=generate_uuid_bin(),
                        user_id=res_user.user_id,
                        alias="youssefwael",
                        onboarding_completed=True,
                        reputation_score=150
                    )
                    session.add(researcher)
                    session.flush()

            # 2. Get Blabn Organization
            org = session.query(Organization).filter(Organization.name == "Blabn").first()
            if not org:
                print("Blabn organization not found. Please run seed_blabn.py first.")
                return

            # 3. Get Programs
            programs = session.query(Program).filter(Program.organization_id == org.organization_id).all()
            if not programs:
                print("No programs found for Blabn.")
                return

            print(f"Found {len(programs)} programs for Blabn.")

            # 4. Submit Reports
            vulnerabilities = [
                {
                    "title": "SQL Injection in Search Endpoint",
                    "overview": "The search parameter is directly concatenated into the SQL query without parameterization.",
                    "bug_title": "Search Query SQLi",
                    "bug_type": "Injection",
                    "severity": Severity.HIGH
                },
                {
                    "title": "Broken Access Control on User Profile Edit",
                    "overview": "An attacker can change other users' profile information by modifying the user_id in the PUT request.",
                    "bug_title": "IDOR on Profile Update",
                    "bug_type": "Broken Access Control",
                    "severity": Severity.MEDIUM
                },
                {
                    "title": "Information Disclosure via .env file",
                    "overview": "The .env file is publicly accessible on the production server.",
                    "bug_title": "Exposed Sensitive Files",
                    "bug_type": "Sensitive Data Exposure",
                    "severity": Severity.CRITICAL
                }
            ]

            for i, vuln in enumerate(vulnerabilities):
                prog = programs[i % len(programs)]
                report_title = f"{vuln['title']} (Test {i+1})"
                
                # Check if report already exists
                existing = session.query(Vulnerability_Report).filter(
                    Vulnerability_Report.title == report_title,
                    Vulnerability_Report.researcher_id == researcher.researcher_id
                ).first()
                
                if not existing:
                    print(f"Submitting report: {report_title} to program: {prog.title}")
                    report = Vulnerability_Report(
                        report_id=generate_uuid_bin(),
                        researcher_id=researcher.researcher_id,
                        program_id=prog.program_id,
                        title=report_title,
                        overview=vuln['overview'],
                        status=ReportStatus.IN_REVIEW,
                        submitted_at=datetime.now(timezone.utc) - timedelta(hours=random.randint(1, 48))
                    )
                    session.add(report)
                    session.flush()
                    
                    bug = Bug(
                        bug_id=generate_uuid_bin(),
                        report_id=report.report_id,
                        bug_title=vuln['bug_title'],
                        bug_type=vuln['bug_type'],
                        bug_description=vuln['overview'],
                        reported_severity=vuln['severity'],
                        status=BugStatus.IN_REVIEW
                    )
                    session.add(bug)

            session.commit()
            print("Successfully submitted reports for Youssef Wael!")
            
    except Exception as e:
        print(f"Error during seeding: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    seed_youssef_reports()
