import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Numeric
from sqlalchemy.dialects.mysql import BINARY
from sqlalchemy.orm import relationship
from database import Base


class BountyPayout(Base):
    __tablename__ = "bounty_payout"

    payout_id = Column(BINARY(16), primary_key=True, default=lambda: uuid.uuid4().bytes)
    invoice_id = Column(BINARY(16), ForeignKey("invoice.invoice_id", ondelete="RESTRICT"), nullable=False)
    bug_id = Column(BINARY(16), ForeignKey("bug.bug_id", ondelete="RESTRICT"), nullable=False)
    researcher_id = Column(BINARY(16), ForeignKey("researcher.researcher_id", ondelete="RESTRICT"), nullable=False)
    bounty_amount = Column(Numeric(15, 2), nullable=False)
    platform_fee = Column(Numeric(15, 2), default=0.00)
    created_at = Column(DateTime, default=datetime.utcnow)

    invoice = relationship("Invoice", back_populates="bounty_payouts")
    bug = relationship("Bug", back_populates="bounty_payouts")
    researcher = relationship("Researcher", back_populates="bounty_payouts")

    def get_uuid(self) -> str:
        return str(uuid.UUID(bytes=self.payout_id))
