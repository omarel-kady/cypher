from decimal import Decimal
import os
import sys

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import app.models  # noqa: F401
from app.database import Base
from app.models.finance import Bounty_Payout, Ledger_Entry, Wallet
from app.models.org import Organization
from app.models.program import Program, Program_Reward_Config, ProgramStatus
from app.models.report import Bug, BugStatus, ReportStatus, Severity, Vulnerability_Report
from app.models.user import Researcher, User, UserType
from app.models.withdrawal import Currency
from app.services.bounty_payout import execute_report_bounty_payout
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin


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


def seed_report(db, *, bug_status=BugStatus.CONFIRMED):
    db.add(Currency(currency_code="USD", name="US Dollar", symbol="$"))

    owner = User(
        user_id=generate_uuid_bin(),
        email="owner@example.com",
        password_hash="x",
        full_name="Owner",
        username="owner",
        is_active=True,
        is_verified=True,
        user_type=UserType.ORG_MEMBER,
    )
    researcher_user = User(
        user_id=generate_uuid_bin(),
        email="researcher@example.com",
        password_hash="x",
        full_name="Researcher",
        username="researcher",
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
    wallet = Wallet(
        wallet_id=generate_uuid_bin(),
        user_id=researcher_user.user_id,
        current_balance=Decimal("0.00"),
        currency_code="USD",
    )
    db.add_all([org, researcher, wallet])
    db.flush()

    program = Program(
        program_id=generate_uuid_bin(),
        organization_id=org.organization_id,
        title="Web App",
        status=ProgramStatus.PUBLISHED,
    )
    rewards = Program_Reward_Config(
        config_id=generate_uuid_bin(),
        program_id=program.program_id,
        low_bounty_min=Decimal("50.00"),
        low_bounty_max=Decimal("100.00"),
        medium_bounty_min=Decimal("200.00"),
        medium_bounty_max=Decimal("400.00"),
        high_bounty_min=Decimal("500.00"),
        high_bounty_max=Decimal("1000.00"),
        critical_bounty_min=Decimal("1500.00"),
        critical_bounty_max=Decimal("2500.00"),
    )
    db.add_all([program, rewards])
    db.flush()

    report = Vulnerability_Report(
        report_id=generate_uuid_bin(),
        researcher_id=researcher.researcher_id,
        program_id=program.program_id,
        title="SQL injection",
        overview="overview",
        total_bugs_submitted=1,
        status=ReportStatus.ACCEPTED,
        is_locked=True,
    )
    bug = Bug(
        bug_id=generate_uuid_bin(),
        report_id=report.report_id,
        bug_title="SQLi",
        bug_type="SQL Injection",
        bug_description="A valid vulnerability description",
        asset_identifier="app.example.com",
        reported_severity=Severity.HIGH,
        final_severity=Severity.HIGH,
        final_cvss_score="8.4",
        status=bug_status,
    )
    db.add_all([report, bug])
    db.commit()

    # If the report contains confirmed bugs, prepare and fund the invoice so the payout release can run
    if bug_status == BugStatus.CONFIRMED:
        from app.services.bounty_payout import prepare_report_bounty_invoice
        from app.models.finance import Payment, PaymentStatus, PaymentMethod
        
        prepared = prepare_report_bounty_invoice(db, report)
        invoice = prepared.invoice
        if invoice:
            payment = Payment(
                payment_id=generate_uuid_bin(),
                invoice_id=invoice.invoice_id,
                amount=invoice.total_bounty_amount,
                currency=invoice.currency or "USD",
                payment_method=PaymentMethod.CREDIT_CARD,
                status=PaymentStatus.HELD,
            )
            db.add(payment)
            db.commit()

    return report, researcher_user


def test_confirmed_bug_payout_credits_wallet_and_resolves_report():
    db = make_session()
    report, user = seed_report(db)

    result = execute_report_bounty_payout(db, report)
    db.commit()

    wallet = db.query(Wallet).filter(Wallet.user_id == user.user_id).one()
    assert result.created_payout_count == 1
    assert result.total_researcher_payout == Decimal("787.50")
    assert Decimal(str(wallet.current_balance)) == Decimal("787.50")
    assert db.query(Bounty_Payout).count() == 1
    assert db.query(Ledger_Entry).count() == 1
    assert report.status == ReportStatus.RESOLVED


def test_payout_is_idempotent_for_repeated_acceptance_path():
    db = make_session()
    report, user = seed_report(db)

    first = execute_report_bounty_payout(db, report)
    second = execute_report_bounty_payout(db, report)
    db.commit()

    wallet = db.query(Wallet).filter(Wallet.user_id == user.user_id).one()
    assert first.created_payout_count == 1
    assert second.created_payout_count == 0
    assert Decimal(str(wallet.current_balance)) == Decimal("787.50")
    assert db.query(Bounty_Payout).count() == 1
    assert db.query(Ledger_Entry).count() == 1


def test_non_confirmed_bug_does_not_pay():
    db = make_session()
    report, user = seed_report(db, bug_status=BugStatus.DUPLICATE)

    result = execute_report_bounty_payout(db, report)
    db.commit()

    wallet = db.query(Wallet).filter(Wallet.user_id == user.user_id).one()
    assert result.created_payout_count == 0
    assert result.total_researcher_payout == Decimal("0.00")
    assert Decimal(str(wallet.current_balance)) == Decimal("0.00")
    assert db.query(Bounty_Payout).count() == 0
    assert db.query(Ledger_Entry).count() == 0
