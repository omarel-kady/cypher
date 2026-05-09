from datetime import datetime, timezone
import json
import re
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType, Researcher
from app.models.finance import Wallet, Ledger_Entry, LedgerEntryType, LedgerReferenceType, Invoice, Payment, PaymentStatus
from app.models.org import Organization, Organization_Member
from app.models.program import Program
from app.models.withdrawal import Withdrawal, Currency, WithdrawalStatus, WithdrawalMethod
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.config import settings
from app.constants.currency import DEFAULT_CURRENCY_CODE

router = APIRouter(prefix="/wallet", tags=["Wallet"])


class WithdrawalRequest(BaseModel):
    amount: float = Field(..., gt=0, description="Amount must be positive")
    method: WithdrawalMethod
    account_details: str = Field(..., min_length=5, description="Full account credentialing string required")


SUPPORTED_MOBILE_WALLETS = {
    "vodafone cash",
    "orange cash",
    "etisalat cash",
    "we pay",
}


def _validate_egyptian_withdrawal_details(method: WithdrawalMethod, raw_details: str) -> str:
    try:
        details = json.loads(raw_details)
    except json.JSONDecodeError:
        raise HTTPException(400, "Withdrawal account details must be valid JSON")

    account_name = str(details.get("account_name") or "").strip()
    if len(account_name) < 3:
        raise HTTPException(400, "Account holder name is required")

    if method == WithdrawalMethod.BANK_TRANSFER:
        bank_name = str(details.get("bank_name") or "").strip()
        iban = str(details.get("iban") or "").replace(" ", "").upper()
        account_number = str(details.get("account_number") or "").strip()
        if not bank_name:
            raise HTTPException(400, "Egyptian bank name is required")
        if not iban and not account_number:
            raise HTTPException(400, "Egyptian IBAN or local account number is required")
        if iban and not re.match(r"^EG\d{27}$", iban):
            if account_number:
                raise HTTPException(400, "Egyptian IBAN must start with EG and contain 29 characters")
            account_number = iban
            iban = ""
        return json.dumps({
            "account_name": account_name,
            "bank_name": bank_name,
            "iban": iban or None,
            "account_number": account_number or None,
        })

    provider = str(details.get("provider") or "").strip()
    provider_key = provider.lower()
    mobile_number = str(details.get("mobile_number") or "").strip()
    if provider_key not in SUPPORTED_MOBILE_WALLETS:
        raise HTTPException(400, "Supported mobile wallets are Vodafone Cash, Orange Cash, Etisalat Cash, and WE Pay")
    if not re.match(r"^(\+?20|0)1[0125]\d{8}$", mobile_number):
        raise HTTPException(400, "A valid Egyptian mobile wallet number is required")
    return json.dumps({
        "account_name": account_name,
        "provider": provider,
        "mobile_number": mobile_number,
    })


def _get_active_org_membership(db: Session, user_id: str) -> Organization_Member:
    membership = db.query(Organization_Member).filter(
        Organization_Member.user_id == user_id,
        Organization_Member.is_active == True,
    ).first()
    if not membership:
        raise HTTPException(404, "No active organization membership found")
    return membership


def _reconcile_org_wallet_ledger(db: Session, wallet: Wallet) -> None:
    existing_refs = {
        entry.reference_id
        for entry in db.query(Ledger_Entry).filter(
            Ledger_Entry.wallet_id == wallet.wallet_id,
            Ledger_Entry.reference_type == LedgerReferenceType.DEPOSIT,
        ).all()
        if entry.reference_id
    }

    held_rows = db.query(Invoice, Payment).join(
        Payment, Payment.invoice_id == Invoice.invoice_id
    ).filter(
        Invoice.organization_id == wallet.organization_id,
        Invoice.report_id == None,
        Payment.status == PaymentStatus.HELD,
    ).order_by(Payment.created_at.asc()).all()

    running_balance = float(wallet.current_balance or 0)
    changed = False
    for invoice, payment in held_rows:
        ref_id = bin_to_uuid(invoice.invoice_id)
        if ref_id in existing_refs:
            continue
        running_balance += float(payment.amount)
        db.add(Ledger_Entry(
            ledger_id=generate_uuid_bin(),
            wallet_id=wallet.wallet_id,
            entry_type=LedgerEntryType.CREDIT,
            amount=payment.amount,
            reference_type=LedgerReferenceType.DEPOSIT,
            reference_id=ref_id,
            balance_after=running_balance,
            created_at=payment.created_at,
        ))
        existing_refs.add(ref_id)
        changed = True

    if changed:
        wallet.current_balance = running_balance
        wallet.last_updated_at = max((payment.created_at for _, payment in held_rows), default=wallet.last_updated_at)
        db.commit()


