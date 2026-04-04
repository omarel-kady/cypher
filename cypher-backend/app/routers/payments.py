from datetime import datetime, timezone, date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType, Researcher as ResearcherModel
from app.models.program import Program, Program_Reward_Config
from app.models.report import Vulnerability_Report, Bug, BugStatus
from app.models.finance import (
    Wallet, Ledger_Entry, Invoice, Payment, Bounty_Payout,
    InvoiceStatus, PaymentStatus, PaymentMethod, CardType, LedgerEntryType, LedgerReferenceType
)
from app.models.org import Organization_Member, Organization
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.config import settings
from app.models.application import Program_Researcher, ProgramResearcherStatus
from app.services.vpn_service import generate_vpn_credentials
from app.config import settings

router = APIRouter(prefix="/payments", tags=["Payments"])


class DownPaymentRequest(BaseModel):
    report_id: str
    payment_method: PaymentMethod = PaymentMethod.CREDIT_CARD
    card_type: Optional[CardType] = None
    due_date: Optional[date] = None


class FinalPaymentRequest(BaseModel):
    invoice_id: str


class HoldEscrowRequest(BaseModel):
    invoice_id: str
    payment_method: PaymentMethod = PaymentMethod.CREDIT_CARD
    card_type: Optional[CardType] = None


def _get_org(db: Session, user: User) -> Organization:
    m = db.query(Organization_Member).filter(
        Organization_Member.user_id == user.user_id,
        Organization_Member.is_active == True,
    ).first()
    if not m:
        raise HTTPException(400, "No active organization membership")
    org = db.query(Organization).filter(Organization.organization_id == m.organization_id).first()
    if not org:
        raise HTTPException(400, "Organization not found")
    return org


def _get_org_wallet(db: Session, org_id: bytes) -> Wallet:
    w = db.query(Wallet).filter(Wallet.organization_id == org_id, Wallet.is_active == True).first()
    if not w:
        raise HTTPException(400, "Organization wallet not found")
    return w


