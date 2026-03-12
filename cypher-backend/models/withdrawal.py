import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Numeric, Enum, LargeBinary
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class Withdrawal(Base):
    __tablename__ = "withdrawal"

    withdrawal_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    wallet_id = Column(BINARY(16), ForeignKey("wallet.wallet_id", ondelete="RESTRICT"), nullable=False)
    amount = Column(Numeric(15, 2), nullable=False)
    currency_code = Column(String(3), ForeignKey("currency.currency_code", ondelete="RESTRICT"), default="USD")
    status = Column(
        Enum("PENDING", "PROCESSING", "COMPLETED", "FAILED", "CANCELLED"),
        default="PENDING"
    )
    method = Column(String(50), nullable=True)
    account_details = Column(LargeBinary(1024), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    wallet = relationship("Wallet", back_populates="withdrawals")

    def get_uuid(self) -> str:
        return str(uuid.UUID(bytes=self.withdrawal_id))
