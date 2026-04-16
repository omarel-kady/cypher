# Import all models to ensure they are registered with SQLAlchemy metadata
from app.models.user import User, Researcher, Staff, Admin
from app.models.org import Organization, Organization_Member, Org_Invitation
from app.models.program import Program, Program_Setting, Program_Reward_Config, Scope
from app.models.application import Application, Program_Researcher
from app.models.report import Vulnerability_Report, Bug, Attachment, Report_Comment
from app.models.triage import Triage, Triage_Team, Internal_Team, Similar_Bug
from app.models.finance import Wallet, Ledger_Entry, Invoice, Payment, Bounty_Payout
from app.models.withdrawal import Currency, Withdrawal
from app.models.review import Review, Dispute
from app.models.verification import Verification_Document
from app.models.meta import Audit_Log, Rate_Limit, Abuse_Score
from app.models.kyc import KYCVerificationReport
from app.models.notification import Notification

__all__ = [
    "User", "Researcher", "Staff", "Admin",
    "Organization", "Organization_Member", "Org_Invitation",
    "Program", "Program_Setting", "Program_Reward_Config", "Scope",
    "Application", "Program_Researcher",
    "Vulnerability_Report", "Bug", "Attachment", "Report_Comment",
    "Triage", "Triage_Team", "Internal_Team", "Similar_Bug",
    "Wallet", "Ledger_Entry", "Invoice", "Payment", "Bounty_Payout",
    "Currency", "Withdrawal",
    "Review", "Dispute",
    "Verification_Document",
    "Audit_Log", "Rate_Limit", "Abuse_Score",
    "KYCVerificationReport",
    "Notification",
]
