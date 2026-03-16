from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType
from app.models.finance import Wallet, Ledger_Entry, LedgerEntryType, LedgerReferenceType
from app.models.withdrawal import Withdrawal, Currency, WithdrawalStatus, WithdrawalMethod
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.config import settings

router = APIRouter(prefix="/wallet", tags=["Wallet"])


class WithdrawalRequest(BaseModel):
    amount: float
    method: WithdrawalMethod
    account_details: str  # IBAN or mobile number (will be encrypted in production)


@router.get("")
def get_wallet(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    wallet = db.query(Wallet).filter(
        Wallet.user_id == current_user.user_id, Wallet.is_active == True
    ).first()
    if not wallet:
        raise HTTPException(404, "Wallet not found")

    return {
        "wallet_id": bin_to_uuid(wallet.wallet_id),
        "current_balance": str(wallet.current_balance),
        "currency_code": wallet.currency_code,
        "last_updated_at": wallet.last_updated_at,
    }


@router.get("/history")
def wallet_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    wallet = db.query(Wallet).filter(
        Wallet.user_id == current_user.user_id, Wallet.is_active == True
    ).first()
    if not wallet:
        raise HTTPException(404, "Wallet not found")

    query = db.query(Ledger_Entry).filter(
        Ledger_Entry.wallet_id == wallet.wallet_id
    ).order_by(Ledger_Entry.created_at.desc())

    total = query.count()
    entries = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [
            {
                "ledger_id": bin_to_uuid(e.ledger_id),
                "entry_type": e.entry_type,
                "amount": str(e.amount),
                "reference_type": e.reference_type,
                "balance_after": str(e.balance_after),
                "created_at": e.created_at,
            }
            for e in entries
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.post("/withdraw", status_code=201)
def request_withdrawal(
    body: WithdrawalRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.RESEARCHER:
        raise HTTPException(403, "Only researchers can withdraw from their wallet")

    wallet = db.query(Wallet).filter(
        Wallet.user_id == current_user.user_id, Wallet.is_active == True
    ).first()
    if not wallet:
        raise HTTPException(404, "Wallet not found")

    if body.amount <= 0:
        raise HTTPException(400, "Withdrawal amount must be positive")
    if float(wallet.current_balance) < body.amount:
        raise HTTPException(400, "Insufficient wallet balance")

    # Create withdrawal record first so we have its ID for the ledger reference
    withdrawal = Withdrawal(
        withdrawal_id=generate_uuid_bin(),
        wallet_id=wallet.wallet_id,
        amount=body.amount,
        currency=wallet.currency_code,
        status=WithdrawalStatus.PENDING,
        method=body.method,
        account_details=body.account_details,
    )
    db.add(withdrawal)
    db.flush()

    withdrawal_uuid = bin_to_uuid(withdrawal.withdrawal_id)

    # Debit wallet and record ledger entry with reference to this withdrawal
    new_balance = float(wallet.current_balance) - body.amount
    debit_entry = Ledger_Entry(
        ledger_id=generate_uuid_bin(),
        wallet_id=wallet.wallet_id,
        entry_type=LedgerEntryType.DEBIT,
        amount=body.amount,
        reference_type=LedgerReferenceType.WITHDRAWAL,
        reference_id=withdrawal_uuid,
        balance_after=new_balance,
    )
    db.add(debit_entry)
    wallet.current_balance = new_balance
    wallet.last_updated_at = datetime.now(timezone.utc)
    db.commit()

    write_audit(db, action="WITHDRAWAL_REQUESTED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="withdrawal", target_entity_id=withdrawal_uuid,
                new_payload={"amount": str(body.amount), "method": body.method})
    db.commit()

    # Queue processing
    try:
        from app.tasks.finance_tasks import process_withdrawal
        process_withdrawal.delay(withdrawal_uuid, settings.DATABASE_URL)
    except Exception:
        pass

    return {
        "message": "Withdrawal request submitted",
        "withdrawal_id": withdrawal_uuid,
        "amount": body.amount,
        "new_balance": new_balance,
    }
