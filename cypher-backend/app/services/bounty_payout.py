from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy.orm import Session

from app.config import settings
from app.constants.currency import DEFAULT_CURRENCY_CODE
from app.models.finance import (
    Bounty_Payout,
    Invoice,
    InvoiceStatus,
    LedgerEntryType,
    LedgerReferenceType,
    Ledger_Entry,
    Payment,
    PaymentStatus,
    Wallet,
)
from app.models.program import Program, Program_Reward_Config
from app.models.report import Bug, BugStatus, ReportStatus, Severity, Vulnerability_Report
from app.models.user import Researcher
from app.utils.uuid_helpers import generate_uuid_bin


@dataclass(frozen=True)
class PayoutResult:
    total_researcher_payout: Decimal
    created_payout_count: int
    invoice: Invoice | None


def _money(value) -> Decimal:
    return Decimal(str(value or "0")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def _severity_from_bug(bug: Bug) -> Severity:
    if bug.final_severity:
        return bug.final_severity
    if bug.final_cvss_score:
        try:
            cvss = Decimal(str(bug.final_cvss_score))
            if cvss >= Decimal("9.0"):
                return Severity.CRITICAL
            if cvss >= Decimal("7.0"):
                return Severity.HIGH
            if cvss >= Decimal("4.0"):
                return Severity.MEDIUM
        except Exception:
            pass
    return bug.reported_severity or Severity.LOW


def _tier_bounds(config: Program_Reward_Config | None, severity: Severity) -> tuple[Decimal, Decimal]:
    if not config:
        fallback = {
            Severity.CRITICAL: (Decimal("1000.00"), Decimal("1000.00")),
            Severity.HIGH: (Decimal("500.00"), Decimal("500.00")),
            Severity.MEDIUM: (Decimal("200.00"), Decimal("200.00")),
            Severity.LOW: (Decimal("100.00"), Decimal("100.00")),
            Severity.NONE: (Decimal("0.00"), Decimal("0.00")),
        }
        return fallback.get(severity, fallback[Severity.LOW])

    mapping = {
        Severity.CRITICAL: (config.critical_bounty_min, config.critical_bounty_max),
        Severity.HIGH: (config.high_bounty_min, config.high_bounty_max),
        Severity.MEDIUM: (config.medium_bounty_min, config.medium_bounty_max),
        Severity.LOW: (config.low_bounty_min, config.low_bounty_max),
        Severity.NONE: (Decimal("0.00"), Decimal("0.00")),
    }
    lo, hi = mapping.get(severity, mapping[Severity.LOW])
    return _money(lo), _money(hi)


def calculate_bug_bounty(config: Program_Reward_Config | None, bug: Bug) -> Decimal:
    if bug.final_bounty_amount is not None:
        return _money(bug.final_bounty_amount)
    lo, hi = _tier_bounds(config, _severity_from_bug(bug))
    if hi <= Decimal("0.00"):
        return Decimal("0.00")
    return _money(lo + ((hi - lo) * Decimal("0.75")))


def get_latest_report_invoice(db: Session, report: Vulnerability_Report) -> Invoice | None:
    return (
        db.query(Invoice)
        .filter(Invoice.report_id == report.report_id)
        .order_by(Invoice.issued_at.desc())
        .first()
    )


def get_invoice_payment(db: Session, invoice: Invoice | None) -> Payment | None:
    if not invoice:
        return None
    return (
        db.query(Payment)
        .filter(Payment.invoice_id == invoice.invoice_id)
        .order_by(Payment.created_at.desc())
        .first()
    )


def report_has_unlocked_invoice(db: Session, report: Vulnerability_Report) -> bool:
    rows = (
        db.query(Payment.status)
        .join(Invoice, Payment.invoice_id == Invoice.invoice_id)
        .filter(
            Invoice.report_id == report.report_id,
            Payment.status.in_([PaymentStatus.HELD, PaymentStatus.COMPLETED]),
        )
        .all()
    )
    return bool(rows)


def _create_invoice(program: Program, report: Vulnerability_Report) -> Invoice:
    return Invoice(
        invoice_id=generate_uuid_bin(),
        organization_id=program.organization_id,
        program_id=report.program_id,
        researcher_id=report.researcher_id,
        report_id=report.report_id,
        total_bug_count=0,
        accepted_bug_count=0,
        total_bounty_amount=Decimal("0.00"),
        researcher_bounty_amount=Decimal("0.00"),
        currency=DEFAULT_CURRENCY_CODE,
        status=InvoiceStatus.DRAFT,
        issued_at=datetime.now(timezone.utc),
    )


def prepare_report_bounty_invoice(db: Session, report: Vulnerability_Report) -> PayoutResult:
    confirmed_bugs = (
        db.query(Bug)
        .filter(Bug.report_id == report.report_id, Bug.status == BugStatus.CONFIRMED)
        .all()
    )
    if not confirmed_bugs:
        return PayoutResult(Decimal("0.00"), 0, None)

    program = db.query(Program).filter(Program.program_id == report.program_id).first()
    if not program:
        return PayoutResult(Decimal("0.00"), 0, None)

    reward_config = (
        db.query(Program_Reward_Config)
        .filter(Program_Reward_Config.program_id == report.program_id)
        .first()
    )
    fee_rate = Decimal(str(settings.PLATFORM_FEE_PERCENT or 0)) / Decimal("100")

    gross_total = Decimal("0.00")
    researcher_total = Decimal("0.00")
    for bug in confirmed_bugs:
        gross_amount = calculate_bug_bounty(reward_config, bug)
        if gross_amount <= Decimal("0.00"):
            continue
        gross_total += gross_amount
        researcher_total += _money(gross_amount - _money(gross_amount * fee_rate))

    latest_invoice = get_latest_report_invoice(db, report)
    latest_payment = get_invoice_payment(db, latest_invoice)

    if latest_invoice and latest_invoice.status == InvoiceStatus.PAID:
        return PayoutResult(_money(latest_invoice.researcher_bounty_amount), 0, latest_invoice)
    if latest_invoice and latest_invoice.status == InvoiceStatus.CANCELLED:
        latest_invoice = None
        latest_payment = None

    reuse_invoice = False
    if latest_invoice:
        same_amount = _money(latest_invoice.total_bounty_amount) == _money(gross_total)
        same_count = int(latest_invoice.accepted_bug_count or 0) == len(confirmed_bugs)
        if same_amount and same_count:
            reuse_invoice = True
        elif latest_payment and latest_payment.status == PaymentStatus.HELD:
            latest_invoice.status = InvoiceStatus.CANCELLED
            latest_payment.status = PaymentStatus.REFUNDED
            latest_invoice = None
            latest_payment = None

    if not latest_invoice:
        latest_invoice = _create_invoice(program, report)
        db.add(latest_invoice)
        db.flush()
    elif not reuse_invoice:
        latest_invoice.status = InvoiceStatus.DRAFT

    latest_invoice.total_bug_count = len(confirmed_bugs)
    latest_invoice.accepted_bug_count = len(confirmed_bugs)
    latest_invoice.total_bounty_amount = _money(gross_total)
    latest_invoice.researcher_bounty_amount = _money(researcher_total)
    latest_invoice.currency = DEFAULT_CURRENCY_CODE
    latest_invoice.issued_at = latest_invoice.issued_at or datetime.now(timezone.utc)

    if latest_payment and latest_payment.status == PaymentStatus.HELD:
        latest_invoice.status = InvoiceStatus.SENT
    elif latest_invoice.status != InvoiceStatus.PAID:
        latest_invoice.status = InvoiceStatus.DRAFT

    report.updated_at = datetime.now(timezone.utc)
    return PayoutResult(_money(researcher_total), 0, latest_invoice)


def release_report_bounty_payout(
    db: Session,
    report: Vulnerability_Report,
    *,
    invoice: Invoice | None = None,
) -> PayoutResult:
    confirmed_bugs = (
        db.query(Bug)
        .filter(Bug.report_id == report.report_id, Bug.status == BugStatus.CONFIRMED)
        .all()
    )
    if not confirmed_bugs:
        return PayoutResult(Decimal("0.00"), 0, None)

    researcher = db.query(Researcher).filter(Researcher.researcher_id == report.researcher_id).first()
    if not researcher:
        return PayoutResult(Decimal("0.00"), 0, None)

    wallet = (
        db.query(Wallet)
        .filter(Wallet.user_id == researcher.user_id, Wallet.is_active == True)
        .first()
    )
    if not wallet:
        return PayoutResult(Decimal("0.00"), 0, None)

    if not invoice:
        invoice = get_latest_report_invoice(db, report)
    if not invoice:
        return PayoutResult(Decimal("0.00"), 0, None)
    if invoice.status == InvoiceStatus.PAID:
        return PayoutResult(_money(invoice.researcher_bounty_amount), 0, invoice)

    payment = get_invoice_payment(db, invoice)
    if not payment or payment.status not in [PaymentStatus.HELD, PaymentStatus.COMPLETED]:
        raise ValueError("Invoice must be funded before payout release")

    program = db.query(Program).filter(Program.program_id == report.program_id).first()
    reward_config = (
        db.query(Program_Reward_Config)
        .filter(Program_Reward_Config.program_id == report.program_id)
        .first()
        if program
        else None
    )
    fee_rate = Decimal(str(settings.PLATFORM_FEE_PERCENT or 0)) / Decimal("100")

    gross_total = Decimal("0.00")
    researcher_total = Decimal("0.00")
    created_count = 0
    for bug in confirmed_bugs:
        existing = db.query(Bounty_Payout).filter(Bounty_Payout.bug_id == bug.bug_id).first()
        if existing:
            gross_total += _money(existing.researcher_amount) + _money(existing.platform_fee)
            researcher_total += _money(existing.researcher_amount)
            continue

        gross_amount = calculate_bug_bounty(reward_config, bug)
        if gross_amount <= Decimal("0.00"):
            continue
        platform_fee = _money(gross_amount * fee_rate)
        researcher_amount = _money(gross_amount - platform_fee)
        db.add(
            Bounty_Payout(
                payout_id=generate_uuid_bin(),
                bug_id=bug.bug_id,
                invoice_id=invoice.invoice_id,
                researcher_id=report.researcher_id,
                researcher_amount=researcher_amount,
                platform_fee=platform_fee,
                currency=invoice.currency or DEFAULT_CURRENCY_CODE,
            )
        )
        gross_total += gross_amount
        researcher_total += researcher_amount
        created_count += 1

    invoice.total_bug_count = len(confirmed_bugs)
    invoice.accepted_bug_count = len(confirmed_bugs)
    invoice.total_bounty_amount = _money(gross_total)
    invoice.researcher_bounty_amount = _money(researcher_total)
    invoice.status = InvoiceStatus.PAID
    invoice.paid_at = datetime.now(timezone.utc)
    payment.status = PaymentStatus.COMPLETED

    if researcher_total > Decimal("0.00"):
        new_balance = _money(wallet.current_balance) + _money(researcher_total)
        db.add(
            Ledger_Entry(
                ledger_id=generate_uuid_bin(),
                wallet_id=wallet.wallet_id,
                entry_type=LedgerEntryType.CREDIT,
                amount=_money(researcher_total),
                reference_type=LedgerReferenceType.BOUNTY_PAYOUT,
                reference_id=invoice.invoice_id,
                balance_after=_money(new_balance),
            )
        )
        wallet.current_balance = _money(new_balance)
        wallet.last_updated_at = datetime.now(timezone.utc)
        researcher.total_earnings = str(
            _money(Decimal(str(researcher.total_earnings or "0")) + researcher_total)
        )

    report.status = ReportStatus.RESOLVED
    report.updated_at = datetime.now(timezone.utc)
    return PayoutResult(_money(researcher_total), created_count, invoice)


def execute_report_bounty_payout(db: Session, report: Vulnerability_Report) -> PayoutResult:
    return release_report_bounty_payout(db, report)
