"""
Payments router: Stripe checkout deposit, bounty award, webhook.
"""
import uuid
import stripe
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional

from database import get_db
from models.payment import Invoice, Payment
from models.wallet import Wallet, LedgerEntry
from models.organization import Organization
from models.bug import Bug
from models.bounty import BountyPayout
from models.researcher import Researcher
from models.user import User
from middleware.deps import get_current_user, require_role, write_audit_log
from services.ws_manager import manager
from config import get_settings

settings = get_settings()
router = APIRouter(prefix="/payments", tags=["Payments"])


class DepositRequest(BaseModel):
    organization_id: str
    program_id: Optional[str] = None
    amount: float
    currency: str = "USD"


class BountyAwardRequest(BaseModel):
    bug_id: str
    researcher_id: str
    amount: float
    invoice_id: str


@router.post("/deposit")
async def create_deposit(
    body: DepositRequest,
    current_user: User = Depends(require_role("Organization", "Admin")),
    db: AsyncSession = Depends(get_db),
):
    """Create a Stripe Checkout Session for organization deposit."""
    if not settings.stripe_secret_key or settings.stripe_secret_key.startswith("sk_test_..."):
        # Simulation mode
        invoice = Invoice(
            organization_id=uuid.UUID(body.organization_id).bytes,
            program_id=uuid.UUID(body.program_id).bytes if body.program_id else None,
            currency_code=body.currency,
            status="PAID",
            paid_at=datetime.utcnow(),
        )
        db.add(invoice)
        await db.flush()
        payment = Payment(
            invoice_id=invoice.invoice_id,
            amount=body.amount,
            currency_code=body.currency,
            payment_method="SIMULATED",
            status="COMPLETED",
            transaction_reference=f"SIM-{uuid.uuid4().hex[:12].upper()}",
        )
        db.add(payment)

        # Credit org wallet
        wallet_res = await db.execute(
            select(Wallet).where(Wallet.organization_id == uuid.UUID(body.organization_id).bytes)
        )
        wallet = wallet_res.scalar_one_or_none()
        if wallet:
            db.add(LedgerEntry(
                wallet_id=wallet.wallet_id,
                transaction_type="CREDIT",
                amount=body.amount,
                currency_code=body.currency,
                reference_type="INVOICE_PAYMENT",
                reference_id=invoice.invoice_id,
                description=f"Deposit for program",
            ))
        await write_audit_log(db, current_user, "INVOICE_PAID", "invoice", invoice.invoice_id)
        return {"mode": "simulated", "invoice_id": str(uuid.UUID(bytes=invoice.invoice_id)), "status": "paid"}

    # Real Stripe integration
    stripe.api_key = settings.stripe_secret_key
    try:
        session = stripe.checkout.Session.create(
            payment_method_types=["card"],
            line_items=[{
                "price_data": {
                    "currency": body.currency.lower(),
                    "product_data": {"name": "Cypher Platform Deposit"},
                    "unit_amount": int(body.amount * 100),
                },
                "quantity": 1,
            }],
            mode="payment",
            success_url=f"{settings.frontend_url}/org/payments?success=1",
            cancel_url=f"{settings.frontend_url}/org/payments?cancelled=1",
            metadata={"organization_id": body.organization_id, "program_id": body.program_id or ""},
        )
        return {"checkout_url": session.url, "session_id": session.id}
    except stripe.error.StripeError as e:
        raise HTTPException(400, str(e))


@router.post("/stripe/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: str = Header(None),
    db: AsyncSession = Depends(get_db),
):
    if not settings.stripe_webhook_secret:
        raise HTTPException(400, "Webhook not configured")
    payload = await request.body()
    try:
        event = stripe.Webhook.construct_event(
            payload, stripe_signature, settings.stripe_webhook_secret
        )
    except Exception as e:
        raise HTTPException(400, str(e))

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        org_id = session["metadata"].get("organization_id")
        amount = session["amount_total"] / 100
        # Create invoice + payment records (abbreviated)
        if org_id:
            invoice = Invoice(
                organization_id=uuid.UUID(org_id).bytes,
                currency_code="USD",
                status="PAID",
                paid_at=datetime.utcnow(),
            )
            db.add(invoice)
            await db.flush()
            db.add(Payment(
                invoice_id=invoice.invoice_id,
                amount=amount,
                payment_method="STRIPE",
                status="COMPLETED",
                transaction_reference=session.get("id"),
            ))
    return {"received": True}


@router.post("/award-bounty", status_code=201)
async def award_bounty(
    body: BountyAwardRequest,
    current_user: User = Depends(require_role("Organization", "Admin")),
    db: AsyncSession = Depends(get_db),
):
    bug_id = uuid.UUID(body.bug_id).bytes
    researcher_id = uuid.UUID(body.researcher_id).bytes
    invoice_id = uuid.UUID(body.invoice_id).bytes
    platform_fee = round(body.amount * 0.1, 2)

    payout = BountyPayout(
        invoice_id=invoice_id,
        bug_id=bug_id,
        researcher_id=researcher_id,
        bounty_amount=body.amount,
        platform_fee=platform_fee,
    )
    db.add(payout)
    await db.flush()

    # Credit researcher wallet
    res_res = await db.execute(select(Researcher).where(Researcher.researcher_id == researcher_id))
    researcher = res_res.scalar_one_or_none()
    if researcher:
        wallet_res = await db.execute(select(Wallet).where(Wallet.user_id == researcher.user_id))
        wallet = wallet_res.scalar_one_or_none()
        if wallet:
            db.add(LedgerEntry(
                wallet_id=wallet.wallet_id,
                transaction_type="CREDIT",
                amount=body.amount - platform_fee,
                currency_code="USD",
                reference_type="BOUNTY_PAYOUT",
                reference_id=payout.payout_id,
                description=f"Bounty awarded",
            ))
        # Notify researcher
        uid = str(uuid.UUID(bytes=researcher.user_id))
        await manager.send_to_user(uid, {
            "type": "BOUNTY_AWARDED",
            "amount": body.amount,
            "payout_id": str(uuid.UUID(bytes=payout.payout_id)),
        })

    await write_audit_log(db, current_user, "PAYOUT_ISSUED", "bounty_payout", payout.payout_id)
    return {"payout_id": str(uuid.UUID(bytes=payout.payout_id)), "message": "Bounty awarded"}