@router.get("/pending-escrows")
def get_pending_escrows(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only org members can view this")

    org = _get_org(db, current_user)
    
    # Get all draft invoices without a report ID
    invoices = db.query(Invoice).filter(
        Invoice.organization_id == org.organization_id,
        Invoice.status == InvoiceStatus.DRAFT,
        Invoice.report_id == None
    ).all()
    
    result = []
    for inv in invoices:
        # Check if there is a researcher waiting
        pr = db.query(Program_Researcher).filter(
            Program_Researcher.program_id == inv.program_id,
            Program_Researcher.status == ProgramResearcherStatus.PENDING_ESCROW
        ).first()
        
        if pr:
            program = db.query(Program).filter(Program.program_id == inv.program_id).first()
            user = db.query(User).filter(User.user_id == pr.researcher_id).first()
            result.append({
                "invoice_id": bin_to_uuid(inv.invoice_id),
                "program_id": bin_to_uuid(inv.program_id),
                "program_title": program.title,
                "amount": inv.total_bounty_amount,
                "researcher_username": user.username,
                "researcher_id": bin_to_uuid(user.user_id),
                "created_at": inv.issued_at
            })
            
    return result


@router.post("/down-payment", status_code=201)
def down_payment(
    body: DownPaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only org members can make payments")

    org = _get_org(db, current_user)
    report = db.query(Vulnerability_Report).filter(
        Vulnerability_Report.report_id == uuid_to_bin(body.report_id)
    ).first()
    if not report:
        raise HTTPException(404, "Report not found")

    # Validate org owns the program
    program = db.query(Program).filter(Program.program_id == report.program_id).first()
    if program.organization_id != org.organization_id:
        raise HTTPException(403, "Access denied")

    # Check if invoice already exists (prevent double-charging)
    existing = db.query(Invoice).filter(
        Invoice.report_id == report.report_id,
        Invoice.status.in_([InvoiceStatus.SENT, InvoiceStatus.PAID]),
    ).first()
    if existing:
        raise HTTPException(409, detail={
            "message": "An invoice already exists for this report",
            "invoice_id": bin_to_uuid(existing.invoice_id),
            "status": existing.status,
        })

    # Calculate amounts using the program's reward_config
    bugs = db.query(Bug).filter(Bug.report_id == report.report_id).all()
    accepted_bugs = [b for b in bugs if b.status == BugStatus.CONFIRMED]

    reward_config = db.query(Program_Reward_Config).filter(
        Program_Reward_Config.program_id == program.program_id
    ).first()

    # Down payment = 20% of estimated total bounty based on program reward config
    # Estimate = number of bugs × average tier midpoint × 20% down-payment rate
    DOWN_PAYMENT_RATE = 0.20
    if reward_config:
        tier_midpoints = []
        for lo, hi in [
            (float(reward_config.low_bounty_min), float(reward_config.low_bounty_max)),
            (float(reward_config.medium_bounty_min), float(reward_config.medium_bounty_max)),
            (float(reward_config.high_bounty_min), float(reward_config.high_bounty_max)),
            (float(reward_config.critical_bounty_min), float(reward_config.critical_bounty_max)),
        ]:
            if hi > 0:
                tier_midpoints.append((lo + hi) / 2)
        avg_bounty = sum(tier_midpoints) / len(tier_midpoints) if tier_midpoints else 50.0
    else:
        avg_bounty = 50.0  # conservative fallback when no reward config set

    down_amount = round(float(len(bugs)) * avg_bounty * DOWN_PAYMENT_RATE, 2)
    # Enforce a minimum of $10/bug so the invoice is never trivially zero
    min_down = float(len(bugs)) * 10.0
    if down_amount < min_down:
        down_amount = min_down

    invoice = Invoice(
        invoice_id=generate_uuid_bin(),
        organization_id=org.organization_id,
        program_id=report.program_id,
        report_id=report.report_id,
        total_bug_count=len(bugs),
        accepted_bug_count=len(accepted_bugs),
        total_bounty_amount=down_amount,
        researcher_bounty_amount=down_amount * (1 - settings.PLATFORM_FEE_PERCENT / 100),
        currency="USD",
        status=InvoiceStatus.SENT,
        issued_at=datetime.now(timezone.utc),
    )
    db.add(invoice)
    db.flush()

    payment = Payment(
        payment_id=generate_uuid_bin(),
        invoice_id=invoice.invoice_id,
        amount=down_amount,
        currency="USD",
        payment_method=body.payment_method,
        card_type=body.card_type,
        status=PaymentStatus.HELD,
        due_date=body.due_date,
    )
    db.add(payment)
    db.commit()

    write_audit(db, action="DOWN_PAYMENT_CREATED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="invoice", target_entity_id=bin_to_uuid(invoice.invoice_id),
                new_payload={"amount": str(down_amount)})
    db.commit()

    return {
        "message": "Down payment recorded. Full report details are now accessible.",
        "invoice_id": bin_to_uuid(invoice.invoice_id),
        "amount": down_amount,
        "status": "HELD",
    }


def _mock_bank_authorize_hold(amount: float, card_type: Optional[str]) -> bool:
    """Mock bank API for holding funds."""
    # Simulate rejecting anything > $5000 if not Visa (just an example of logic)
    print(f"BANK_API_CALL: Attempting to hold ${amount} on {card_type}")
    return True


@router.post("/hold-escrow", status_code=201)
def hold_escrow(
    body: HoldEscrowRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only org members can perform this action")

    org = _get_org(db, current_user)
    
    invoice = db.query(Invoice).filter(
        Invoice.invoice_id == uuid_to_bin(body.invoice_id),
        Invoice.organization_id == org.organization_id
    ).first()
    
    if not invoice:
        raise HTTPException(404, "Escrow invoice not found")
        
    if invoice.status != InvoiceStatus.DRAFT:
        raise HTTPException(400, "Invoice is not in a valid state for initial escrow")

    # Idempotency Check
    existing_payment = db.query(Payment).filter(
        Payment.invoice_id == invoice.invoice_id,
        Payment.status.in_([PaymentStatus.HELD, PaymentStatus.PENDING, PaymentStatus.COMPLETED]),
    ).first()
    
    if existing_payment:
        raise HTTPException(409, "A valid payment already exists for this escrow")

    # Find the researcher waiting in limbo
    pr = db.query(Program_Researcher).filter(
        Program_Researcher.program_id == invoice.program_id,
        Program_Researcher.status == ProgramResearcherStatus.PENDING_ESCROW
    ).first()

    if not pr:
        raise HTTPException(400, "No researcher found waiting for escrow funding on this program")

    try:
        # Atomic Transaction - All or Nothing
        
        # 1. Bank Handshake
        bank_success = _mock_bank_authorize_hold(float(invoice.total_bounty_amount), str(body.card_type))
        if not bank_success:
            raise HTTPException(400, "Invalid payment details or insufficient limits")
            
        bank_hold_ref = "HOLD-" + str(generate_uuid_bin().hex()[:8])

        # 2. Add Payment record
        payment = Payment(
            payment_id=generate_uuid_bin(),
            invoice_id=invoice.invoice_id,
            amount=invoice.total_bounty_amount,
            currency="USD",
            payment_method=body.payment_method,
            card_type=body.card_type,
            status=PaymentStatus.HELD,
            transaction_reference=bank_hold_ref,
        )
        db.add(payment)

        # 3. Update Invoice
        invoice.status = InvoiceStatus.SENT 

        # 4. Flip Limbo to ACTIVE and Generate VPN
        pr.status = ProgramResearcherStatus.ACTIVE
        creds = generate_vpn_credentials(
            bin_to_uuid(pr.researcher_id),
            bin_to_uuid(invoice.program_id),
        )
        pr.vpn_username = creds["vpn_username"]
        pr.assigned_ip_address = creds["assigned_ip_address"]

        db.commit()

    except Exception as e:
        db.rollback()
        raise e

    write_audit(db, action="ESCROW_FUNDS_HELD", user_id=bin_to_uuid(current_user.user_id),
                target_entity="invoice", target_entity_id=bin_to_uuid(invoice.invoice_id),
                new_payload={"amount": str(invoice.total_bounty_amount), "researcher": bin_to_uuid(pr.researcher_id)})
    db.commit()

    return {
        "message": "Bounty Pool Secured. Engagement Started.",
        "hold_reference": bank_hold_ref,
        "amount": invoice.total_bounty_amount,
    }


def _execute_bounty_payout(
    db: Session,
    report: "Vulnerability_Report",
    invoice: "Invoice",
    researcher: "ResearcherModel",
) -> float:
    """Credit the researcher wallet for all confirmed bugs in a report. Returns total payout."""
    confirmed_bugs = db.query(Bug).filter(
        Bug.report_id == report.report_id, Bug.status == BugStatus.CONFIRMED
    ).all()

    if not confirmed_bugs:
        return 0.0

    researcher_wallet = db.query(Wallet).filter(
        Wallet.user_id == researcher.user_id, Wallet.is_active == True
    ).first()
    if not researcher_wallet:
        return 0.0

    program = db.query(Program).filter(Program.program_id == invoice.program_id).first()
    reward_config = db.query(Program_Reward_Config).filter(
        Program_Reward_Config.program_id == invoice.program_id
    ).first() if program else None

    def _bounty_for_cvss(cvss: float) -> float:
        if reward_config:
            if cvss >= 9.0:
                lo, hi = float(reward_config.critical_bounty_min), float(reward_config.critical_bounty_max)
            elif cvss >= 7.0:
                lo, hi = float(reward_config.high_bounty_min), float(reward_config.high_bounty_max)
            elif cvss >= 4.0:
                lo, hi = float(reward_config.medium_bounty_min), float(reward_config.medium_bounty_max)
            else:
                lo, hi = float(reward_config.low_bounty_min), float(reward_config.low_bounty_max)
            return round(lo + (hi - lo) * 0.75, 2)
        if cvss >= 9.0: return 1000.0
        elif cvss >= 7.0: return 500.0
        elif cvss >= 4.0: return 200.0
        return 100.0

    total_payout = 0.0
    payouts = []
    for bug in confirmed_bugs:
        cvss = float(bug.final_cvss_score or 5.0)
        amount = _bounty_for_cvss(cvss)
        researcher_amount = round(amount * (1 - settings.PLATFORM_FEE_PERCENT / 100), 2)
        platform_fee = round(amount * (settings.PLATFORM_FEE_PERCENT / 100), 2)
        payout = Bounty_Payout(
            payout_id=generate_uuid_bin(),
            bug_id=bug.bug_id,
            invoice_id=invoice.invoice_id,
            researcher_id=report.researcher_id,
            researcher_amount=researcher_amount,
            platform_fee=platform_fee,
            currency="USD",
        )
        db.add(payout)
        total_payout += researcher_amount
        payouts.append(payout)

    invoice.accepted_bug_count = len(confirmed_bugs)
    invoice.total_bounty_amount = sum(float(p.researcher_amount) + float(p.platform_fee) for p in payouts)
    invoice.researcher_bounty_amount = total_payout
    invoice.status = InvoiceStatus.PAID
    invoice.paid_at = datetime.now(timezone.utc)

    new_balance = float(researcher_wallet.current_balance) + total_payout
    entry = Ledger_Entry(
        ledger_id=generate_uuid_bin(),
        wallet_id=researcher_wallet.wallet_id,
        entry_type=LedgerEntryType.CREDIT,
        amount=total_payout,
        reference_type=LedgerReferenceType.BOUNTY_PAYOUT,
        reference_id=bin_to_uuid(invoice.invoice_id),
        balance_after=new_balance,
    )
    db.add(entry)
    researcher_wallet.current_balance = new_balance
    researcher_wallet.last_updated_at = datetime.now(timezone.utc)
    researcher.total_earnings = str(float(researcher.total_earnings or 0) + total_payout)

    return total_payout


@router.post("/final-payment")
def final_payment(
    body: FinalPaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only org members can make payments")

    org = _get_org(db, current_user)
    invoice = db.query(Invoice).filter(Invoice.invoice_id == uuid_to_bin(body.invoice_id)).first()
    if not invoice or invoice.organization_id != org.organization_id:
        raise HTTPException(404, "Invoice not found")
    if invoice.status == InvoiceStatus.PAID:
        raise HTTPException(400, "Invoice already paid")

    report = db.query(Vulnerability_Report).filter(Vulnerability_Report.report_id == invoice.report_id).first()

    researcher = db.query(ResearcherModel).filter(
        ResearcherModel.researcher_id == report.researcher_id
    ).first()
    if not researcher:
        raise HTTPException(500, "Researcher profile not found — cannot process payout")

    total_payout = _execute_bounty_payout(db, report, invoice, researcher)
    if total_payout == 0.0:
        raise HTTPException(400, "No confirmed bugs to pay bounty for")

    db.commit()

    write_audit(db, action="FINAL_PAYMENT_COMPLETED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="invoice", target_entity_id=body.invoice_id,
                new_payload={"total_payout": str(total_payout)})
    db.commit()

    return {
        "message": "Final payment processed and bounties credited to researcher wallet",
        "total_researcher_payout": total_payout,
    }


@router.get("/invoices/{invoice_id}")
def get_invoice(
    invoice_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    invoice = db.query(Invoice).filter(Invoice.invoice_id == uuid_to_bin(invoice_id)).first()
    if not invoice:
        raise HTTPException(404, "Invoice not found")

    if current_user.user_type not in [UserType.ADMIN]:
        org = _get_org(db, current_user)
        if invoice.organization_id != org.organization_id:
            raise HTTPException(403, "Access denied")

    return {
        "invoice_id": invoice_id,
        "organization_id": bin_to_uuid(invoice.organization_id),
        "program_id": bin_to_uuid(invoice.program_id),
        "report_id": bin_to_uuid(invoice.report_id),
        "total_bug_count": invoice.total_bug_count,
        "accepted_bug_count": invoice.accepted_bug_count,
        "total_bounty_amount": str(invoice.total_bounty_amount),
        "researcher_bounty_amount": str(invoice.researcher_bounty_amount),
        "currency": invoice.currency,
        "status": invoice.status,
        "issued_at": invoice.issued_at,
        "paid_at": invoice.paid_at,
    }
