from datetime import datetime, timezone, date
from typing import Optional
import re
import secrets
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserType, Researcher as ResearcherModel
from app.models.program import Program
from app.models.report import Vulnerability_Report, Bug, BugStatus, ReportStatus
from app.models.finance import (
    Wallet, Ledger_Entry, Invoice, Payment, Bounty_Payout,
    InvoiceStatus, PaymentStatus, PaymentMethod, CardType, LedgerEntryType, LedgerReferenceType
)
from app.models.org import Organization_Member, Organization
from app.utils.uuid_helpers import generate_uuid_bin, uuid_to_bin, bin_to_uuid
from app.utils.audit import write_audit
from app.config import settings
from app.models.application import Program_Researcher, ProgramResearcherStatus
from app.models.vpn import VPNMode, VPNProvisioningStatus, VPN_ProvisioningRequest
from app.services.bounty_payout import (
    get_invoice_payment,
    get_latest_report_invoice,
    prepare_report_bounty_invoice,
    release_report_bounty_payout,
)
from app.services.vpn_service import generate_totp_secret, generate_vpn_credentials
from app.tasks.email_tasks import send_vpn_ready_email
from app.constants.currency import DEFAULT_CURRENCY_CODE, format_money

router = APIRouter(prefix="/payments", tags=["Payments"])


def _researcher_alias(researcher_id) -> str:
    rid = str(researcher_id).replace("-", "")
    num = int(rid[:6], 16) % 9000 + 1000
    return f"Hacker #{num}"


class DownPaymentRequest(BaseModel):
    report_id: str
    payment_method: PaymentMethod = PaymentMethod.CREDIT_CARD
    card_type: Optional[CardType] = None
    cardholder_name: Optional[str] = None
    card_number: Optional[str] = None
    expiry_month: Optional[int] = None
    expiry_year: Optional[int] = None
    cvv: Optional[str] = None
    gateway_reference: Optional[str] = None
    bank_name: Optional[str] = None
    bank_reference: Optional[str] = None
    due_date: Optional[date] = None


class EgyptianPaymentDetails(BaseModel):
    payment_method: PaymentMethod = PaymentMethod.CREDIT_CARD
    card_type: Optional[CardType] = None
    cardholder_name: Optional[str] = None
    card_number: Optional[str] = None
    expiry_month: Optional[int] = None
    expiry_year: Optional[int] = None
    cvv: Optional[str] = None
    gateway_reference: Optional[str] = None
    bank_name: Optional[str] = None
    bank_reference: Optional[str] = None


class FinalPaymentRequest(BaseModel):
    invoice_id: str


class HoldEscrowRequest(BaseModel):
    invoice_id: str
    payment_method: PaymentMethod = PaymentMethod.CREDIT_CARD
    card_type: Optional[CardType] = None
    cardholder_name: Optional[str] = None
    card_number: Optional[str] = None
    expiry_month: Optional[int] = None
    expiry_year: Optional[int] = None
    cvv: Optional[str] = None
    gateway_reference: Optional[str] = None
    bank_name: Optional[str] = None
    bank_reference: Optional[str] = None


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
    
    pending_prs = db.query(Program_Researcher).join(
        Program,
        Program.program_id == Program_Researcher.program_id,
    ).filter(
        Program.organization_id == org.organization_id,
        Program_Researcher.status == ProgramResearcherStatus.PENDING_ESCROW,
    ).all()

    result = []
    pending_prs.sort(
        key=lambda row: (row.nda_signed_at or row.joined_at or datetime.min).replace(tzinfo=None),
        reverse=True,
    )

    for pr in pending_prs:
        invoice = db.query(Invoice).filter(
            Invoice.organization_id == org.organization_id,
            Invoice.program_id == pr.program_id,
            Invoice.researcher_id == pr.researcher_id,
            Invoice.status == InvoiceStatus.DRAFT,
            Invoice.report_id == None,
        ).order_by(Invoice.issued_at.desc()).first()
        if not invoice:
            continue

        researcher = db.query(ResearcherModel).filter(
            ResearcherModel.researcher_id == pr.researcher_id,
        ).first()
        if not researcher:
            continue

        user = db.query(User).filter(User.user_id == researcher.user_id).first()
        program = db.query(Program).filter(Program.program_id == pr.program_id).first()
        if not user or not program:
            continue

        result.append({
            "invoice_id": bin_to_uuid(invoice.invoice_id),
            "program_id": bin_to_uuid(pr.program_id),
            "program_title": program.title,
            "amount": invoice.total_bounty_amount,
            "researcher_alias": _researcher_alias(pr.researcher_id),
            "identity_revealed": False,
            "created_at": invoice.issued_at,
        })

    return result


