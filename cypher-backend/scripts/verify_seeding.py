import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from app.database import SessionLocal
from app.models.org import Organization
from app.models.program import Program
from app.models.report import Vulnerability_Report
from app.models.finance import Wallet, Ledger_Entry, Invoice, InvoiceStatus
from app.models.application import Program_Researcher
from app.models.user import User

def verify():
    with SessionLocal() as session:
        org = session.query(Organization).filter(Organization.name == "Blabn").first()
        if not org:
            print("Org Blabn not found!")
            return
        
        program_ids = [p.program_id for p in session.query(Program).filter(Program.organization_id == org.organization_id).all()]
        prog_count = len(program_ids)
        
        rep_count = session.query(Vulnerability_Report).filter(Vulnerability_Report.program_id.in_(program_ids)).count()
        
        wallet = session.query(Wallet).filter(Wallet.organization_id == org.organization_id).first()
        ledger_count = session.query(Ledger_Entry).filter(Ledger_Entry.wallet_id == wallet.wallet_id).count() if wallet else 0
        
        total_payouts = session.query(func.sum(Invoice.total_bounty_amount)).filter(
            Invoice.program_id.in_(program_ids),
            Invoice.status == InvoiceStatus.PAID
        ).scalar() or 0
        
        researcher_count = session.query(Program_Researcher).filter(Program_Researcher.program_id.in_(program_ids)).count()
        
        tester = session.query(User).filter(User.email == "cypherplatfrom@gmail.com").first()
        
        print(f"Verification Results for Blabn:")
        print(f"- Programs: {prog_count}")
        print(f"- Reports: {rep_count}")
        print(f"- Wallet Balance: {wallet.current_balance if wallet else 'N/A'}")
        print(f"- Total Payouts: ${total_payouts}")
        print(f"- Active Researchers: {researcher_count}")
        print(f"- Researcher 'cypherplatfrom@gmail.com' exists: {tester is not None}")

if __name__ == "__main__":
    from sqlalchemy import func
    verify()
