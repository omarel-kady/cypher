import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Numeric, Enum
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class Invoice(Base):
    __tablename__ = "invoice"

    invoice_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    organization_id = Column(BINARY(16), ForeignKey("organization.organization_id", ondelete="RESTRICT"), nullable=False)
    program_id = Column(BINARY(16), ForeignKey("program.program_id", ondelete="RESTRICT"), nullable=True)
    currency_code = Column(String(3), ForeignKey("currency.currency_code", ondelete="RESTRICT"), default="USD")
    status = Column(Enum("UNPAID", "PAID", "CANCELLED", "OVERDUE"), default="UNPAID")
    issued_at = Column(DateTime, default=datetime.utcnow)
    paid_at = Column(DateTime, nullable=True)
    deleted_at = Column(DateTime, nullable=True)

    organization = relationship("Organization", back_populates="invoices")
    program = relationship("Program", back_populates="invoices")
    payments = relationship("Payment", back_populates="invoice")
    bounty_payouts = relationship("BountyPayout", back_populates="invoice")

    def get_uuid(self) -> str:
        return str(uuid.UUID(bytes=self.invoice_id))


class Payment(Base):
    __tablename__ = "payment"

    payment_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    invoice_id = Column(BINARY(16), ForeignKey("invoice.invoice_id", ondelete="RESTRICT"), nullable=False)
    amount = Column(Numeric(15, 2), nullable=False)
    currency_code = Column(String(3), ForeignKey("currency.currency_code", ondelete="RESTRICT"), default="USD")
    payment_method = Column(String(50), nullable=True)
    status = Column(Enum("PENDING", "COMPLETED", "FAILED", "REFUNDED"), default="PENDING")
    transaction_reference = Column(String(255), unique=True, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    invoice = relationship("Invoice", back_populates="payments")

    def get_uuid(self) -> str:
        return str(uuid.UUID(bytes=self.payment_id))