@router.get("/report-invoices")
def get_report_invoices(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.user_type != UserType.ORG_MEMBER:
        raise HTTPException(403, "Only org members can view this")

    org = _get_org(db, current_user)
    invoices = db.query(Invoice).filter(
        Invoice.organization_id == org.organization_id,
        Invoice.report_id != None,
    ).order_by(Invoice.issued_at.desc()).all()

    latest_by_report: dict[bytes, Invoice] = {}
    for invoice in invoices:
        if invoice.report_id and invoice.report_id not in latest_by_report:
            latest_by_report[invoice.report_id] = invoice

    result = []
    for invoice in latest_by_report.values():
        report = db.query(Vulnerability_Report).filter(
            Vulnerability_Report.report_id == invoice.report_id
        ).first()
        program = db.query(Program).filter(Program.program_id == invoice.program_id).first()
        payment = get_invoice_payment(db, invoice)
        if not report or not program:
            continue

        result.append({
            "invoice_id": bin_to_uuid(invoice.invoice_id),
            "report_id": bin_to_uuid(report.report_id),
            "report_title": report.title,
            "report_status": report.status,
            "program_id": bin_to_uuid(program.program_id),
            "program_title": program.title,
            "amount": invoice.total_bounty_amount,
            "currency": invoice.currency,
            "status": invoice.status,
            "payment_status": payment.status if payment else None,
            "accepted_bug_count": invoice.accepted_bug_count,
            "total_bug_count": invoice.total_bug_count,
            "issued_at": invoice.issued_at,
            "paid_at": invoice.paid_at,
            "is_payable": invoice.status == InvoiceStatus.DRAFT,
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

    if report.status != ReportStatus.ACCEPTED:
        raise HTTPException(409, "Report must be accepted before payment can unlock full details")

    _validate_egyptian_payment_details(_payment_details_from_down_payment(body))

    prepared = prepare_report_bounty_invoice(db, report)
    invoice = prepared.invoice
    if not invoice:
        raise HTTPException(400, "No accepted bugs are available for payment")

    existing_payment = get_invoice_payment(db, invoice)
    if existing_payment and existing_payment.status in [PaymentStatus.HELD, PaymentStatus.COMPLETED]:
        raise HTTPException(409, detail={
            "message": "This invoice has already been funded",
            "invoice_id": bin_to_uuid(invoice.invoice_id),
            "status": existing_payment.status,
        })

    invoice.status = InvoiceStatus.SENT

    payment = Payment(
        payment_id=generate_uuid_bin(),
        invoice_id=invoice.invoice_id,
        amount=invoice.total_bounty_amount,
        currency=DEFAULT_CURRENCY_CODE,
        payment_method=body.payment_method,
        card_type=body.card_type,
        status=PaymentStatus.HELD,
        due_date=body.due_date,
    )
    db.add(payment)
    db.commit()

    write_audit(db, action="DOWN_PAYMENT_CREATED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="invoice", target_entity_id=bin_to_uuid(invoice.invoice_id),
                new_payload={"amount": str(invoice.total_bounty_amount)})
    db.commit()

    return {
        "message": "Invoice funded. Full report details are now accessible, but the researcher has not been paid yet.",
        "invoice_id": bin_to_uuid(invoice.invoice_id),
        "amount": invoice.total_bounty_amount,
        "currency": DEFAULT_CURRENCY_CODE,
        "legal_currency_notice": "All Cypher invoices, fees, rewards, escrow holds, receipts, and withdrawals are legally denominated and settled exclusively in Egyptian Pounds (EGP).",
        "status": "HELD",
    }


def _digits_only(value: Optional[str]) -> str:
    return "".join(ch for ch in (value or "") if ch.isdigit())


def _is_luhn_valid(card_number: str) -> bool:
    total = 0
    reverse_digits = card_number[::-1]
    for index, digit_char in enumerate(reverse_digits):
        digit = int(digit_char)
        if index % 2 == 1:
            digit *= 2
            if digit > 9:
                digit -= 9
        total += digit
    return total % 10 == 0


def _infer_card_type(card_number: str) -> Optional[CardType]:
    if re.match(r"^4\d{12}(\d{3})?$", card_number):
        return CardType.VISA
    if re.match(r"^(5[1-5]\d{14}|2(2[2-9]\d{12}|[3-6]\d{13}|7[01]\d{12}|720\d{12}))$", card_number):
        return CardType.MASTERCARD
    return None


def _validate_card_fields(body: EgyptianPaymentDetails, *, require_global_network: bool) -> str:
    if not all([body.cardholder_name, body.card_number, body.expiry_month, body.expiry_year, body.cvv]):
        raise HTTPException(400, "Cardholder name, number, expiry, and CVV are required")
    if not body.bank_name or not body.bank_name.strip():
        raise HTTPException(400, "Issuing bank name is required")

    card_number = _digits_only(body.card_number)
    cvv = _digits_only(body.cvv)
    if len(card_number) < 13 or len(card_number) > 19:
        raise HTTPException(400, "Card number is invalid")
    if not _is_luhn_valid(card_number):
        raise HTTPException(400, "Card number failed validation")

    inferred_card_type = _infer_card_type(card_number)
    if require_global_network:
        if inferred_card_type != CardType.VISA:
            raise HTTPException(400, "Only Visa cards are supported for card escrow funding")
        if body.card_type and body.card_type != CardType.VISA:
            raise HTTPException(400, "Only Visa cards are supported for card escrow funding")
        body.card_type = CardType.VISA

    current_utc = datetime.now(timezone.utc)
    expiry_month = int(body.expiry_month)
    expiry_year = int(body.expiry_year)
    if expiry_year < 100:
        expiry_year += 2000
    if expiry_month < 1 or expiry_month > 12:
        raise HTTPException(400, "Expiry month is invalid")
    if (expiry_year, expiry_month) < (current_utc.year, current_utc.month):
        raise HTTPException(400, "Card has expired")
    if len(cvv) not in [3, 4]:
        raise HTTPException(400, "CVV is invalid")

    body.card_number = card_number
    body.cvv = cvv
    body.expiry_year = expiry_year
    return f"VISA {body.bank_name.strip().upper()} ****{card_number[-4:]}"


def _validate_egyptian_payment_details(body: EgyptianPaymentDetails) -> str:
    if body.payment_method == PaymentMethod.CREDIT_CARD:
        return _validate_card_fields(body, require_global_network=True)
    raise HTTPException(400, "Only Visa credit cards are supported for payments")


def _payment_details_from_down_payment(body: DownPaymentRequest) -> EgyptianPaymentDetails:
    return EgyptianPaymentDetails(
        payment_method=body.payment_method,
        card_type=body.card_type,
        cardholder_name=body.cardholder_name,
        card_number=body.card_number,
        expiry_month=body.expiry_month,
        expiry_year=body.expiry_year,
        cvv=body.cvv,
        gateway_reference=body.gateway_reference,
        bank_name=body.bank_name,
        bank_reference=body.bank_reference,
    )


def _notify_researcher_escrow_funded(email: str, program_title: str, amount: float) -> None:
    try:
        from app.services.email_service import send_email
        formatted_amount = format_money(amount)
        send_email(
            to=email,
            subject=f"Escrow Funded: {program_title}",
            body=(
                f"Your engagement for '{program_title}' has been funded successfully.\n\n"
                f"The organization has locked {formatted_amount} into escrow for your work.\n"
                f"You can now continue inside the Cypher platform and start testing."
            ),
        )
    except Exception:
        pass


def _mock_bank_authorize_hold(amount: float, payment_method: PaymentMethod, instrument_hint: str) -> bool:
    """Mock bank API for holding funds."""
    print(f"BANK_API_CALL: Attempting to hold {format_money(amount)} via {payment_method.value} on {instrument_hint}")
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
        Program_Researcher.researcher_id == invoice.researcher_id,
        Program_Researcher.status == ProgramResearcherStatus.PENDING_ESCROW
    ).first()

    if not pr:
        raise HTTPException(400, "No researcher found waiting for escrow funding for this invoice")

    program = db.query(Program).filter(Program.program_id == invoice.program_id).first()
    researcher = db.query(ResearcherModel).filter(
        ResearcherModel.researcher_id == invoice.researcher_id
    ).first()
    researcher_user = db.query(User).filter(
        User.user_id == researcher.user_id
    ).first() if researcher else None

    try:
        # Atomic Transaction - All or Nothing
        instrument_hint = _validate_egyptian_payment_details(body)
        org_wallet = _get_org_wallet(db, org.organization_id)
        
        # 1. Bank Handshake
        bank_success = _mock_bank_authorize_hold(float(invoice.total_bounty_amount), body.payment_method, instrument_hint)
        if not bank_success:
            raise HTTPException(400, "Invalid payment details or insufficient limits")
            
        bank_hold_ref = f"HOLD-{generate_uuid_bin()[:8]}"

        # 2. Add Payment record
        payment = Payment(
            payment_id=generate_uuid_bin(),
            invoice_id=invoice.invoice_id,
            amount=invoice.total_bounty_amount,
            currency=DEFAULT_CURRENCY_CODE,
            payment_method=body.payment_method,
            card_type=body.card_type,
            status=PaymentStatus.HELD,
            transaction_reference=bank_hold_ref,
        )
        db.add(payment)

        # 3. Update Invoice
        invoice.status = InvoiceStatus.SENT 
        duplicate_invoices = db.query(Invoice).filter(
            Invoice.organization_id == org.organization_id,
            Invoice.program_id == invoice.program_id,
            Invoice.researcher_id == invoice.researcher_id,
            Invoice.report_id == None,
            Invoice.status == InvoiceStatus.DRAFT,
            Invoice.invoice_id != invoice.invoice_id,
        ).all()
        for duplicate in duplicate_invoices:
            duplicate.status = InvoiceStatus.CANCELLED

        # 4. Credit the organization wallet with the funds now held in escrow
        new_balance = float(org_wallet.current_balance or 0) + float(invoice.total_bounty_amount)
        wallet_entry = Ledger_Entry(
            ledger_id=generate_uuid_bin(),
            wallet_id=org_wallet.wallet_id,
            entry_type=LedgerEntryType.CREDIT,
            amount=invoice.total_bounty_amount,
            reference_type=LedgerReferenceType.DEPOSIT,
            reference_id=bin_to_uuid(invoice.invoice_id),
            balance_after=new_balance,
        )
        db.add(wallet_entry)
        org_wallet.current_balance = new_balance
        org_wallet.last_updated_at = datetime.now(timezone.utc)

        # 5. Flip Limbo to ACTIVE and Reveal Identity
        pr.status = ProgramResearcherStatus.ACTIVE
        pr.identity_revealed = True
        
        # Notify org with researcher's real identity now that funds are held
        if researcher_user and program:
            from app.tasks.email_tasks import send_identity_reveal_notification
            send_identity_reveal_notification.delay(
                org_email=org.email if hasattr(org, 'email') else current_user.email,
                program_title=program.title,
                researcher_name=getattr(researcher_user, "full_name", "Researcher"),
                researcher_email=researcher_user.email,
            )

        active_vpn_request = db.query(VPN_ProvisioningRequest).filter(
            VPN_ProvisioningRequest.program_id == invoice.program_id,
            VPN_ProvisioningRequest.provisioning_status == VPNProvisioningStatus.ACTIVE,
        ).first()
        if program and program.vpn_mode == VPNMode.CYPHER_MANAGED and active_vpn_request:
            used_ips = [
                row.assigned_ip_address
                for row in db.query(Program_Researcher).all()
                if row.assigned_ip_address
            ]
            creds = generate_vpn_credentials(
                bin_to_uuid(pr.researcher_id),
                bin_to_uuid(invoice.program_id),
                used_ips,
            )
            pr.vpn_username = creds["vpn_username"]
            pr.assigned_ip_address = creds["assigned_ip_address"]
            pr.vpn_password = secrets.token_urlsafe(16)
            pr.testing_totp_secret = generate_totp_secret()
            pr.mfa_confirmed = False

        db.commit()

    except Exception as e:
        db.rollback()
        raise e

    write_audit(db, action="ESCROW_FUNDS_HELD", user_id=bin_to_uuid(current_user.user_id),
                target_entity="invoice", target_entity_id=bin_to_uuid(invoice.invoice_id),
                new_payload={"amount": str(invoice.total_bounty_amount), "researcher": bin_to_uuid(pr.researcher_id)})
    db.commit()

    if researcher_user and program:
        _notify_researcher_escrow_funded(
            email=researcher_user.email,
            program_title=program.title,
            amount=float(invoice.total_bounty_amount),
        )

    # G1 — notify researcher that VPN credentials are now ready (async via Celery)
    if researcher_user and program and pr.vpn_username:
        send_vpn_ready_email.delay(
            researcher_email=researcher_user.email,
            researcher_name=getattr(researcher_user, "full_name", None) or researcher_user.email,
            program_title=program.title,
            vpn_username=pr.vpn_username,
            dashboard_url=f"{settings.FRONTEND_URL}/researcher/testing",
        )

    return {
        "message": "Bounty Pool Secured. Engagement Started.",
        "hold_reference": bank_hold_ref,
        "amount": invoice.total_bounty_amount,
        "currency": DEFAULT_CURRENCY_CODE,
        "legal_currency_notice": "All Cypher invoices, fees, rewards, escrow holds, receipts, and withdrawals are legally denominated and settled exclusively in Egyptian Pounds (EGP).",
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
        if cvss >= 9.0: return 50000.0
        elif cvss >= 7.0: return 25000.0
        elif cvss >= 4.0: return 10000.0
        return 5000.0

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
            currency=DEFAULT_CURRENCY_CODE,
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
    report = db.query(Vulnerability_Report).filter(Vulnerability_Report.report_id == invoice.report_id).first()
    if not report:
        raise HTTPException(404, "Report not found for invoice")

    researcher = db.query(ResearcherModel).filter(
        ResearcherModel.researcher_id == report.researcher_id
    ).first()
    if not researcher:
        raise HTTPException(500, "Researcher profile not found — cannot process payout")

    try:
        payout = release_report_bounty_payout(db, report, invoice=invoice)
    except ValueError as exc:
        raise HTTPException(409, str(exc)) from exc
    if payout.total_researcher_payout == 0:
        raise HTTPException(400, "No confirmed bugs to pay bounty for")

    db.commit()

    write_audit(db, action="FINAL_PAYMENT_COMPLETED", user_id=bin_to_uuid(current_user.user_id),
                target_entity="invoice", target_entity_id=body.invoice_id,
                new_payload={
                    "total_payout": str(payout.total_researcher_payout),
                    "created_payout_count": payout.created_payout_count,
                })
    db.commit()

    return {
        "message": "Final payment processed and bounty released to researcher wallet",
        "total_researcher_payout": str(payout.total_researcher_payout),
        "created_payout_count": payout.created_payout_count,
        "currency": DEFAULT_CURRENCY_CODE,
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

    program = db.query(Program).filter(Program.program_id == invoice.program_id).first()
    researcher = None
    researcher_user = None
    pr = None
    if invoice.researcher_id:
        researcher = db.query(ResearcherModel).filter(
            ResearcherModel.researcher_id == invoice.researcher_id
        ).first()
        if researcher:
            researcher_user = db.query(User).filter(User.user_id == researcher.user_id).first()
        pr = db.query(Program_Researcher).filter(
            Program_Researcher.program_id == invoice.program_id,
            Program_Researcher.researcher_id == invoice.researcher_id,
        ).first()

    identity_revealed = bool(pr and pr.identity_revealed)

    payment_type = "REPORT_BOUNTY" if invoice.report_id else "ENGAGEMENT_ESCROW"
    payment_title = program.title if program else "Invoice"

    return {
        "invoice_id": invoice_id,
        "organization_id": bin_to_uuid(invoice.organization_id),
        "program_id": bin_to_uuid(invoice.program_id),
        "researcher_id": bin_to_uuid(invoice.researcher_id) if identity_revealed else None,
        "report_id": bin_to_uuid(invoice.report_id),
        "payment_type": payment_type,
        "payment_title": payment_title,
        "amount_due": str(invoice.total_bounty_amount),
        "program_title": program.title if program else None,
        "researcher_alias": _researcher_alias(invoice.researcher_id) if invoice.researcher_id else None,
        "researcher_username": getattr(researcher_user, "username", None) if identity_revealed else None,
        "identity_revealed": identity_revealed,
        "total_bug_count": invoice.total_bug_count,
        "accepted_bug_count": invoice.accepted_bug_count,
        "total_bounty_amount": str(invoice.total_bounty_amount),
        "researcher_bounty_amount": str(invoice.researcher_bounty_amount),
        "currency": invoice.currency,
        "legal_currency_notice": "All Cypher invoices, fees, rewards, escrow holds, receipts, and withdrawals are legally denominated and settled exclusively in Egyptian Pounds (EGP).",
        "status": invoice.status,
        "issued_at": invoice.issued_at,
        "paid_at": invoice.paid_at,
    }
