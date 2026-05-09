from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Boolean, Enum, DateTime, Date, Integer, ForeignKey, DECIMAL
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class LedgerEntryType(str, enum.Enum):
    CREDIT = "CREDIT"
    DEBIT = "DEBIT"


class LedgerReferenceType(str, enum.Enum):
    BOUNTY_PAYOUT = "BOUNTY_PAYOUT"
    WITHDRAWAL = "WITHDRAWAL"
    PLATFORM_FEE = "PLATFORM_FEE"
    DEPOSIT = "DEPOSIT"
    VPN_FEE = "VPN_FEE"


class InvoiceStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    SENT = "SENT"
    PAID = "PAID"
    OVERDUE = "OVERDUE"
    CANCELLED = "CANCELLED"


class PaymentStatus(str, enum.Enum):
    PENDING = "PENDING"
    HELD = "HELD"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    REFUNDED = "REFUNDED"


class PaymentMethod(str, enum.Enum):
    CREDIT_CARD = "CREDIT_CARD"
    MEEZA_CARD = "MEEZA_CARD"
    LOCAL_BANK_GATEWAY = "LOCAL_BANK_GATEWAY"
    BANK_TRANSFER = "BANK_TRANSFER"
    IBAN = "IBAN"


class CardType(str, enum.Enum):
    VISA = "VISA"
    MASTERCARD = "MASTERCARD"
    AMEX = "AMEX"


class Wallet(Base):
    __tablename__ = "wallet"

    wallet_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    user_id = Column(UUIDType, ForeignKey("user.user_id"), nullable=True)
    organization_id = Column(UUIDType, ForeignKey("organization.organization_id"), nullable=True)
    current_balance = Column(DECIMAL(15, 2), default=0.00, nullable=False)
    currency_code = Column(String(3), ForeignKey("currency.currency_code"), nullable=False)
    last_updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    is_active = Column(Boolean, default=True, nullable=False)


class Ledger_Entry(Base):
    __tablename__ = "ledger_entry"

    ledger_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    wallet_id = Column(UUIDType, ForeignKey("wallet.wallet_id"), nullable=False)
    entry_type = Column(Enum(LedgerEntryType), nullable=False)
    amount = Column(DECIMAL(15, 2), nullable=False)
    reference_type = Column(Enum(LedgerReferenceType), nullable=True)
    reference_id = Column(UUIDType, nullable=True)
    balance_after = Column(DECIMAL(15, 2), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class Invoice(Base):
    __tablename__ = "invoice"

    invoice_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    organization_id = Column(UUIDType, ForeignKey("organization.organization_id"), nullable=False)
    program_id = Column(UUIDType, ForeignKey("program.program_id"), nullable=False)
    researcher_id = Column(UUIDType, ForeignKey("researcher.researcher_id"), nullable=True)
    report_id = Column(UUIDType, ForeignKey("vulnerability_report.report_id"), nullable=True)
    total_bug_count = Column(Integer, default=0, nullable=False)
    accepted_bug_count = Column(Integer, default=0, nullable=False)
    total_bounty_amount = Column(DECIMAL(15, 2), default=0.00, nullable=False)
    researcher_bounty_amount = Column(DECIMAL(15, 2), default=0.00, nullable=False)
    currency = Column(String(3), ForeignKey("currency.currency_code"), nullable=False)
    status = Column(Enum(InvoiceStatus), default=InvoiceStatus.DRAFT, nullable=False)
    issued_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    paid_at = Column(DateTime, nullable=True)


class Payment(Base):
    __tablename__ = "payment"

    payment_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    invoice_id = Column(UUIDType, ForeignKey("invoice.invoice_id"), nullable=False)
    amount = Column(DECIMAL(15, 2), nullable=False)
    currency = Column(String(3), ForeignKey("currency.currency_code"), nullable=False)
    payment_method = Column(Enum(PaymentMethod), nullable=False)
    card_type = Column(Enum(CardType), nullable=True)
    status = Column(Enum(PaymentStatus), default=PaymentStatus.PENDING, nullable=False)
    transaction_reference = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    due_date = Column(Date, nullable=True)


class Bounty_Payout(Base):
    __tablename__ = "bounty_payout"

    payout_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    bug_id = Column(UUIDType, ForeignKey("bug.bug_id"), nullable=False)
    invoice_id = Column(UUIDType, ForeignKey("invoice.invoice_id"), nullable=False)
    researcher_id = Column(UUIDType, ForeignKey("researcher.researcher_id"), nullable=False)
    researcher_amount = Column(DECIMAL(15, 2), nullable=False)
    platform_fee = Column(DECIMAL(15, 2), nullable=False)
    currency = Column(String(3), ForeignKey("currency.currency_code"), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
