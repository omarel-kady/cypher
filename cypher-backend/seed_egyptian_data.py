# -*- coding: utf-8 -*-
"""
Egyptian Test Data Seed Script
Seeds at least 10 records per table with realistic Egyptian data.
"""
import sys
import io
# Force UTF-8 output on Windows
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

from datetime import datetime, timezone, timedelta, date
from app.database import SessionLocal
from app.utils.security import hash_password
import secrets
import traceback
import json

# ── Models ──────────────────────────────────────────────────────────────────
from app.models.user import (
    User, Researcher, Staff, Admin,
    UserType, NotificationPref, StaffType, AdminLevel
)
from app.models.org import (
    Organization, Organization_Member, Org_Invitation,
    OrgVerifiedStatus, InvitationStatus
)
from app.models.program import (
    Program, Program_Setting, Program_Reward_Config, Scope, ProgramInvitation,
    ProgramStatus, ProgramVisibility
)
from app.models.application import (
    Application, Program_Researcher,
    ApplicationStatus, ProgramResearcherStatus, NDAStatus
)
from app.models.report import (
    Vulnerability_Report, Bug, Attachment, Report_Comment,
    ReportStatus, Severity, BugStatus, CommentAudience
)
from app.models.triage import (
    Triage, Triage_Team, Internal_Team, Similar_Bug,
    TriageDecision, TriageReviewStatus, AISeverity
)
from app.models.withdrawal import Currency, Withdrawal, WithdrawalStatus, WithdrawalMethod
from app.models.finance import (
    Wallet, Ledger_Entry, Invoice, Payment, Bounty_Payout,
    LedgerEntryType, LedgerReferenceType, InvoiceStatus,
    PaymentStatus, PaymentMethod, CardType
)
from app.models.review import (
    Review, Dispute,
    ReviewType, DisputeStatus, AdminVerdict
)
from app.models.verification import (
    Verification_Document, DocumentType, VerificationStatus
)
from app.models.meta import Audit_Log, Rate_Limit, Abuse_Score


def now():
    return datetime.now(timezone.utc)


def past(days=0, hours=0):
    return datetime.now(timezone.utc) - timedelta(days=days, hours=hours)


def future(days=30):
    return datetime.now(timezone.utc) + timedelta(days=days)


