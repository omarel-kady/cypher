from datetime import datetime, timezone
from app.database import SessionLocal
from app.models.user import User, UserType, AdminLevel, Admin, Researcher, Staff, StaffType
from app.models.org import Organization, Organization_Member, OrgVerifiedStatus
from app.models.finance import Wallet
from app.models.kyc import KYCVerificationReport, KYCStatus
from app.models.withdrawal import Currency
from app.utils.security import hash_password


PASSWORD = "Password123!"
CURRENCY = "USD"


def _ensure_currency(session):
    if not session.query(Currency).filter_by(currency_code=CURRENCY).first():
        session.add(Currency(currency_code=CURRENCY, name="US Dollar", symbol="$"))
        session.flush()


def _create_wallet(session, *, user_id=None, organization_id=None):
    wallet = Wallet(
        user_id=user_id,
        organization_id=organization_id,
        current_balance=0,
        currency_code=CURRENCY,
        is_active=True,
    )
    session.add(wallet)
    return wallet


def create_test_accounts():
    try:
        with SessionLocal() as session:
            print("Creating test accounts...")

            _ensure_currency(session)

            # ── 1. Admin (SUPER_ADMIN) ─────────────────────────────────────
            admin_email = "test_admin@cypher.platform"
            if not session.query(User).filter(User.email == admin_email).first():
                admin_user = User(
                    username="test_admin",
                    email=admin_email,
                    full_name="Test Admin",
                    password_hash=hash_password(PASSWORD),
                    user_type=UserType.ADMIN,
                    is_active=True,
                    is_verified=True,
                )
                session.add(admin_user)
                session.flush()
                session.add(Admin(user_id=admin_user.user_id, admin_level=AdminLevel.SUPER_ADMIN))
                print(f"  [+] Admin:      {admin_email}")
            else:
                print(f"  [=] Admin already exists: {admin_email}")

            # ── 2. Triage staff ────────────────────────────────────────────
            triage_email = "test_triage@cypher.platform"
            if not session.query(User).filter(User.email == triage_email).first():
                triage_user = User(
                    username="test_triage",
                    email=triage_email,
                    full_name="Test Triage",
                    password_hash=hash_password(PASSWORD),
                    user_type=UserType.STAFF,
                    is_active=True,
                    is_verified=True,
                )
                session.add(triage_user)
                session.flush()
                session.add(
                    Staff(
                        user_id=triage_user.user_id,
                        staff_type=StaffType.TRIAGE,
                        permission_level="FULL_CONTROL",
                        is_active=True,
                    )
                )
                print(f"  [+] Triage:     {triage_email}")
            else:
                print(f"  [=] Triage already exists: {triage_email}")

            # ── 3. Support staff ───────────────────────────────────────────
            support_email = "test_support@cypher.platform"
            if not session.query(User).filter(User.email == support_email).first():
                support_user = User(
                    username="test_support",
                    email=support_email,
                    full_name="Test Support",
                    password_hash=hash_password(PASSWORD),
                    user_type=UserType.STAFF,
                    is_active=True,
                    is_verified=True,
                )
                session.add(support_user)
                session.flush()
                session.add(
                    Staff(
                        user_id=support_user.user_id,
                        staff_type=StaffType.SUPPORT,
                        permission_level="WRITE",
                        is_active=True,
                    )
                )
                print(f"  [+] Support:    {support_email}")
            else:
                print(f"  [=] Support already exists: {support_email}")

            # ── 4. Researcher (KYC approved + wallet) ─────────────────────
            researcher_email = "test_researcher@cypher.platform"
            if not session.query(User).filter(User.email == researcher_email).first():
                researcher_user = User(
                    username="test_researcher",
                    email=researcher_email,
                    full_name="Test Researcher",
                    password_hash=hash_password(PASSWORD),
                    user_type=UserType.RESEARCHER,
                    is_active=True,
                    is_verified=True,
                )
                session.add(researcher_user)
                session.flush()

                session.add(
                    Researcher(
                        user_id=researcher_user.user_id,
                        bio="Test researcher profile",
                        country="US",
                        reputation_score=100,
                        experience_level="INTERMEDIATE",
                        onboarding_completed=True,
                        profile_is_public=True,
                    )
                )

                # KYC: pre-approved so the researcher can access gated features
                now = datetime.now(timezone.utc)
                kyc_report = KYCVerificationReport(
                    user_id=researcher_user.user_id,
                    overall_status=KYCStatus.APPROVED,
                    submitted_at=now,
                    reviewed_at=now,
                    admin_feedback="Approved for test account.",
                )
                session.add(kyc_report)

                _create_wallet(session, user_id=researcher_user.user_id)

                print(f"  [+] Researcher: {researcher_email}  (KYC=APPROVED, wallet created)")
            else:
                print(f"  [=] Researcher already exists: {researcher_email}")

            # ── 5. Organization owner + org + wallet ──────────────────────
            org_email = "test_org@cypher.platform"
            if not session.query(User).filter(User.email == org_email).first():
                org_user = User(
                    username="test_org_owner",
                    email=org_email,
                    full_name="Test Org Owner",
                    password_hash=hash_password(PASSWORD),
                    user_type=UserType.ORG_MEMBER,
                    is_active=True,
                    is_verified=True,
                )
                session.add(org_user)
                session.flush()

                org = Organization(
                    owner_id=org_user.user_id,
                    name="Test Organization",
                    description="Test organization for development",
                    website="https://testorg.example.com",
                    industry="Technology",
                    country="US",
                    verified_status=OrgVerifiedStatus.VERIFIED,
                    legal_company_name="Test Organization Inc.",
                    onboarding_completed=True,
                )
                session.add(org)
                session.flush()

                session.add(
                    Organization_Member(
                        organization_id=org.organization_id,
                        user_id=org_user.user_id,
                        is_active=True,
                        is_owner=True,
                    )
                )

                _create_wallet(session, organization_id=org.organization_id)

                print(f"  [+] Org owner:  {org_email}  (org=VERIFIED, wallet created)")
            else:
                print(f"  [=] Org owner already exists: {org_email}")

            session.commit()

            print("\n─────────────────────────────────────────────")
            print("Test accounts ready  (password: Password123!)")
            print("─────────────────────────────────────────────")
            print(f"  Admin      → {admin_email}")
            print(f"  Triage     → {triage_email}")
            print(f"  Support    → {support_email}")
            print(f"  Researcher → {researcher_email}")
            print(f"  Org owner  → {org_email}")

    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    create_test_accounts()