def _resolve_wallet_context(current_user: User, db: Session) -> dict:
    if current_user.user_type == UserType.RESEARCHER:
        wallet = db.query(Wallet).filter(
            Wallet.user_id == current_user.user_id,
            Wallet.is_active == True,
        ).first()
        if not wallet:
            raise HTTPException(404, "Wallet not found")

        researcher = db.query(Researcher).filter(Researcher.user_id == current_user.user_id).first()
        total_earned = float(researcher.total_earnings or 0) if researcher else 0.0

        return {
            "wallet": wallet,
            "owner_type": "RESEARCHER",
            "owner_label": current_user.full_name or current_user.username,
            "can_withdraw": True,
            "current_balance": float(wallet.current_balance or 0),
            "available_to_withdraw": float(wallet.current_balance or 0),
            "held_balance": 0.0,
            "total_earned": total_earned,
            "active_escrow_holds": 0,
        }

    if current_user.user_type == UserType.ORG_MEMBER:
        membership = _get_active_org_membership(db, current_user.user_id)
        wallet = db.query(Wallet).filter(
            Wallet.organization_id == membership.organization_id,
            Wallet.is_active == True,
        ).first()
        if not wallet:
            raise HTTPException(404, "Wallet not found")

        _reconcile_org_wallet_ledger(db, wallet)

        org = db.query(Organization).filter(
            Organization.organization_id == membership.organization_id
        ).first()
        held_query = db.query(Payment).join(
            Invoice, Invoice.invoice_id == Payment.invoice_id
        ).filter(
            Invoice.organization_id == membership.organization_id,
            Invoice.report_id == None,
            Payment.status == PaymentStatus.HELD,
        )
        held_rows = held_query.all()
        held_balance = round(sum(float(payment.amount) for payment in held_rows), 2)

        return {
            "wallet": wallet,
            "owner_type": "ORGANIZATION",
            "owner_label": org.name if org else "Organization",
            "can_withdraw": False,
            "current_balance": float(wallet.current_balance or 0),
            "available_to_withdraw": 0.0,
            "held_balance": held_balance,
            "total_earned": 0.0,
            "active_escrow_holds": len(held_rows),
        }

    raise HTTPException(403, "Wallet is only available to researchers and organization members")


def _describe_ledger_entry(db: Session, context: dict, entry: Ledger_Entry) -> str:
    if entry.reference_type == LedgerReferenceType.WITHDRAWAL:
        return "Withdrawal request"
    if entry.reference_type == LedgerReferenceType.BOUNTY_PAYOUT:
        return "Bounty payout credited"
    if entry.reference_type == LedgerReferenceType.DEPOSIT and context["owner_type"] == "ORGANIZATION":
        invoice = db.query(Invoice).filter(Invoice.invoice_id == uuid_to_bin(entry.reference_id)).first() if entry.reference_id else None
        if invoice:
            program = db.query(Program).filter(Program.program_id == invoice.program_id).first()
            if invoice.researcher_id:
                researcher = db.query(Researcher).filter(Researcher.researcher_id == invoice.researcher_id).first()
                researcher_user = db.query(User).filter(User.user_id == researcher.user_id).first() if researcher else None
                if program and researcher_user:
                    return f"Escrow hold funded for {program.title} with @{researcher_user.username}"
            if program:
                return f"Escrow hold funded for {program.title}"
        return "Escrow hold funded"
    if entry.reference_type == LedgerReferenceType.DEPOSIT:
        return "Wallet deposit"
    if entry.reference_type == LedgerReferenceType.PLATFORM_FEE:
        return "Platform fee"
    if entry.reference_type:
        return entry.reference_type.value.replace("_", " ").title()
    return entry.entry_type.value.title()


@router.get("")
def get_wallet(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    context = _resolve_wallet_context(current_user, db)
    wallet = context["wallet"]

    return {
        "wallet_id": bin_to_uuid(wallet.wallet_id),
        "owner_type": context["owner_type"],
        "owner_label": context["owner_label"],
        "can_withdraw": context["can_withdraw"],
        "balance": context["current_balance"],
        "current_balance": str(wallet.current_balance),
        "available_to_withdraw": context["available_to_withdraw"],
        "held_balance": context["held_balance"],
        "total_earned": context["total_earned"],
        "active_escrow_holds": context["active_escrow_holds"],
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
    context = _resolve_wallet_context(current_user, db)
    wallet = context["wallet"]

    query = db.query(Ledger_Entry).filter(
        Ledger_Entry.wallet_id == wallet.wallet_id
    ).order_by(Ledger_Entry.created_at.desc())

    total = query.count()
    entries = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [
            {
                "entry_id": bin_to_uuid(e.ledger_id),
                "ledger_id": bin_to_uuid(e.ledger_id),
                "entry_type": e.entry_type.value if e.entry_type else None,
                "amount": float(e.amount) if e.entry_type == LedgerEntryType.CREDIT else -float(e.amount),
                "reference_type": e.reference_type.value if e.reference_type else None,
                "reference_id": e.reference_id,
                "description": _describe_ledger_entry(db, context, e),
                "balance_after": float(e.balance_after),
                "running_balance": float(e.balance_after),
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
    if wallet.currency_code != DEFAULT_CURRENCY_CODE:
        raise HTTPException(400, "Wallet must be migrated to EGP before withdrawal")

    if body.amount <= 0:
        raise HTTPException(400, "Withdrawal amount must be positive")
    if float(wallet.current_balance) < body.amount:
        raise HTTPException(400, "Insufficient wallet balance")

    # Create withdrawal record first so we have its ID for the ledger reference
    account_details = _validate_egyptian_withdrawal_details(body.method, body.account_details)

    withdrawal = Withdrawal(
        withdrawal_id=generate_uuid_bin(),
        wallet_id=wallet.wallet_id,
        amount=body.amount,
        currency=wallet.currency_code,
        status=WithdrawalStatus.PENDING,
        method=body.method,
        account_details=account_details,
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