def seed_egyptian_data():
    session = SessionLocal()
    try:
        print("=" * 60)
        print("Seeding Egyptian test data...")
        print("=" * 60)

        # ────────────────────────────────────────────────────────────────
        # 1. CURRENCY
        # ────────────────────────────────────────────────────────────────
        print("→ Currencies...")
        currencies_data = [
            ("EGP", "Egyptian Pound",       "ج.م"),
            ("USD", "US Dollar",            "$"),
            ("EUR", "Euro",                 "€"),
            ("GBP", "British Pound",        "£"),
            ("SAR", "Saudi Riyal",          "ر.س"),
            ("AED", "UAE Dirham",           "د.إ"),
            ("KWD", "Kuwaiti Dinar",        "د.ك"),
            ("QAR", "Qatari Riyal",         "ر.ق"),
            ("BHD", "Bahraini Dinar",       "د.ب"),
            ("OMR", "Omani Rial",           "ر.ع"),
            ("JOD", "Jordanian Dinar",      "د.أ"),
        ]
        currencies = []
        for code, name, symbol in currencies_data:
            existing = session.query(Currency).filter_by(currency_code=code).first()
            if not existing:
                c = Currency(currency_code=code, name=name, symbol=symbol)
                session.add(c)
                currencies.append(c)
        session.flush()
        print(f"   {len(currencies_data)} currencies ready.")

        # ────────────────────────────────────────────────────────────────
        # 2. USERS  (12 researchers + 5 org-members + 3 staff + 2 admins)
        # ────────────────────────────────────────────────────────────────
        print("→ Users...")
        pw = hash_password("Test@1234")

        researcher_users_data = [
            ("ahmed.hassan",   "ahmed.hassan@gmail.com",       "أحمد حسن",          "+201001234567"),
            ("mohamed.ali",    "mohamed.ali@outlook.com",      "محمد علي",           "+201112345678"),
            ("fatima.mahmoud", "fatima.mahmoud@gmail.com",     "فاطمة محمود",        "+201223456789"),
            ("nour.ibrahim",   "nour.ibrahim@yahoo.com",       "نور إبراهيم",        "+201334567890"),
            ("khaled.samir",   "khaled.samir@gmail.com",       "خالد سمير",          "+201445678901"),
            ("sara.youssef",   "sara.youssef@hotmail.com",     "سارة يوسف",          "+201556789012"),
            ("omar.mostafa",   "omar.mostafa@gmail.com",       "عمر مصطفى",          "+201667890123"),
            ("laila.rahman",   "laila.rahman@gmail.com",       "ليلى عبد الرحمن",   "+201778901234"),
            ("tarek.elsayed",  "tarek.elsayed@yahoo.com",      "طارق السيد",         "+201889012345"),
            ("hana.gamal",     "hana.gamal@gmail.com",         "هناء جمال",          "+201990123456"),
            ("amr.khalil",     "amr.khalil@gmail.com",         "عمرو خليل",          "+201001357924"),
            ("dina.fahmy",     "dina.fahmy@outlook.com",       "دينا فهمي",          "+201112468035"),
        ]
        org_users_data = [
            ("karim.mansour",  "karim.mansour@cairtech.com",   "كريم منصور",         "+201223579146"),
            ("mona.magdy",     "mona.magdy@alexinnov.com",     "منى مجدي",           "+201334680257"),
            ("ramy.adel",      "ramy.adel@nile-digital.com",   "رامي عادل",          "+201445791368"),
            ("heba.nasser",    "heba.nasser@pharaoh-sys.com",  "هبة ناصر",           "+201556802479"),
            ("walid.tawfiq",   "walid.tawfiq@delta-sw.com",    "وليد توفيق",         "+201667913580"),
            ("yasmin.hassan",  "yasmin.hassan@sphinx-tech.com","ياسمين حسن",         "+201778024691"),
            ("badr.abdel",     "badr.abdel@itida-eg.com",      "بدر عبد العزيز",    "+201889135702"),
            ("rana.salah",     "rana.salah@eg-cert.gov.eg",    "رنا صلاح",           "+201990246813"),
        ]
        staff_users_data = [
            ("eslam.nabil",    "eslam.nabil@cypher.platform",  "إسلام نبيل",         "+201001357802"),
            ("noha.ali",       "noha.ali@cypher.platform",     "نهى علي",            "+201112468913"),
            ("hassan.mousa",   "hassan.mousa@cypher.platform", "حسن موسى",           "+201223579024"),
        ]
        admin_users_data = [
            ("admin.cairo",    "admin.cairo@cypher.platform",  "مدير القاهرة",       "+201334680135"),
            ("admin.alex",     "admin.alex@cypher.platform",   "مدير الإسكندرية",   "+201445791246"),
        ]

        def create_users(data, utype):
            objs = []
            for username, email, full_name, phone in data:
                if session.query(User).filter_by(email=email).first():
                    u = session.query(User).filter_by(email=email).first()
                else:
                    u = User(
                        username=username,
                        email=email,
                        full_name=full_name,
                        phone_number=phone,
                        password_hash=pw,
                        user_type=utype,
                        is_active=True,
                        is_verified=True,
                        phone_verified=True,
                        notification_preference=NotificationPref.EMAIL,
                    )
                    session.add(u)
                objs.append(u)
            session.flush()
            return objs

        r_users  = create_users(researcher_users_data, UserType.RESEARCHER)
        om_users = create_users(org_users_data,        UserType.ORG_MEMBER)
        st_users = create_users(staff_users_data,      UserType.STAFF)
        ad_users = create_users(admin_users_data,      UserType.ADMIN)
        print(f"   {len(r_users)+len(om_users)+len(st_users)+len(ad_users)} users ready.")

        # ────────────────────────────────────────────────────────────────
        # 3. RESEARCHERS
        # ────────────────────────────────────────────────────────────────
        print("→ Researchers...")
        researcher_extras = [
            ("AhmedSec",      "خبير أمني متخصص في اختبار الاختراق وأمان التطبيقات",         "Egypt", "Web Security, API Testing",          850,  "12500.00"),
            ("MohamedH4ck",   "باحث في الأمن السيبراني مع خبرة 5 سنوات في Bug Bounty",      "Egypt", "Mobile Security, Reverse Engineering",720,  "9800.00"),
            ("FatimaSec",     "متخصصة في أمن الشبكات وتحليل الثغرات",                        "Egypt", "Network Security, OSINT",             610,  "7200.00"),
            ("N0urX",         "مطورة أمنية وباحثة في ثغرات الويب",                            "Egypt", "XSS, SQLi, CSRF",                     580,  "6500.00"),
            ("KhaledPenTest", "محلل أمني ومختبر اختراق معتمد CEH",                            "Egypt", "Penetration Testing, OWASP",          750,  "11000.00"),
            ("SaraCyber",     "باحثة في أمن التطبيقات وحماية البيانات",                       "Egypt", "Data Privacy, App Security",          490,  "5800.00"),
            ("OmarVulnHunt",  "صياد ثغرات محترف مع أكثر من 200 تقرير مقبول",                 "Egypt", "Bug Bounty, Web Exploitation",        920,  "18000.00"),
            ("LailaInfoSec",  "متخصصة في الاستجابة للحوادث والتحليل الجنائي الرقمي",          "Egypt", "DFIR, Malware Analysis",             670,  "8900.00"),
            ("TarekZeroDay",  "باحث في ثغرات يوم الصفر والبرمجيات المضمنة",                   "Egypt", "IoT Security, Embedded Systems",      810,  "14500.00"),
            ("HanaAppSec",    "مختبرة أمان تطبيقات الجوال وAPI",                               "Egypt", "iOS/Android Security, REST APIs",    560,  "7800.00"),
            ("AmrRedTeam",    "قائد فريق الاختراق الأحمر وخبير في الهندسة الاجتماعية",        "Egypt", "Red Teaming, Social Engineering",    880,  "16000.00"),
            ("DinaCloudSec",  "متخصصة في أمن الحوسبة السحابية AWS وAzure",                    "Egypt", "Cloud Security, AWS, Azure",          700,  "10500.00"),
        ]
        researchers = []
        for u, (alias, bio, country, expertise, rep, earnings) in zip(r_users, researcher_extras):
            if session.query(Researcher).filter_by(user_id=u.user_id).first():
                r = session.query(Researcher).filter_by(user_id=u.user_id).first()
            else:
                r = Researcher(
                    user_id=u.user_id,
                    alias=alias,
                    bio=bio,
                    country=country,
                    expertise_area=expertise,
                    reputation_score=rep,
                    total_earnings=earnings,
                )
                session.add(r)
            researchers.append(r)
        session.flush()
        print(f"   {len(researchers)} researchers ready.")

        # ────────────────────────────────────────────────────────────────
        # 4. STAFF
        # ────────────────────────────────────────────────────────────────
        print("→ Staff...")
        staff_extras = [
            (StaffType.TRIAGE,    past(180)),
            (StaffType.SUPPORT,   past(365)),
            (StaffType.MODERATOR, past(90)),
        ]
        staffs = []
        for u, (stype, hire) in zip(st_users, staff_extras):
            if session.query(Staff).filter_by(user_id=u.user_id).first():
                s = session.query(Staff).filter_by(user_id=u.user_id).first()
            else:
                s = Staff(user_id=u.user_id, staff_type=stype, hire_date=hire, is_active=True)
                session.add(s)
            staffs.append(s)
        session.flush()
        print(f"   {len(staffs)} staff ready.")

        # ────────────────────────────────────────────────────────────────
        # 5. ADMINS
        # ────────────────────────────────────────────────────────────────
        print("→ Admins...")
        admin_levels = [AdminLevel.SUPER_ADMIN, AdminLevel.ADMIN]
        admins = []
        for u, level in zip(ad_users, admin_levels):
            if session.query(Admin).filter_by(user_id=u.user_id).first():
                a = session.query(Admin).filter_by(user_id=u.user_id).first()
            else:
                a = Admin(user_id=u.user_id, admin_level=level)
                session.add(a)
            admins.append(a)
        session.flush()
        print(f"   {len(admins)} admins ready.")

        # ────────────────────────────────────────────────────────────────
        # 6. ORGANIZATIONS
        # ────────────────────────────────────────────────────────────────
        print("→ Organizations...")
        orgs_data = [
            ("Cairo Tech Solutions",            "شركة متخصصة في حلول تكنولوجيا المعلومات والأمن السيبراني",       "https://cairtech.com",         "Technology",       "Egypt", OrgVerifiedStatus.VERIFIED),
            ("Alexandria Innovations",          "مركز ابتكار وتطوير البرمجيات في الإسكندرية",                     "https://alexinnov.com",        "Software",         "Egypt", OrgVerifiedStatus.VERIFIED),
            ("Nile Digital Agency",             "وكالة رقمية متكاملة للتسويق والتطوير التقني",                     "https://nile-digital.com",     "Digital Agency",   "Egypt", OrgVerifiedStatus.PENDING),
            ("Pharaoh Systems",                 "شركة تطوير أنظمة مؤسسية وحلول ERP",                              "https://pharaoh-sys.com",      "Enterprise",       "Egypt", OrgVerifiedStatus.VERIFIED),
            ("Delta Software House",            "بيت البرمجيات في منطقة الدلتا",                                   "https://delta-sw.com",         "Software",         "Egypt", OrgVerifiedStatus.VERIFIED),
            ("Sphinx Technologies",             "شركة تقنية رائدة في مجال الذكاء الاصطناعي وأمن البيانات",        "https://sphinx-tech.com",      "AI & Security",    "Egypt", OrgVerifiedStatus.VERIFIED),
            ("ITIDA Egypt",                     "هيئة تنمية صناعة تكنولوجيا المعلومات",                           "https://itida.gov.eg",         "Government",       "Egypt", OrgVerifiedStatus.VERIFIED),
            ("EG-CERT",                         "فريق الاستجابة لطوارئ الكمبيوتر المصري",                         "https://eg-cert.gov.eg",       "Government",       "Egypt", OrgVerifiedStatus.VERIFIED),
            ("Banque Misr Digital",             "الذراع الرقمية لبنك مصر للخدمات المصرفية الإلكترونية",           "https://bankmisr.digital",     "Banking",          "Egypt", OrgVerifiedStatus.PENDING),
            ("Telecom Egypt Security",          "قسم الأمن السيبراني في شركة المصرية للاتصالات",                  "https://te.eg",                "Telecom",          "Egypt", OrgVerifiedStatus.VERIFIED),
        ]
        orgs = []
        for idx, (name, desc, website, industry, country, vstatus) in enumerate(orgs_data):
            owner = om_users[idx % len(om_users)]
            existing = session.query(Organization).filter_by(name=name).first()
            if existing:
                orgs.append(existing)
            else:
                org = Organization(
                    owner_id=owner.user_id,
                    name=name,
                    description=desc,
                    website=website,
                    industry=industry,
                    country=country,
                    reputation_score=round(3.5 + (idx * 0.1) % 1.5, 2),
                    verified_status=vstatus,
                )
                session.add(org)
                orgs.append(org)
        session.flush()
        print(f"   {len(orgs)} organizations ready.")

        # ────────────────────────────────────────────────────────────────
        # 7. ORGANIZATION MEMBERS
        # ────────────────────────────────────────────────────────────────
        print("→ Organization members...")
        om_count = 0
        for idx, org in enumerate(orgs):
            # owner as member
            owner_user = om_users[idx % len(om_users)]
            existing = session.query(Organization_Member).filter_by(
                organization_id=org.organization_id, user_id=owner_user.user_id
            ).first()
            if not existing:
                session.add(Organization_Member(
                    organization_id=org.organization_id,
                    user_id=owner_user.user_id,
                    is_owner=True, is_active=True,
                ))
                om_count += 1
            # extra member
            extra_user = om_users[(idx + 1) % len(om_users)]
            existing2 = session.query(Organization_Member).filter_by(
                organization_id=org.organization_id, user_id=extra_user.user_id
            ).first()
            if not existing2:
                session.add(Organization_Member(
                    organization_id=org.organization_id,
                    user_id=extra_user.user_id,
                    is_owner=False, is_active=True,
                ))
                om_count += 1
        session.flush()
        print(f"   {om_count} org members added.")

        # ────────────────────────────────────────────────────────────────
        # 8. ORG INVITATIONS
        # ────────────────────────────────────────────────────────────────
        print("→ Org invitations...")
        inv_emails = [
            "ibrahim.ali@gmail.com", "mariam.hassan@yahoo.com", "sherif.kamal@outlook.com",
            "nadia.saleh@gmail.com",  "yasser.farouk@hotmail.com","sameh.gamal@gmail.com",
            "eman.abdel@yahoo.com",   "magdy.ramadan@gmail.com",  "sherine.said@outlook.com",
            "mostafa.nagy@gmail.com",
        ]
        for i, email in enumerate(inv_emails):
            org = orgs[i % len(orgs)]
            code = secrets.token_hex(16) + f"_inv{i}"
            existing = session.query(Org_Invitation).filter_by(token=code).first()
            if not existing:
                session.add(Org_Invitation(
                    organization_id=org.organization_id,
                    recipient_email=email,
                    token=code,
                    status=InvitationStatus.PENDING,
                    expires_at=future(7),
                ))
        session.flush()
        print(f"   {len(inv_emails)} org invitations ready.")

        # ────────────────────────────────────────────────────────────────
        # 9. PROGRAMS
        # ────────────────────────────────────────────────────────────────
        print("→ Programs...")
        programs_data = [
            ("برنامج مكافآت الثغرات - بوابة القاهرة",     "ابحث عن الثغرات في بوابتنا الرئيسية واحصل على مكافأة",      "2026-01-01", "2026-12-31", ProgramStatus.PUBLISHED, ProgramVisibility.PUBLIC),
            ("صيد الأخطاء - تطبيق الإسكندرية",            "برنامج Bug Bounty لتطبيق الهاتف الذكي",                     "2026-02-01", "2026-08-31", ProgramStatus.PUBLISHED, ProgramVisibility.PUBLIC),
            ("اختبار الأمان - منصة نايل ديجيتال",          "اختبار شامل لمنصة التسويق الرقمي",                          "2026-01-15", "2026-07-15", ProgramStatus.PUBLISHED, ProgramVisibility.PRIVATE),
            ("فرعون VDP - نظام ERP",                        "برنامج الإفصاح المسؤول عن الثغرات",                         "2025-12-01", "2026-06-01", ProgramStatus.PUBLISHED, ProgramVisibility.PUBLIC),
            ("دلتا سوفت - اختبار الاختراق",                "برنامج مكافآت للأنظمة المالية",                             "2026-03-01", "2026-09-30", ProgramStatus.DRAFT,      ProgramVisibility.PRIVATE),
            ("سفنكس AI - أمن البيانات",                    "حماية نماذج الذكاء الاصطناعي وخطوط البيانات",               "2026-01-01", "2026-12-31", ProgramStatus.PUBLISHED, ProgramVisibility.PUBLIC),
            ("إيتيدا - بوابة الحكومة الإلكترونية",         "اختبار أمان بوابة الخدمات الحكومية",                        "2026-02-15", "2026-10-15", ProgramStatus.PUBLISHED, ProgramVisibility.PUBLIC),
            ("EG-CERT - البنية التحتية الحيوية",           "برنامج خاص لاختبار البنية التحتية الوطنية",                 "2025-11-01", "2026-11-01", ProgramStatus.PUBLISHED, ProgramVisibility.PRIVATE),
            ("بنك مصر الرقمي - أمن API",                   "اختبار أمان واجهات البرمجة للخدمات المصرفية",               "2026-01-10", "2026-07-10", ProgramStatus.CLOSED,    ProgramVisibility.PRIVATE),
            ("المصرية للاتصالات - شبكة الجيل الخامس",      "اختبار أمان شبكة 5G والبنية التحتية",                       "2026-03-01", "2026-12-31", ProgramStatus.PUBLISHED, ProgramVisibility.PRIVATE),
        ]
        programs = []
        for idx, (title, desc, sd, ed, status, vis) in enumerate(programs_data):
            org = orgs[idx % len(orgs)]
            existing = session.query(Program).filter_by(title=title).first()
            if existing:
                programs.append(existing)
            else:
                p = Program(
                    organization_id=org.organization_id,
                    title=title,
                    description=desc,
                    start_date=date.fromisoformat(sd),
                    end_date=date.fromisoformat(ed),
                    status=status,
                    visibility=vis,
                )
                session.add(p)
                programs.append(p)
        session.flush()
        print(f"   {len(programs)} programs ready.")

        # ────────────────────────────────────────────────────────────────
        # 10. PROGRAM SETTINGS
        # ────────────────────────────────────────────────────────────────
        print("→ Program settings...")
        ps_count = 0
        for i, prog in enumerate(programs):
            if session.query(Program_Setting).filter_by(program_id=prog.program_id).first():
                continue
            session.add(Program_Setting(
                program_id=prog.program_id,
                reward_range=f"500 - {5000 + i*1000} EGP",
                disclosure_policy="يُسمح بالإفصاح العام بعد 90 يومًا من الإصلاح",
                testing_limitation="لا يُسمح بهجمات DoS أو الوصول إلى بيانات المستخدمين الحقيقيين",
                allow_duplicates=False,
                allow_public_disclosure=(i % 2 == 0),
                safe_harbor=True,
                max_submissions_per_researcher=(5 if i % 2 == 0 else None),
                sla_initial_response_days=2,
                sla_resolution_days=14,
            ))
            ps_count += 1
        session.flush()
        print(f"   {ps_count} program settings ready.")

        # ────────────────────────────────────────────────────────────────
        # 11. PROGRAM REWARD CONFIGS
        # ────────────────────────────────────────────────────────────────
        print("→ Program reward configs...")
        rc_count = 0
        reward_tiers = [
            (200, 500, 500, 1500, 1500, 5000, 5000, 20000),
            (150, 400, 400, 1200, 1200, 4000, 4000, 15000),
            (100, 300, 300, 1000, 1000, 3500, 3500, 12000),
            (250, 600, 600, 1800, 1800, 6000, 6000, 25000),
            (300, 700, 700, 2000, 2000, 7000, 7000, 30000),
            (200, 500, 500, 1500, 1500, 5000, 5000, 20000),
            (100, 250, 250, 800,  800,  3000, 3000, 10000),
            (500, 1000,1000,3000, 3000,10000,10000, 50000),
            (150, 400, 400, 1200, 1200, 4500, 4500, 18000),
            (200, 500, 500, 1500, 1500, 5500, 5500, 22000),
        ]
        for prog, tiers in zip(programs, reward_tiers):
            if session.query(Program_Reward_Config).filter_by(program_id=prog.program_id).first():
                continue
            ll, lh, ml, mh, hl, hh, cl, ch = tiers
            session.add(Program_Reward_Config(
                program_id=prog.program_id,
                low_bounty_min=ll, low_bounty_max=lh,
                medium_bounty_min=ml, medium_bounty_max=mh,
                high_bounty_min=hl, high_bounty_max=hh,
                critical_bounty_min=cl, critical_bounty_max=ch,
            ))
            rc_count += 1
        session.flush()
        print(f"   {rc_count} reward configs ready.")

        # ────────────────────────────────────────────────────────────────
        # 12. SCOPES
        # ────────────────────────────────────────────────────────────────
        print("→ Scopes...")
        scope_data = [
            ("*.cairtech.com",          "جميع نطاقات الموقع الرئيسي",             True),
            ("api.cairtech.com",        "واجهة API الرئيسية",                     True),
            ("admin.cairtech.com",      "لوحة الإدارة - خارج النطاق",             False),
            ("app.alexinnov.com",       "تطبيق الويب الرئيسي",                     True),
            ("api.alexinnov.com/v2",    "API الإصدار الثاني",                      True),
            ("*.nile-digital.com",      "جميع نطاقات الوكالة",                     True),
            ("erp.pharaoh-sys.com",     "نظام ERP الأساسي",                        True),
            ("portal.pharaoh-sys.com",  "بوابة العملاء",                           True),
            ("app.delta-sw.com",        "تطبيق الحسابات المالية",                  True),
            ("mobile-api.delta-sw.com", "API تطبيق الموبايل",                      True),
            ("ai.sphinx-tech.com",      "منصة الذكاء الاصطناعي",                   True),
            ("*.itida.gov.eg",          "جميع خدمات إيتيدا",                       True),
        ]
        sc_count = 0
        for idx, (asset, notes, in_scope) in enumerate(scope_data):
            prog = programs[idx % len(programs)]
            session.add(Scope(
                program_id=prog.program_id,
                asset_identifier=asset,
                asset_type=("WILDCARD" if "*" in asset else "URL"),
                instruction_notes=notes,
                is_in_scope=in_scope,
            ))
            sc_count += 1
        session.flush()
        print(f"   {sc_count} scopes ready.")

        # ────────────────────────────────────────────────────────────────
        # 13. TRIAGE TEAMS
        # ────────────────────────────────────────────────────────────────
        print("→ Triage teams...")
        triage_teams = []
        tt_names = [
            "فريق الفرز الأول - الويب",
            "فريق الفرز الثاني - API",
            "فريق الفرز الثالث - الجوال",
            "فريق الفرز الرابع - البنية التحتية",
            "فريق الفرز الخامس - السحابة",
            "فريق الفرز السادس - الشبكات",
            "فريق الفرز السابع - قواعد البيانات",
            "فريق الفرز الثامن - التشفير",
            "فريق الفرز التاسع - المصادقة",
            "فريق الفرز العاشر - التفويض",
        ]
        for name in tt_names:
            existing = session.query(Triage_Team).filter_by(team_name=name).first()
            if existing:
                triage_teams.append(existing)
            else:
                tt = Triage_Team(team_name=name)
                session.add(tt)
                triage_teams.append(tt)
        session.flush()
        print(f"   {len(triage_teams)} triage teams ready.")

        # ────────────────────────────────────────────────────────────────
        # 14. INTERNAL TEAMS
        # ────────────────────────────────────────────────────────────────
        print("→ Internal teams...")
        it_data = [
            ("فريق تطوير الواجهة الأمامية",   "هندسة البرمجيات"),
            ("فريق تطوير الواجهة الخلفية",    "هندسة البرمجيات"),
            ("فريق قواعد البيانات",           "البنية التحتية"),
            ("فريق DevOps والسحابة",          "العمليات"),
            ("فريق أمن المعلومات",            "الأمن السيبراني"),
            ("فريق ضمان الجودة",              "الجودة"),
            ("فريق الدعم الفني",              "خدمة العملاء"),
            ("فريق إدارة المنتج",             "إدارة المشاريع"),
            ("فريق البيانات والتحليل",        "تحليل البيانات"),
            ("فريق الامتثال والمخاطر",        "قانوني وامتثال"),
        ]
        it_count = 0
        for name, dept in it_data:
            if not session.query(Internal_Team).filter_by(team_name=name).first():
                session.add(Internal_Team(team_name=name, department=dept))
                it_count += 1
        session.flush()
        print(f"   {it_count} internal teams ready.")

        # ────────────────────────────────────────────────────────────────
        # 15. PROGRAM INVITATIONS
        # ────────────────────────────────────────────────────────────────
        print("→ Program invitations...")
        pi_count = 0
        for i in range(10):
            prog = programs[i % len(programs)]
            res = researchers[i % len(researchers)]
            token = secrets.token_hex(20) + f"_pi{i}"
            session.add(ProgramInvitation(
                program_id=prog.program_id,
                invited_researcher_id=res.researcher_id,
                invited_email=r_users[i % len(r_users)].email,
                invitation_token=token,
                status=InvitationStatus.PENDING,
                expires_at=future(14),
            ))
            pi_count += 1
        session.flush()
        print(f"   {pi_count} program invitations ready.")

        # ────────────────────────────────────────────────────────────────
        # 16. APPLICATIONS
        # ────────────────────────────────────────────────────────────────
        print("→ Applications...")
        app_statuses = [
            ApplicationStatus.SELECTED, ApplicationStatus.SELECTED, ApplicationStatus.PENDING,
            ApplicationStatus.SELECTED, ApplicationStatus.REJECTED, ApplicationStatus.PENDING,
            ApplicationStatus.SELECTED, ApplicationStatus.WITHDRAWN, ApplicationStatus.SELECTED,
            ApplicationStatus.PENDING,  ApplicationStatus.SELECTED,  ApplicationStatus.SELECTED,
        ]
        cover_letters = [
            "لدي خبرة 3 سنوات في اختبار الاختراق وأتطلع للمشاركة في هذا البرنامج المتميز.",
            "أنا متخصص في ثغرات الويب وقد اكتشفت أكثر من 50 ثغرة حرجة في برامج مختلفة.",
            "خبرتي في أمن تطبيقات الجوال تجعلني مناسبًا تمامًا لهذا البرنامج.",
            "أود المشاركة لأن لدي خلفية قوية في CVE وNVD وأنظمة CVSS.",
            "متخصص في هجمات SQL Injection وXSS مع نتائج مثبتة في برامج سابقة.",
            "أعمل في مجال الأمن السيبراني منذ 7 سنوات وأتطلع لاستكشاف هذا النظام.",
            "لدي شهادة OSCP وخبرة واسعة في Red Teaming وأريد المساهمة.",
            "متخصصة في DFIR وتحليل البرمجيات الخبيثة وأبحث عن برامج تحديات.",
            "لدي رغبة حقيقية في المساهمة في تأمين البنية الرقمية المصرية.",
            "خبير في أمن الشبكات وأنظمة التشغيل مع خبرة في ثغرات kernel.",
            "أركز على ثغرات منطق الأعمال وAPI وهذا البرنامج يتوافق مع تخصصي.",
            "لدي سجل حافل في برامج Bug Bounty العالمية وأريد خدمة السوق المصري.",
        ]
        apps = []
        for i in range(12):
            prog = programs[i % len(programs)]
            res = researchers[i % len(researchers)]
            reviewer = om_users[i % len(om_users)]
            status = app_statuses[i]
            reviewed_at = past(5) if status != ApplicationStatus.PENDING else None
            app = Application(
                program_id=prog.program_id,
                researcher_id=res.researcher_id,
                status=status,
                cover_letter=cover_letters[i],
                reviewed_at=reviewed_at,
                reviewed_by_user_id=reviewer.user_id if reviewed_at else None,
                notes="تمت المراجعة والموافقة" if status == ApplicationStatus.SELECTED else None,
            )
            session.add(app)
            apps.append(app)
        session.flush()
        print(f"   {len(apps)} applications ready.")

        # ────────────────────────────────────────────────────────────────
        # 17. PROGRAM RESEARCHERS
        # ────────────────────────────────────────────────────────────────
        print("→ Program researchers...")
        pr_statuses = [
            ProgramResearcherStatus.ACTIVE, ProgramResearcherStatus.ACTIVE,
            ProgramResearcherStatus.COMPLETED, ProgramResearcherStatus.ACTIVE,
            ProgramResearcherStatus.SUSPENDED, ProgramResearcherStatus.ACTIVE,
            ProgramResearcherStatus.ACTIVE, ProgramResearcherStatus.COMPLETED,
            ProgramResearcherStatus.ACTIVE, ProgramResearcherStatus.PENDING,
            ProgramResearcherStatus.ACTIVE, ProgramResearcherStatus.ACTIVE,
        ]
        prog_researchers = []
        for i in range(12):
            prog = programs[i % len(programs)]
            res = researchers[i % len(researchers)]
            pr = Program_Researcher(
                program_id=prog.program_id,
                researcher_id=res.researcher_id,
                status=pr_statuses[i],
                nda_status=NDAStatus.SIGNED if pr_statuses[i] == ProgramResearcherStatus.ACTIVE else NDAStatus.SENT,
                nda_signed_at=past(30) if pr_statuses[i] == ProgramResearcherStatus.ACTIVE else None,
                vpn_username=f"vpn_{r_users[i % len(r_users)].username}",
                assigned_ip_address=f"10.0.{i+1}.{(i*7+1) % 254}",
                mfa_confirmed=(pr_statuses[i] == ProgramResearcherStatus.ACTIVE),
            )
            session.add(pr)
            prog_researchers.append(pr)
        session.flush()
        print(f"   {len(prog_researchers)} program researchers ready.")

        # ────────────────────────────────────────────────────────────────
        # 18. VULNERABILITY REPORTS
        # ────────────────────────────────────────────────────────────────
        print("→ Vulnerability reports...")
        reports_data = [
            ("ثغرة XSS في صفحة تسجيل الدخول",                     "تم اكتشاف ثغرة XSS تعكسية في حقل البريد الإلكتروني",      ReportStatus.ACCEPTED,   3),
            ("SQL Injection في واجهة البحث",                       "ثغرة حقن SQL تتيح الوصول لقاعدة البيانات",                 ReportStatus.RESOLVED,   2),
            ("IDOR في واجهة API للمستخدمين",                       "مرجع كائن مباشر غير آمن يكشف بيانات المستخدمين",           ReportStatus.IN_REVIEW,  2),
            ("تجاوز المصادقة في لوحة الإدارة",                     "ثغرة تتيح الوصول لوحة الإدارة بدون صلاحيات",               ReportStatus.SUBMITTED,  1),
            ("تسريب مفاتيح API في كود JavaScript",                 "مفاتيح API سرية مكشوفة في الكود المصدري للواجهة",          ReportStatus.ACCEPTED,   4),
            ("SSRF في خاصية جلب الصور",                           "طلب جانب الخادم المزور يتيح الوصول للشبكة الداخلية",        ReportStatus.IN_REVIEW,  2),
            ("RCE عبر رفع الملفات غير الآمن",                     "تنفيذ كود عن بعد عبر ثغرة رفع الملفات",                    ReportStatus.ACCEPTED,   1),
            ("ثغرة CSRF في إعدادات الحساب",                       "تزوير الطلبات عبر المواقع في صفحة تغيير كلمة المرور",       ReportStatus.RESOLVED,   2),
            ("تعداد المستخدمين في رسائل الخطأ",                   "رسائل خطأ تكشف وجود حسابات مستخدمين",                      ReportStatus.NEEDS_INFO, 1),
            ("ضعف تشفير كلمات المرور",                             "استخدام خوارزمية MD5 الضعيفة لتجزئة كلمات المرور",         ReportStatus.ACCEPTED,   2),
        ]
        reports = []
        for i, (title, overview, status, bug_count) in enumerate(reports_data):
            res = researchers[i % len(researchers)]
            prog = programs[i % len(programs)]
            r = Vulnerability_Report(
                researcher_id=res.researcher_id,
                program_id=prog.program_id,
                title=title,
                overview=overview,
                total_bugs_submitted=bug_count,
                submitted_at=past(20 - i) if status != ReportStatus.DRAFT else None,
                status=status,
            )
            session.add(r)
            reports.append(r)
        session.flush()
        print(f"   {len(reports)} vulnerability reports ready.")

        # ────────────────────────────────────────────────────────────────
        # 19. BUGS
        # ────────────────────────────────────────────────────────────────
        print("→ Bugs...")
        bugs_data = [
            ("XSS في حقل الاسم",             "Cross-Site Scripting",        "حقل إدخال الاسم يقبل نصوص JavaScript دون تنقية",                      Severity.HIGH,     Severity.HIGH,     "7.3", BugStatus.CONFIRMED),
            ("حقن SQL عبر المعامل id",        "SQL Injection",               "معامل id= غير محمي يتيح استخراج جداول قاعدة البيانات",                 Severity.CRITICAL, Severity.CRITICAL, "9.8", BugStatus.FIXED),
            ("IDOR في /api/user/{id}",        "Broken Object Level Auth",    "الوصول لبيانات مستخدمين آخرين بتغيير المعرف",                         Severity.HIGH,     Severity.HIGH,     "8.1", BugStatus.CONFIRMED),
            ("تجاوز المصادقة JWT",             "Authentication Bypass",       "التوقيع على JWT بمفتاح فارغ يتيح تزوير رموز الجلسة",                  Severity.CRITICAL, Severity.CRITICAL, "9.1", BugStatus.CONFIRMED),
            ("تسريب مفتاح AWS",               "Sensitive Data Exposure",     "مفتاح AWS_SECRET_ACCESS_KEY مكشوف في /assets/config.js",               Severity.CRITICAL, Severity.CRITICAL, "9.5", BugStatus.FIXED),
            ("SSRF عبر رابط الصورة",          "SSRF",                        "معامل image_url يتيح جلب موارد من الشبكة الداخلية",                   Severity.HIGH,     Severity.HIGH,     "8.6", BugStatus.IN_REVIEW),
            ("RCE في رفع ملف PHP",            "Remote Code Execution",       "رفع ملف .php متنكر في صورة .jpg يتيح تنفيذ أوامر",                    Severity.CRITICAL, Severity.CRITICAL, "10.0",BugStatus.CONFIRMED),
            ("CSRF في تغيير البريد",          "CSRF",                        "لا يوجد رمز CSRF في نموذج تغيير البريد الإلكتروني",                   Severity.MEDIUM,   Severity.MEDIUM,   "5.4", BugStatus.FIXED),
            ("تعداد البريد في رسالة الخطأ",   "Information Disclosure",      "رسالة 'البريد غير مسجل' تكشف عدم وجود الحساب",                       Severity.LOW,      Severity.LOW,      "3.7", BugStatus.WONT_FIX),
            ("MD5 لكلمات المرور",             "Weak Cryptography",           "كلمات المرور مجزأة بـ MD5 دون salt يمكن كسرها بجداول Rainbow",         Severity.HIGH,     Severity.HIGH,     "7.8", BugStatus.CONFIRMED),
            ("Open Redirect في /redirect",    "Open Redirect",               "معامل next= يتيح التحويل لأي موقع خارجي دون تحقق",                    Severity.MEDIUM,   Severity.LOW,      "4.3", BugStatus.FIXED),
            ("XXE في معالج XML",              "XML External Entity",         "معالج XML يقبل كيانات خارجية تتيح قراءة الملفات الحساسة",              Severity.HIGH,     Severity.HIGH,     "8.2", BugStatus.IN_REVIEW),
        ]
        bugs = []
        for i, (btitle, btype, bdesc, rep_sev, fin_sev, cvss, bstatus) in enumerate(bugs_data):
            rep = reports[i % len(reports)]
            b = Bug(
                report_id=rep.report_id,
                bug_title=btitle,
                bug_type=btype,
                bug_description=bdesc,
                affected_component=f"المكون {i+1} - {btype}",
                reproduction_steps=f"1. افتح الصفحة\n2. أدخل الحمولة\n3. لاحظ السلوك غير المتوقع\n4. تحقق من التأثير",
                reported_severity=rep_sev,
                final_severity=fin_sev,
                final_cvss_score=cvss,
                status=bstatus,
                finalized_at=past(5) if bstatus not in [BugStatus.NEW, BugStatus.IN_REVIEW] else None,
            )
            session.add(b)
            bugs.append(b)
        session.flush()
        print(f"   {len(bugs)} bugs ready.")

        # ────────────────────────────────────────────────────────────────
        # 20. ATTACHMENTS
        # ────────────────────────────────────────────────────────────────
        print("→ Attachments...")
        att_count = 0
        for i in range(10):
            rep = reports[i % len(reports)]
            session.add(Attachment(
                report_id=rep.report_id,
                file_name=f"screenshot_{i+1}.png",
                file_path=f"/uploads/reports/{rep.report_id}/screenshot_{i+1}.png",
                file_size=1024 * (50 + i * 20),
                file_type="image/png",
            ))
            att_count += 1
        # extra: PoC videos and scripts
        for i in range(5):
            rep = reports[i % len(reports)]
            session.add(Attachment(
                report_id=rep.report_id,
                file_name=f"poc_{i+1}.py",
                file_path=f"/uploads/reports/{rep.report_id}/poc_{i+1}.py",
                file_size=2048 + i * 512,
                file_type="text/x-python",
            ))
            att_count += 1
        session.flush()
        print(f"   {att_count} attachments ready.")

        # ────────────────────────────────────────────────────────────────
        # 21. REPORT COMMENTS
        # ────────────────────────────────────────────────────────────────
        print("→ Report comments...")
        comments_data = [
            ("شكرًا على التقرير! نحن نحقق في الثغرة وسنقدم تحديثًا قريبًا.", CommentAudience.PUBLIC),
            ("تم التحقق من الثغرة وهي مؤهلة للمكافأة. CVSS: 9.8", CommentAudience.PUBLIC),
            ("هذه الثغرة تتداخل مع ثغرة سابقة، نرجو مراجعة التقرير #1042.", CommentAudience.INTERNAL),
            ("تم الإصلاح في الإصدار 2.4.1. يرجى إعادة الاختبار للتأكيد.", CommentAudience.PUBLIC),
            ("يرجى تقديم المزيد من تفاصيل خطوات الاستغلال لنتمكن من التحقق.", CommentAudience.PUBLIC),
            ("تم تصعيد المشكلة لفريق البنية التحتية للمعالجة الفورية.", CommentAudience.INTERNAL),
            ("ممتاز! هذا اكتشاف رائع. تم منح المكافأة الكاملة.", CommentAudience.PUBLIC),
            ("الثغرة تمت معالجتها وسيتم نشر الإفصاح العام بعد 90 يومًا.", CommentAudience.PUBLIC),
            ("نحتاج لمزيد من الوقت للتحقق من التأثير الكامل للثغرة.", CommentAudience.INTERNAL),
            ("تم إغلاق التقرير. الثغرة معروفة ومقبولة كمخاطرة.", CommentAudience.PUBLIC),
        ]
        rc_count = 0
        for i, (text, audience) in enumerate(comments_data):
            rep = reports[i % len(reports)]
            tt = triage_teams[i % len(triage_teams)]
            session.add(Report_Comment(
                report_id=rep.report_id,
                triage_team_id=tt.triage_team_id,
                comment_text=text,
                audience=audience,
            ))
            rc_count += 1
        session.flush()
        print(f"   {rc_count} report comments ready.")

        # ────────────────────────────────────────────────────────────────
        # 22. TRIAGES
        # ────────────────────────────────────────────────────────────────
        print("→ Triages...")
        triage_decisions = [
            TriageDecision.ACCEPTED, TriageDecision.ACCEPTED,  TriageDecision.ACCEPTED,
            TriageDecision.ACCEPTED, TriageDecision.ACCEPTED,  TriageDecision.NEEDS_INFO,
            TriageDecision.ACCEPTED, TriageDecision.ACCEPTED,  TriageDecision.REJECTED,
            TriageDecision.ACCEPTED, TriageDecision.DUPLICATE, TriageDecision.ACCEPTED,
        ]
        ai_summaries = [
            "ثغرة XSS مؤكدة في حقل إدخال، تسمح بتنفيذ نصوص ضارة في متصفح الضحية.",
            "ثغرة SQL Injection حرجة تتيح استخراج البيانات والتحكم في قاعدة البيانات.",
            "IDOR يسمح للمستخدمين العاديين بالوصول لبيانات مستخدمين آخرين.",
            "تجاوز المصادقة عبر JWT مُعيب يتيح انتحال هوية أي مستخدم.",
            "تسريب مفاتيح سرية يعرض البنية التحتية للاختراق الكامل.",
            "SSRF يتيح الوصول للخدمات الداخلية غير المكشوفة للإنترنت.",
            "RCE خطير يتيح للمهاجم تنفيذ أي أوامر على الخادم.",
            "CSRF يسمح بتغيير إعدادات الحساب دون علم المستخدم.",
            "كشف معلومات بسيط، خطورة منخفضة، لا يستحق مكافأة.",
            "تشفير ضعيف يعرض كلمات المرور لهجمات Offline Cracking.",
            "Open Redirect يمكن استغلاله في هجمات Phishing متقدمة.",
            "XXE خطير يتيح قراءة الملفات الحساسة من نظام الملفات.",
        ]
        triages = []
        for i, (bug, decision, summary) in enumerate(zip(bugs, triage_decisions, ai_summaries)):
            if session.query(Triage).filter_by(bug_id=bug.bug_id).first():
                t = session.query(Triage).filter_by(bug_id=bug.bug_id).first()
                triages.append(t)
                continue
            tt = triage_teams[i % len(triage_teams)]
            t = Triage(
                bug_id=bug.bug_id,
                triage_team_id=tt.triage_team_id,
                ai_similarity=round(0.1 + (i * 0.07) % 0.9, 2),
                ai_cvss=bug.final_cvss_score,
                ai_severity=AISeverity(bug.final_severity.value) if bug.final_severity else None,
                ai_summary=summary,
                triage_comment="تم الفرز والتحقق من الثغرة من قِبل الفريق المختص.",
                triage_decision=decision,
                similar_bug_ids=[],
                review_status=TriageReviewStatus.COMPLETED if decision != TriageDecision.NEEDS_INFO else TriageReviewStatus.PENDING,
                reviewed_at=past(3) if decision != TriageDecision.NEEDS_INFO else None,
            )
            session.add(t)
            triages.append(t)
        session.flush()
        print(f"   {len(triages)} triages ready.")

        # ────────────────────────────────────────────────────────────────
        # 23. SIMILAR BUGS
        # ────────────────────────────────────────────────────────────────
        print("→ Similar bugs...")
        sb_count = 0
        for i in range(10):
            triage = triages[i % len(triages)]
            similar_bug = bugs[(i + 1) % len(bugs)]
            session.add(Similar_Bug(
                triage_id=triage.triage_id,
                similar_bug_id=similar_bug.bug_id,
                similarity_score=round(0.65 + (i * 0.03) % 0.35, 2),
            ))
            sb_count += 1
        session.flush()
        print(f"   {sb_count} similar bugs ready.")

        # ────────────────────────────────────────────────────────────────
        # 24. WALLETS
        # ────────────────────────────────────────────────────────────────
        print("→ Wallets...")
        wallets = []
        # researcher wallets
        for i, ru in enumerate(r_users[:10]):
            w = Wallet(
                user_id=ru.user_id,
                current_balance=round(1000 + i * 750.50, 2),
                currency_code="EGP",
                is_active=True,
            )
            session.add(w)
            wallets.append(w)
        # org wallets
        for i, org in enumerate(orgs[:5]):
            w = Wallet(
                organization_id=org.organization_id,
                current_balance=round(50000 + i * 12500, 2),
                currency_code="EGP",
                is_active=True,
            )
            session.add(w)
            wallets.append(w)
        session.flush()
        print(f"   {len(wallets)} wallets ready.")

        # ────────────────────────────────────────────────────────────────
        # 25. LEDGER ENTRIES
        # ────────────────────────────────────────────────────────────────
        print("→ Ledger entries...")
        le_count = 0
        for i, wallet in enumerate(wallets[:12]):
            session.add(Ledger_Entry(
                wallet_id=wallet.wallet_id,
                entry_type=LedgerEntryType.CREDIT,
                amount=round(500 + i * 200, 2),
                reference_type=LedgerReferenceType.BOUNTY_PAYOUT if i < 6 else LedgerReferenceType.DEPOSIT,
                balance_after=float(wallet.current_balance),
            ))
            le_count += 1
        # debit entries
        for i, wallet in enumerate(wallets[:10]):
            session.add(Ledger_Entry(
                wallet_id=wallet.wallet_id,
                entry_type=LedgerEntryType.DEBIT,
                amount=round(200 + i * 50, 2),
                reference_type=LedgerReferenceType.WITHDRAWAL,
                balance_after=float(wallet.current_balance) - (200 + i * 50),
            ))
            le_count += 1
        session.flush()
        print(f"   {le_count} ledger entries ready.")

        # ────────────────────────────────────────────────────────────────
        # 26. INVOICES
        # ────────────────────────────────────────────────────────────────
        print("→ Invoices...")
        inv_statuses = [
            InvoiceStatus.PAID, InvoiceStatus.PAID, InvoiceStatus.SENT,
            InvoiceStatus.PAID, InvoiceStatus.DRAFT, InvoiceStatus.SENT,
            InvoiceStatus.PAID, InvoiceStatus.PAID, InvoiceStatus.OVERDUE,
            InvoiceStatus.PAID,
        ]
        invoices = []
        for i, rep in enumerate(reports):
            prog = programs[i % len(programs)]
            org = orgs[i % len(orgs)]
            total = round(3000 + i * 1500, 2)
            inv = Invoice(
                organization_id=org.organization_id,
                program_id=prog.program_id,
                report_id=rep.report_id,
                total_bug_count=rep.total_bugs_submitted,
                accepted_bug_count=max(1, rep.total_bugs_submitted - 1),
                total_bounty_amount=total,
                researcher_bounty_amount=round(total * 0.85, 2),
                currency="EGP",
                status=inv_statuses[i],
                paid_at=past(10) if inv_statuses[i] == InvoiceStatus.PAID else None,
            )
            session.add(inv)
            invoices.append(inv)
        session.flush()
        print(f"   {len(invoices)} invoices ready.")

        # ────────────────────────────────────────────────────────────────
        # 27. PAYMENTS
        # ────────────────────────────────────────────────────────────────
        print("→ Payments...")
        pay_methods = [
            (PaymentMethod.BANK_TRANSFER, None,             PaymentStatus.COMPLETED),
            (PaymentMethod.BANK_TRANSFER, None,             PaymentStatus.COMPLETED),
            (PaymentMethod.CREDIT_CARD,   CardType.VISA,    PaymentStatus.PENDING),
            (PaymentMethod.BANK_TRANSFER, None,             PaymentStatus.COMPLETED),
            (PaymentMethod.IBAN,          None,             PaymentStatus.HELD),
            (PaymentMethod.CREDIT_CARD,   CardType.MASTERCARD, PaymentStatus.PENDING),
            (PaymentMethod.BANK_TRANSFER, None,             PaymentStatus.COMPLETED),
            (PaymentMethod.CREDIT_CARD,   CardType.VISA,    PaymentStatus.COMPLETED),
            (PaymentMethod.BANK_TRANSFER, None,             PaymentStatus.FAILED),
            (PaymentMethod.BANK_TRANSFER, None,             PaymentStatus.COMPLETED),
        ]
        payments = []
        for inv, (method, card, pstatus) in zip(invoices, pay_methods):
            p = Payment(
                invoice_id=inv.invoice_id,
                amount=inv.total_bounty_amount,
                currency="EGP",
                payment_method=method,
                card_type=card,
                status=pstatus,
                transaction_reference=f"TXN-EG-{secrets.token_hex(6).upper()}",
                due_date=date.today() + timedelta(days=30),
            )
            session.add(p)
            payments.append(p)
        session.flush()
        print(f"   {len(payments)} payments ready.")

        # ────────────────────────────────────────────────────────────────
        # 28. BOUNTY PAYOUTS
        # ────────────────────────────────────────────────────────────────
        print("→ Bounty payouts...")
        bp_count = 0
        for i, (bug, inv) in enumerate(zip(bugs[:10], invoices)):
            res = researchers[i % len(researchers)]
            amount = round(1500 + i * 500, 2)
            session.add(Bounty_Payout(
                bug_id=bug.bug_id,
                invoice_id=inv.invoice_id,
                researcher_id=res.researcher_id,
                researcher_amount=amount,
                platform_fee=round(amount * 0.15, 2),
                currency="EGP",
            ))
            bp_count += 1
        session.flush()
        print(f"   {bp_count} bounty payouts ready.")

        # ────────────────────────────────────────────────────────────────
        # 29. WITHDRAWALS
        # ────────────────────────────────────────────────────────────────
        print("→ Withdrawals...")
        wd_statuses = [
            WithdrawalStatus.COMPLETED, WithdrawalStatus.COMPLETED, WithdrawalStatus.PROCESSING,
            WithdrawalStatus.COMPLETED, WithdrawalStatus.PENDING,   WithdrawalStatus.COMPLETED,
            WithdrawalStatus.COMPLETED, WithdrawalStatus.FAILED,    WithdrawalStatus.COMPLETED,
            WithdrawalStatus.PENDING,
        ]
        wd_methods = [
            WithdrawalMethod.BANK_TRANSFER, WithdrawalMethod.MOBILE_WALLET, WithdrawalMethod.BANK_TRANSFER,
            WithdrawalMethod.MOBILE_WALLET, WithdrawalMethod.BANK_TRANSFER,  WithdrawalMethod.BANK_TRANSFER,
            WithdrawalMethod.MOBILE_WALLET, WithdrawalMethod.BANK_TRANSFER,  WithdrawalMethod.MOBILE_WALLET,
            WithdrawalMethod.BANK_TRANSFER,
        ]
        eg_banks = [
            '{"bank": "بنك مصر", "account": "1234567890123", "iban": "EG12BMIS0001234567890123456"}',
            '{"wallet": "فودافون كاش", "phone": "+201001234567"}',
            '{"bank": "البنك الأهلي المصري", "account": "9876543210987", "iban": "EG12NBIN0001234567890987654"}',
            '{"wallet": "اورنج كاش", "phone": "+201112345678"}',
            '{"bank": "بنك القاهرة", "account": "5678901234567", "iban": "EG12CIRO0001234567890567890"}',
            '{"bank": "البنك التجاري الدولي", "account": "4567890123456", "iban": "EG12COMI0001234567890456789"}',
            '{"wallet": "اتصالات كاش", "phone": "+201223456789"}',
            '{"bank": "بنك فيصل الإسلامي", "account": "3456789012345", "iban": "EG12FAIS0001234567890345678"}',
            '{"wallet": "وي باي", "phone": "+201334567890"}',
            '{"bank": "بنك الإسكندرية", "account": "2345678901234", "iban": "EG12ABEG0001234567890234567"}',
        ]
        wd_count = 0
        for i, wallet in enumerate(wallets[:10]):
            session.add(Withdrawal(
                wallet_id=wallet.wallet_id,
                amount=round(500 + i * 250, 2),
                currency="EGP",
                status=wd_statuses[i],
                method=wd_methods[i],
                account_details=eg_banks[i],
                processed_at=past(7) if wd_statuses[i] == WithdrawalStatus.COMPLETED else None,
            ))
            wd_count += 1
        session.flush()
        print(f"   {wd_count} withdrawals ready.")

        # ────────────────────────────────────────────────────────────────
        # 30. REVIEWS
        # ────────────────────────────────────────────────────────────────
        print("→ Reviews...")
        review_comments = [
            "باحث ممتاز، تقارير واضحة ومفصلة مع خطوات استغلال موثقة.",
            "تواصل سريع ومهني، أوصي بالعمل معه في برامج مستقبلية.",
            "البرنامج منظم جيدًا والردود سريعة ومهنية من فريق الأمن.",
            "تجربة إيجابية، تم دفع المكافأة في الوقت المحدد.",
            "الباحث يحتاج لتحسين جودة التوثيق في التقارير.",
            "المنظمة تعاملت باحترافية عالية مع جميع التقارير المقدمة.",
            "تقرير شامل ودقيق، شكرًا على الجهد المبذول في الاكتشاف.",
            "نتمنى مزيدًا من التفاصيل التقنية في تقارير المستقبل.",
            "البرنامج يستحق الثقة والمشاركة، تجربة ممتازة بالكامل.",
            "الباحث متعاون ويستجيب بسرعة لطلبات التوضيح الإضافية.",
        ]
        reviews = []
        for i, rep in enumerate(reports):
            reviewer = r_users[(i + 1) % len(r_users)] if i % 2 == 0 else om_users[i % len(om_users)]
            rv = Review(
                report_id=rep.report_id,
                reviewer_user_id=reviewer.user_id,
                rating=max(3, 5 - (i % 3)),
                comment=review_comments[i],
                review_type=ReviewType.ORGANIZATION_REVIEWED if i % 2 == 0 else ReviewType.RESEARCHER_REVIEWED,
                is_disputed=(i == 4),
            )
            session.add(rv)
            reviews.append(rv)
        session.flush()
        print(f"   {len(reviews)} reviews ready.")

        # ────────────────────────────────────────────────────────────────
        # 31. DISPUTES
        # ────────────────────────────────────────────────────────────────
        print("→ Disputes...")
        dispute_reasons = [
            "المكافأة المقدمة لا تتناسب مع خطورة الثغرة الحرجة المكتشفة.",
            "تم رفض التقرير دون تقديم أسباب واضحة أو تقنية كافية.",
            "التقرير مكرر لكن الثغرة الأصلية لم تُصلح قبل تقريري.",
            "تم تصنيف الثغرة كمنخفضة الخطورة رغم تأثيرها الكبير على البيانات.",
            "لم يتم الرد على التقرير خلال المدة المحددة في سياسة البرنامج.",
            "تغيير حدة الثغرة بعد قبولها مما أثر على قيمة المكافأة.",
            "المنظمة لم تلتزم بسياسة الإفصاح المتفق عليها في البرنامج.",
            "تقرير مكتمل وموثق لكن تم تجاهله لأكثر من 60 يومًا.",
            "المكافأة لم تُصرف رغم إغلاق الثغرة وتأكيد القبول.",
            "طُلب مني تعديل التقرير لتقليل الخطورة بشكل غير مبرر.",
        ]
        dispute_statuses = [
            DisputeStatus.RESOLVED, DisputeStatus.UNDER_REVIEW, DisputeStatus.PENDING,
            DisputeStatus.RESOLVED, DisputeStatus.PENDING,       DisputeStatus.CLOSED,
            DisputeStatus.UNDER_REVIEW, DisputeStatus.PENDING,   DisputeStatus.RESOLVED,
            DisputeStatus.UNDER_REVIEW,
        ]
        for i, (reason, dstatus) in enumerate(zip(dispute_reasons, dispute_statuses)):
            creator = r_users[i % len(r_users)]
            rep = reports[i % len(reports)]
            rev = reviews[i % len(reviews)]
            admin = admins[i % len(admins)]
            session.add(Dispute(
                created_by_user_id=creator.user_id,
                report_id=rep.report_id,
                review_id=rev.review_id if i % 2 == 0 else None,
                reason=reason,
                admin_verdict=AdminVerdict.RESOLVED_RESEARCHER if dstatus == DisputeStatus.RESOLVED else None,
                resolution_note="تمت مراجعة النزاع وتم الحكم لصالح الباحث." if dstatus == DisputeStatus.RESOLVED else None,
                resolved_at=past(2) if dstatus == DisputeStatus.RESOLVED else None,
                resolved_by_admin_id=admin.admin_id if dstatus == DisputeStatus.RESOLVED else None,
                status=dstatus,
            ))
        session.flush()
        print(f"   {len(dispute_reasons)} disputes ready.")

        # ────────────────────────────────────────────────────────────────
        # 32. VERIFICATION DOCUMENTS
        # ────────────────────────────────────────────────────────────────
        print("→ Verification documents...")
        doc_types = [
            DocumentType.NATIONAL_ID, DocumentType.PASSPORT,    DocumentType.NATIONAL_ID,
            DocumentType.BUSINESS_REG, DocumentType.NATIONAL_ID, DocumentType.PASSPORT,
            DocumentType.NATIONAL_ID,  DocumentType.NATIONAL_ID, DocumentType.BUSINESS_REG,
            DocumentType.PASSPORT,
        ]
        vd_statuses = [
            VerificationStatus.APPROVED, VerificationStatus.APPROVED, VerificationStatus.PENDING,
            VerificationStatus.APPROVED, VerificationStatus.REJECTED,  VerificationStatus.APPROVED,
            VerificationStatus.PENDING,  VerificationStatus.APPROVED,  VerificationStatus.APPROVED,
            VerificationStatus.PENDING,
        ]
        admin_feedbacks = [None, None, None, None,
                           "الوثيقة المقدمة منتهية الصلاحية، يرجى تقديم وثيقة سارية.",
                           None, None, None, None, None]
        vd_count = 0
        all_users = r_users + om_users
        verifier = ad_users[0]
        for i in range(10):
            user = all_users[i % len(all_users)]
            dtype = doc_types[i]
            vstatus = vd_statuses[i]
            session.add(Verification_Document(
                user_id=user.user_id,
                file_path=f"/uploads/docs/{user.username}/{dtype.value.lower()}_{i+1}.pdf",
                document_type=dtype,
                verified_at=past(15) if vstatus == VerificationStatus.APPROVED else None,
                verified_by_user_id=verifier.user_id if vstatus == VerificationStatus.APPROVED else None,
                verification_status=vstatus,
                admin_feedback=admin_feedbacks[i],
            ))
            vd_count += 1
        session.flush()
        print(f"   {vd_count} verification documents ready.")

        # ────────────────────────────────────────────────────────────────
        # 33. AUDIT LOGS
        # ────────────────────────────────────────────────────────────────
        print("→ Audit logs...")
        audit_actions = [
            ("USER_LOGIN",            "user",                 '{"email": "ahmed.hassan@gmail.com"}',     '{"session": "created"}',                    "196.150.10.1"),
            ("REPORT_SUBMITTED",      "vulnerability_report", '{"status": "DRAFT"}',                    '{"status": "SUBMITTED"}',                   "196.150.10.2"),
            ("BUG_STATUS_CHANGED",    "bug",                  '{"status": "NEW"}',                      '{"status": "CONFIRMED"}',                   "196.150.10.3"),
            ("USER_REGISTERED",       "user",                 None,                                      '{"username": "sara.youssef"}',              "196.150.10.4"),
            ("PROGRAM_PUBLISHED",     "program",              '{"status": "DRAFT"}',                    '{"status": "PUBLISHED"}',                   "196.150.10.5"),
            ("INVOICE_PAID",          "invoice",              '{"status": "SENT"}',                     '{"status": "PAID"}',                        "196.150.10.6"),
            ("WITHDRAWAL_REQUESTED",  "withdrawal",           None,                                      '{"amount": "2000.00", "method": "BANK"}',   "196.150.10.7"),
            ("MFA_ENABLED",           "user",                 '{"mfa_enabled": false}',                 '{"mfa_enabled": true, "method": "TOTP"}',   "196.150.10.8"),
            ("ORG_VERIFIED",          "organization",         '{"verified_status": "PENDING"}',         '{"verified_status": "VERIFIED"}',           "196.150.10.9"),
            ("DISPUTE_RESOLVED",      "dispute",              '{"status": "UNDER_REVIEW"}',             '{"status": "RESOLVED"}',                    "196.150.10.10"),
            ("PASSWORD_CHANGED",      "user",                 None,                                      '{"password_updated": true}',                "196.150.10.11"),
            ("APPLICATION_SELECTED",  "application",          '{"status": "PENDING"}',                  '{"status": "SELECTED"}',                    "196.150.10.12"),
        ]
        al_count = 0
        for i, (action, entity, old_p, new_p, ip) in enumerate(audit_actions):
            user = r_users[i % len(r_users)]
            session.add(Audit_Log(
                user_id=user.user_id,
                action=action,
                target_entity=entity,
                ip_address=ip,
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                old_payload=json.loads(old_p) if old_p else None,
                new_payload=json.loads(new_p) if new_p else None,
            ))
            al_count += 1
        session.flush()
        print(f"   {al_count} audit logs ready.")

        # ────────────────────────────────────────────────────────────────
        # 34. RATE LIMITS
        # ────────────────────────────────────────────────────────────────
        print("→ Rate limits...")
        rl_action_types = [
            "LOGIN", "SUBMIT_REPORT", "REQUEST_OTP", "CHANGE_PASSWORD",
            "UPLOAD_FILE", "SEARCH", "API_CALL", "SEND_MESSAGE",
            "WITHDRAW_FUNDS", "SUBMIT_APPLICATION",
        ]
        rl_count = 0
        for i, action_type in enumerate(rl_action_types):
            user = r_users[i % len(r_users)]
            existing = session.query(Rate_Limit).filter_by(
                user_id=user.user_id, action_type=action_type
            ).first()
            if not existing:
                session.add(Rate_Limit(
                    user_id=user.user_id,
                    action_type=action_type,
                    attempt_count=i + 1,
                    last_attempt=past(hours=i),
                ))
                rl_count += 1
        session.flush()
        print(f"   {rl_count} rate limits ready.")

        # ────────────────────────────────────────────────────────────────
        # 35. ABUSE SCORES
        # ────────────────────────────────────────────────────────────────
        print("→ Abuse scores...")
        abuse_reasons = [
            "تقديم تقارير متكررة لثغرات غير صحيحة",
            "محاولات متعددة لاختبار نطاقات خارج النطاق",
            "إساءة استخدام واجهة API بطلبات مفرطة",
            "تقديم تقارير مكررة متعمد للحصول على مكافآت",
            None,
            None,
            None,
            None,
            None,
            None,
        ]
        abuse_scores_vals = [15, 25, 10, 30, 0, 0, 5, 0, 0, 0]
        as_count = 0
        # use st_users + ad_users for abuse scores (different from rate_limit users)
        abuse_target_users = om_users[:8] + st_users[:2]
        for i, user in enumerate(abuse_target_users):
            existing = session.query(Abuse_Score).filter_by(user_id=user.user_id).first()
            if not existing:
                session.add(Abuse_Score(
                    user_id=user.user_id,
                    score=abuse_scores_vals[i],
                    reason=abuse_reasons[i],
                ))
                as_count += 1
        session.flush()
        print(f"   {as_count} abuse scores ready.")

        # ────────────────────────────────────────────────────────────────
        # COMMIT
        # ────────────────────────────────────────────────────────────────
        session.commit()
        print()
        print("=" * 60)
        print("✓ Egyptian test data seeded successfully!")
        print("=" * 60)
        print(f"  Credentials for all test users: Test@1234")
        print(f"  Researcher example : ahmed.hassan@gmail.com")
        print(f"  Org member example : karim.mansour@cairtech.com")
        print(f"  Staff example      : eslam.nabil@cypher.platform")
        print(f"  Admin example      : admin.cairo@cypher.platform")
        print("=" * 60)

    except Exception as e:
        session.rollback()
        print(f"\nFAILED: {e}")
        traceback.print_exc()
    finally:
        session.close()


if __name__ == "__main__":
    seed_egyptian_data()
