from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Enum, DateTime, Text, ForeignKey, DECIMAL
)
from app.database import Base
from app.utils.uuid_helpers import UUIDType, generate_uuid_bin
import enum


class WithdrawalStatus(str, enum.Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"


class WithdrawalMethod(str, enum.Enum):
    BANK_TRANSFER = "BANK_TRANSFER"
    MOBILE_WALLET = "MOBILE_WALLET"


class Currency(Base):
    __tablename__ = "currency"

    currency_code = Column(String(3), primary_key=True)
    name = Column(String(50), nullable=False)
    symbol = Column(String(10), nullable=False)


class Withdrawal(Base):
    __tablename__ = "withdrawal"

    withdrawal_id = Column(UUIDType, primary_key=True, default=generate_uuid_bin)
    wallet_id = Column(UUIDType, ForeignKey("wallet.wallet_id"), nullable=False)
    amount = Column(DECIMAL(15, 2), nullable=False)
    currency = Column(String(3), ForeignKey("currency.currency_code"), nullable=False)
    status = Column(Enum(WithdrawalStatus), default=WithdrawalStatus.PENDING, nullable=False)
    method = Column(Enum(WithdrawalMethod), nullable=False)
    account_details = Column(Text, nullable=True)  # Encrypted JSON
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    processed_at = Column(DateTime, nullable=True)
