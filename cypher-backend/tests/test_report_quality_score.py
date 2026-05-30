import pytest
import os
import sys
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import app.models  # noqa: F401
from app.database import Base
from app.models.org import Organization
from app.models.program import Program, ProgramStatus
from app.models.report import Bug, BugStatus, ReportStatus, Severity, Vulnerability_Report, Attachment
from app.models.user import Researcher, User, UserType
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
from app.routers.reports import _compute_and_save_quality_score

def _sqlite_uuid_bind(self, value, dialect):
    if value is None:
        return None
    if dialect.name == "sqlite":
        import uuid
        return uuid.UUID(str(value))
    return str(value)

UUIDType.process_bind_param = _sqlite_uuid_bind

def make_session():
    engine = create_engine("sqlite+pysqlite:///:memory:")
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine)
    return Session()

def setup_test_data(db, title="SQLi", overview="overview", bug_title="SQLi", reproduction_steps=None, poc_details=None, endpoint_url=None, bug_description=None, attachment_count=0):
    import uuid
    suffix = uuid.uuid4().hex[:8]
    owner = User(
        user_id=generate_uuid_bin(),
        email=f"owner_{suffix}@example.com",
        password_hash="x",
        full_name="Owner",
        username=f"owner_{suffix}",
        is_active=True,
        is_verified=True,
        user_type=UserType.ORG_MEMBER,
    )
    researcher_user = User(
        user_id=generate_uuid_bin(),
        email=f"researcher_{suffix}@example.com",
        password_hash="x",
        full_name="Researcher",
        username=f"researcher_{suffix}",
        is_active=True,
        is_verified=True,
        user_type=UserType.RESEARCHER,
    )
    db.add_all([owner, researcher_user])
    db.flush()

    org = Organization(
        organization_id=generate_uuid_bin(),
        owner_id=owner.user_id,
        name="Acme",
    )
    researcher = Researcher(
        researcher_id=generate_uuid_bin(),
        user_id=researcher_user.user_id,
        onboarding_completed=True,
    )
    db.add_all([org, researcher])
    db.flush()

    program = Program(
        program_id=generate_uuid_bin(),
        organization_id=org.organization_id,
        title="Web App",
        status=ProgramStatus.PUBLISHED,
    )
    db.add(program)
    db.flush()

    report = Vulnerability_Report(
        report_id=generate_uuid_bin(),
        researcher_id=researcher.researcher_id,
        program_id=program.program_id,
        title=title,
        overview=overview,
        total_bugs_submitted=1,
        status=ReportStatus.SUBMITTED,
    )
    db.add(report)
    db.flush()

    bug = Bug(
        bug_id=generate_uuid_bin(),
        report_id=report.report_id,
        bug_title=bug_title,
        bug_type="SQL Injection",
        bug_description=bug_description,
        reproduction_steps=reproduction_steps,
        poc_details=poc_details,
        endpoint_url=endpoint_url,
        reported_severity=Severity.HIGH,
        status=BugStatus.NEW,
    )
    db.add(bug)
    db.flush()

    for i in range(attachment_count):
        attachment = Attachment(
            attachment_id=generate_uuid_bin(),
            report_id=report.report_id,
            file_name=f"test_{i}.png",
            file_path=f"/path/to/test_{i}.png",
        )
        db.add(attachment)
    
    db.commit()
    return report

