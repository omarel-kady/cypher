import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Numeric, Enum, LargeBinary
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class Currency(Base):
    __tablename__ = "currency"

    currency_code = Column(String(3), primary_key=True)
    name = Column(String(50), nullable=False)
    symbol = Column(String(10), nullable=False)


class Wallet(Base):
    __tablename__ = "wallet"

    wallet_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    user_id = Column(BINARY(16), ForeignKey("user.user_id", ondelete="RESTRICT"), unique=True, nullable=True)
    organization_id = Column(BINARY(16), ForeignKey("organization.organization_id", ondelete="RESTRICT"), unique=True, nullable=True)
    currency_code = Column(String(3), ForeignKey("currency.currency_code", ondelete="RESTRICT"), default="USD")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="wallet", foreign_keys=[user_id])
    organization = relationship("Organization", back_populates="wallet", foreign_keys=[organization_id])
    ledger_entries = relationship("LedgerEntry", back_populates="wallet")
    withdrawals = relationship("Withdrawal", back_populates="wallet")

    def get_uuid(self) -> str:
        return str(uuid.UUID(bytes=self.wallet_id))


class LedgerEntry(Base):
    __tablename__ = "ledger_entry"

    entry_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    wallet_id = Column(BINARY(16), ForeignKey("wallet.wallet_id", ondelete="RESTRICT"), nullable=False)
    transaction_type = Column(Enum("CREDIT", "DEBIT"), nullable=False)
    amount = Column(Numeric(15, 2), nullable=False)
    currency_code = Column(String(3), ForeignKey("currency.currency_code", ondelete="RESTRICT"), nullable=False)
    reference_type = Column(String(50), nullable=False)
    reference_id = Column(BINARY(16), nullable=False)
    description = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    wallet = relationship("Wallet", back_populates="ledger_entries")
