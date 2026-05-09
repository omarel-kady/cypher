from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy.orm import Session

from app.config import settings
from app.models.finance import (
    Bounty_Payout,
    Invoice,
    InvoiceStatus,
    LedgerEntryType,
    LedgerReferenceType,
    Ledger_Entry,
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
    lo, hi = _tier_bounds(config, _severity_from_bug(bug))
    if hi <= Decimal("0.00"):
        return Decimal("0.00")
    return _money(lo + ((hi - lo) * Decimal("0.75")))


def _get_or_create_report_invoice(db: Session, report: Vulnerability_Report, program: Program) -> Invoice:
    invoice = (
        db.query(Invoice)
        .filter(Invoice.report_id == report.report_id)
        .order_by(Invoice.issued_at.desc())
        .first()
    )
    if invoice:
        return invoice

    invoice = Invoice(
        invoice_id=generate_uuid_bin(),
        organization_id=program.organization_id,
        program_id=report.program_id,
        researcher_id=report.researcher_id,
        report_id=report.report_id,
        total_bug_count=0,
        accepted_bug_count=0,
        total_bounty_amount=Decimal("0.00"),
        researcher_bounty_amount=Decimal("0.00"),
        currency="USD",
        status=InvoiceStatus.DRAFT,
        issued_at=datetime.now(timezone.utc),
    )
    db.add(invoice)
    db.flush()
    return invoice


def execute_report_bounty_payout(db: Session, report: Vulnerability_Report) -> PayoutResult:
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

    program = db.query(Program).filter(Program.program_id == report.program_id).first()
    if not program:
        return PayoutResult(Decimal("0.00"), 0, None)

    invoice = _get_or_create_report_invoice(db, report, program)
    if invoice.status == InvoiceStatus.PAID:
        return PayoutResult(_money(invoice.researcher_bounty_amount), 0, invoice)

    reward_config = (
        db.query(Program_Reward_Config)
        .filter(Program_Reward_Config.program_id == report.program_id)
        .first()
    )

    gross_total = Decimal("0.00")
    researcher_total = Decimal("0.00")
    created_count = 0
    fee_rate = Decimal(str(settings.PLATFORM_FEE_PERCENT or 0)) / Decimal("100")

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
                currency=invoice.currency or "USD",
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

    if created_count > 0 and researcher_total > Decimal("0.00"):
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
        researcher.total_earnings = str(_money(Decimal(str(researcher.total_earnings or "0")) + researcher_total))

    report.status = ReportStatus.RESOLVED
    report.updated_at = datetime.now(timezone.utc)

    return PayoutResult(_money(researcher_total), created_count, invoice)