def test_relaxed_quality_score_minimal():
    db = make_session()
    # Test case 1:
    # Title: "SQL" (length 3 -> >= 3, clarity +35)
    # Overview: "This is a simple overview length 33" (length 33 -> > 25, clarity +35)
    # Bug: Title "SQLi" (non-empty -> clarity +20) -> Clarity = 35 + 35 + 20 = 90
    # Bug steps: "steps" (+50)
    # Bug PoC: None
    # Bug target: "https://example.com" (+20) -> Reproducibility = 50 + 20 = 70
    # Description: "short" (length 5 -> <= 15, evidence +0)
    # Attachments: 1 (+50) -> Evidence = 50 + 0 = 50
    # Overall: round((90 + 70 + 50) / 3) = 70
    report = setup_test_data(
        db,
        title="SQL",
        overview="This is a simple overview length 33",
        bug_title="SQLi",
        reproduction_steps="steps",
        endpoint_url="https://example.com",
        bug_description="short",
        attachment_count=1
    )
    scores = _compute_and_save_quality_score(db, report)
    
    assert scores["quality_score_reproducibility"] == 70
    assert scores["quality_score_evidence"] == 50
    assert scores["quality_score_clarity"] == 90
    assert scores["quality_score_overall"] == 70

def test_relaxed_quality_score_detailed():
    db = make_session()
    # Test case 2:
    # Title: "SQL" (length 3 -> >= 3, clarity +35)
    # Overview: "This overview is very detailed and has more than fifty characters to test the threshold." (length > 50, clarity +45)
    # Bug: Title "SQLi" (non-empty -> clarity +20) -> Clarity = 35 + 45 + 20 = 100
    # Bug steps: "steps" (+50)
    # Bug PoC: "poc" (+30)
    # Bug target: "https://example.com" (+20) -> Reproducibility = 50 + 30 + 20 = 100
    # Description: "a" * 81 (length 81 -> > 80, evidence +30)
    # Attachments: 2 (+80) -> Evidence = 80 + 30 = 110 -> capped at 100
    # Overall: round((100 + 100 + 100) / 3) = 100
    report = setup_test_data(
        db,
        title="SQL",
        overview="This overview is very detailed and has more than fifty characters to test the threshold.",
        bug_title="SQLi",
        reproduction_steps="steps",
        poc_details="poc",
        endpoint_url="https://example.com",
        bug_description="a" * 81,
        attachment_count=2
    )
    scores = _compute_and_save_quality_score(db, report)
    
    assert scores["quality_score_reproducibility"] == 100
    assert scores["quality_score_evidence"] == 100
    assert scores["quality_score_clarity"] == 100
    assert scores["quality_score_overall"] == 100

def test_description_and_overview_thresholds():
    db = make_session()
    
    # Check intermediate description thresholds:
    # desc > 15 -> +10
    report_15 = setup_test_data(db, title="SQL", overview="overview_short_12", bug_description="a" * 16)
    scores_15 = _compute_and_save_quality_score(db, report_15)
    # Evidence: 0 attachments + 10 points (desc_len > 15) = 10
    assert scores_15["quality_score_evidence"] == 10
    # Clarity: title "SQL" (>= 3 -> +35), overview "overview_short_12" (len 17, > 10 -> +20), bug_title "SQLi" (+20) = 75
    assert scores_15["quality_score_clarity"] == 75

    # desc > 40 -> +20
    report_40 = setup_test_data(db, title="SQL", overview="overview_medium_length_26", bug_description="a" * 41)
    scores_40 = _compute_and_save_quality_score(db, report_40)
    # Evidence: 0 attachments + 20 points (desc_len > 40) = 20
    assert scores_40["quality_score_evidence"] == 20
    # Clarity: title "SQL" (+35), overview (len 25, <= 25 -> +20), bug_title (+20) = 75
    # Wait, overview "overview_medium_length_26" has len 26. > 25 -> +35 points. So Clarity should be 35 + 35 + 20 = 90.
    assert len("overview_medium_length_26") == 25
    # Let's adjust overview to be exactly 26 to be sure:
    # "overview_medium_length_26" has 25 chars.
    
    report_40_adjusted = setup_test_data(db, title="SQL", overview="overview_medium_length_26_", bug_description="a" * 41)
    scores_40_adjusted = _compute_and_save_quality_score(db, report_40_adjusted)
    assert scores_40_adjusted["quality_score_clarity"] == 90
