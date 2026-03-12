"""
Withdrawals router: researcher requests withdrawal, admin processes it.
"""
import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from database import get_db
from models.withdrawal import Withdrawal
from models.wallet import Wallet, LedgerEntry
from models.user import User
from middleware.deps import get_current_user, require_role, write_audit_log
from services.ws_manager import manager

router = APIRouter(prefix="/withdrawals", tags=["Withdrawals"])


class WithdrawalRequest(BaseModel):
    amount: float
    method: str = "BANK_TRANSFER"
    account_details: Optional[str] = None


class WithdrawalProcess(BaseModel):
    status: str  # PROCESSING | COMPLETED | FAILED | CANCELLED


@router.post("", status_code=201)
async def request_withdrawal(
    body: WithdrawalRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    wallet_res = await db.execute(select(Wallet).where(Wallet.user_id == current_user.user_id))
    wallet = wallet_res.scalar_one_or_none()
    if not wallet:
        raise HTTPException(400, "No wallet found")

    # Compute available balance
    from sqlalchemy import func
    from models.wallet import LedgerEntry as LE
    credit_res = await db.execute(
        select(func.coalesce(func.sum(LE.amount), 0)).where(
            (LE.wallet_id == wallet.wallet_id) & (LE.transaction_type == "CREDIT")
        )
    )
    debit_res = await db.execute(
        select(func.coalesce(func.sum(LE.amount), 0)).where(
            (LE.wallet_id == wallet.wallet_id) & (LE.transaction_type == "DEBIT")
        )
    )
    balance = float(credit_res.scalar()) - float(debit_res.scalar())
    if body.amount > balance:
        raise HTTPException(400, f"Insufficient balance. Available: {balance:.2f}")

    wd = Withdrawal(
        wallet_id=wallet.wallet_id,
        amount=body.amount,
        method=body.method,
        account_details=body.account_details.encode() if body.account_details else None,
        status="PENDING",
    )
    db.add(wd)
    await db.flush()

    # Debit ledger
    db.add(LedgerEntry(
        wallet_id=wallet.wallet_id,
        transaction_type="DEBIT",
        amount=body.amount,
        currency_code="USD",
        reference_type="WITHDRAWAL",
        reference_id=wd.withdrawal_id,
        description="Withdrawal request",
    ))

    await write_audit_log(db, current_user, "WITHDRAWAL_REQUESTED", "withdrawal", wd.withdrawal_id)
    return {"withdrawal_id": str(uuid.UUID(bytes=wd.withdrawal_id)), "message": "Withdrawal requested"}


@router.get("")
async def list_withdrawals(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from middleware.deps import get_user_roles
    roles = await get_user_roles(current_user, db)
    if "Admin" in roles:
        result = await db.execute(select(Withdrawal))
    else:
        wallet_res = await db.execute(select(Wallet).where(Wallet.user_id == current_user.user_id))
        wallet = wallet_res.scalar_one_or_none()
        if not wallet:
            return []
        result = await db.execute(select(Withdrawal).where(Withdrawal.wallet_id == wallet.wallet_id))
    
    return [
        {
            "withdrawal_id": str(uuid.UUID(bytes=w.withdrawal_id)),
            "amount": float(w.amount),
            "method": w.method,
            "status": w.status,
            "created_at": w.created_at,
        }
        for w in result.scalars().all()
    ]


@router.get("/balance")
async def get_wallet_balance(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    wallet_res = await db.execute(select(Wallet).where(Wallet.user_id == current_user.user_id))
    wallet = wallet_res.scalar_one_or_none()
    if not wallet:
        return {"balance": 0.0, "currency": "USD"}

    from sqlalchemy import func
    from models.wallet import LedgerEntry as LE
    credit_res = await db.execute(
        select(func.coalesce(func.sum(LE.amount), 0)).where(
            (LE.wallet_id == wallet.wallet_id) & (LE.transaction_type == "CREDIT")
        )
    )
    debit_res = await db.execute(
        select(func.coalesce(func.sum(LE.amount), 0)).where(
            (LE.wallet_id == wallet.wallet_id) & (LE.transaction_type == "DEBIT")
        )
    )
    balance = float(credit_res.scalar()) - float(debit_res.scalar())
    return {"balance": round(balance, 2), "currency": "USD"}


@router.patch("/{withdrawal_id}")
async def process_withdrawal(
    withdrawal_id: str,
    body: WithdrawalProcess,
    current_user: User = Depends(require_role("Admin")),
    db: AsyncSession = Depends(get_db),
):
    wid = uuid.UUID(withdrawal_id).bytes
    result = await db.execute(select(Withdrawal).where(Withdrawal.withdrawal_id == wid))
    wd = result.scalar_one_or_none()
    if not wd:
        raise HTTPException(404, "Withdrawal not found")
    wd.status = body.status
    await write_audit_log(db, current_user, "WITHDRAWAL_PROCESSED", "withdrawal", wd.withdrawal_id)
    return {"message": f"Withdrawal marked as {body.status}"}
