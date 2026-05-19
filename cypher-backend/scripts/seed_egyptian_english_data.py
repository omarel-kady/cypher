from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import json
import secrets
import uuid

from sqlalchemy import text

from app.database import SessionLocal
from app.utils.security import hash_password


PASSWORD = "Test@1234"


def now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def days_ago(days):
    return now() - timedelta(days=days)


def scalar(session, sql, params):
    return session.execute(text(sql), params).scalar()


def get_or_create_user(session, username, email, full_name, phone_number, user_type):
    user_id = scalar(session, 'SELECT user_id FROM "user" WHERE email = :email', {"email": email})
    payload = {
        "username": username,
        "email": email,
        "full_name": full_name,
        "phone_number": phone_number,
        "user_type": user_type,
        "updated_at": now(),
    }
    if user_id:
        payload["user_id"] = user_id
        session.execute(
            text(
                """
                UPDATE "user"
                SET username = :username,
                    full_name = :full_name,
                    phone_number = :phone_number,
                    user_type = :user_type,
                    is_active = true,
                    is_verified = true,
                    phone_verified = true,
                    notification_preference = 'EMAIL',
                    updated_at = :updated_at
                WHERE user_id = :user_id
                """
            ),
            payload,
        )
        return user_id

    user_id = str(uuid.uuid4())
    payload.update(
        {
            "user_id": user_id,
            "password_hash": hash_password(PASSWORD),
            "created_at": now(),
        }
    )
    session.execute(
        text(
            """
            INSERT INTO "user" (
                user_id, email, password_hash, full_name, username, phone_number,
                mfa_enabled, notification_preference, is_active, is_verified,
                abuse_score, created_at, updated_at, user_type, phone_verified,
                mfa_otp_attempts
            ) VALUES (
                :user_id, :email, :password_hash, :full_name, :username, :phone_number,
                false, 'EMAIL', true, true,
                0, :created_at, :updated_at, :user_type, true,
                0
            )
            """
        ),
        payload,
    )
    return user_id


def get_or_create_researcher(session, user_id, profile):
    researcher_id = scalar(
        session,
        'SELECT researcher_id FROM "researcher" WHERE user_id = :user_id',
        {"user_id": user_id},
    )
    payload = {
        "user_id": user_id,
        "bio": profile["bio"],
        "country": "Egypt",
        "expertise_area": profile["expertise_area"],
        "reputation_score": profile["reputation_score"],
        "total_earnings": profile["total_earnings"],
        "date_of_birth": profile["date_of_birth"],
        "nationality": "Egyptian",
        "kyc_address": profile["kyc_address"],
        "hacking_activity_frequency": profile["hacking_activity_frequency"],
        "experience_level": profile["experience_level"],
        "opportunity_types": json.dumps(profile["opportunity_types"]),
        "skills_json": json.dumps(profile["skills_json"]),
        "skills_bio": profile["skills_bio"],
        "technology_skills": json.dumps(profile["technology_skills"]),
        "asset_types": json.dumps(profile["asset_types"]),
        "vulnerability_types": json.dumps(profile["vulnerability_types"]),
        "certifications": json.dumps(profile["certifications"]),
        "onboarding_completed": True,
        "open_to_collaboration": True,
    }
    if researcher_id:
        payload["researcher_id"] = researcher_id
        session.execute(
            text(
                """
                UPDATE "researcher"
                SET bio = :bio,
                    country = :country,
                    expertise_area = :expertise_area,
                    reputation_score = :reputation_score,
                    total_earnings = :total_earnings,
                    date_of_birth = :date_of_birth,
                    nationality = :nationality,
                    kyc_address = :kyc_address,
                    hacking_activity_frequency = :hacking_activity_frequency,
                    experience_level = :experience_level,
                    opportunity_types = CAST(:opportunity_types AS json),
                    skills_json = CAST(:skills_json AS json),
                    skills_bio = :skills_bio,
                    technology_skills = CAST(:technology_skills AS json),
                    asset_types = CAST(:asset_types AS json),
                    vulnerability_types = CAST(:vulnerability_types AS json),
                    certifications = CAST(:certifications AS json),
                    onboarding_completed = :onboarding_completed,
                    open_to_collaboration = :open_to_collaboration
                WHERE researcher_id = :researcher_id
                """
            ),
            payload,
        )
        return researcher_id

    researcher_id = str(uuid.uuid4())
    payload["researcher_id"] = researcher_id
    session.execute(
        text(
            """
            INSERT INTO "researcher" (
                researcher_id, user_id, bio, country, expertise_area,
                reputation_score, total_earnings, date_of_birth, nationality,
                kyc_address, hacking_activity_frequency, experience_level,
                opportunity_types, skills_json, skills_bio, technology_skills,
                asset_types, vulnerability_types, certifications,
                onboarding_completed, open_to_collaboration
            ) VALUES (
                :researcher_id, :user_id, :bio, :country, :expertise_area,
                :reputation_score, :total_earnings, :date_of_birth, :nationality,
                :kyc_address, :hacking_activity_frequency, :experience_level,
                CAST(:opportunity_types AS json), CAST(:skills_json AS json), :skills_bio, CAST(:technology_skills AS json),
                CAST(:asset_types AS json), CAST(:vulnerability_types AS json), CAST(:certifications AS json),
                :onboarding_completed, :open_to_collaboration
            )
            """
        ),
        payload,
    )
    return researcher_id


def get_or_create_staff(session, user_id, staff_type):
    staff_id = scalar(session, 'SELECT staff_id FROM "staff" WHERE user_id = :user_id', {"user_id": user_id})
    payload = {
        "user_id": user_id,
        "staff_type": staff_type,
        "hire_date": days_ago(120),
        "current_load": 6,
        "total_reviewed": 24,
        "role": "MEMBER",
        "permission_level": "WRITE",
    }
    if staff_id:
        payload["staff_id"] = staff_id
        session.execute(
            text(
                """
                UPDATE "staff"
                SET staff_type = :staff_type,
                    hire_date = :hire_date,
                    is_active = true,
                    current_load = :current_load,
                    total_reviewed = :total_reviewed,
                    role = :role,
                    permission_level = :permission_level
                WHERE staff_id = :staff_id
                """
            ),
            payload,
        )
        return staff_id

    staff_id = str(uuid.uuid4())
    payload["staff_id"] = staff_id
    session.execute(
        text(
            """
            INSERT INTO "staff" (
                staff_id, user_id, staff_type, hire_date, is_active,
                current_load, total_reviewed, role, permission_level
            ) VALUES (
                :staff_id, :user_id, :staff_type, :hire_date, true,
                :current_load, :total_reviewed, :role, :permission_level
            )
            """
        ),
        payload,
    )
    return staff_id


def get_or_create_admin(session, user_id, admin_level):
    admin_id = scalar(session, 'SELECT admin_id FROM "admin" WHERE user_id = :user_id', {"user_id": user_id})
    if admin_id:
        session.execute(
            text('UPDATE "admin" SET admin_level = :admin_level WHERE admin_id = :admin_id'),
            {"admin_level": admin_level, "admin_id": admin_id},
        )
        return admin_id

    admin_id = str(uuid.uuid4())
    session.execute(
        text('INSERT INTO "admin" (admin_id, user_id, admin_level) VALUES (:admin_id, :user_id, :admin_level)'),
        {"admin_id": admin_id, "user_id": user_id, "admin_level": admin_level},
    )
    return admin_id


def get_or_create_organization(session, owner_id, spec):
    organization_id = scalar(
        session,
        'SELECT organization_id FROM "organization" WHERE name = :name',
        {"name": spec["name"]},
    )
    payload = {
        "owner_id": owner_id,
        "name": spec["name"],
        "description": spec["description"],
        "website": spec["website"],
        "industry": spec["industry"],
        "country": "Egypt",
        "reputation_score": Decimal("4.55"),
        "updated_at": now(),
        "verified_status": "VERIFIED",
        "legal_company_name": spec["name"],
        "billing_contact_email": spec["billing_contact_email"],
        "registered_address": spec["registered_address"],
        "legal_representative_name": spec["legal_representative_name"],
        "tax_id": spec["tax_id"],
    }
    if organization_id:
        payload["organization_id"] = organization_id
        session.execute(
            text(
                """
                UPDATE "organization"
                SET owner_id = :owner_id,
                    description = :description,
                    website = :website,
                    industry = :industry,
                    country = :country,
                    reputation_score = :reputation_score,
                    updated_at = :updated_at,
                    verified_status = :verified_status,
                    legal_company_name = :legal_company_name,
                    billing_contact_email = :billing_contact_email,
                    registered_address = :registered_address,
                    legal_representative_name = :legal_representative_name,
                    tax_id = :tax_id,
                    onboarding_completed = true
                WHERE organization_id = :organization_id
                """
            ),
            payload,
        )
        return organization_id

    organization_id = str(uuid.uuid4())
    payload["organization_id"] = organization_id
    payload["created_at"] = now()
    session.execute(
        text(
            """
            INSERT INTO "organization" (
                organization_id, owner_id, name, description, website, industry, country,
                reputation_score, created_at, updated_at, verified_status,
                registered_address, legal_representative_name, legal_company_name,
                billing_contact_email, tax_id, onboarding_completed
            ) VALUES (
                :organization_id, :owner_id, :name, :description, :website, :industry, :country,
                :reputation_score, :created_at, :updated_at, :verified_status,
                :registered_address, :legal_representative_name, :legal_company_name,
                :billing_contact_email, :tax_id, true
            )
            """
        ),
        payload,
    )
    return organization_id


def ensure_org_member(session, organization_id, user_id, is_owner):
    exists = scalar(
        session,
        """
        SELECT member_id FROM "organization_member"
        WHERE organization_id = :organization_id AND user_id = :user_id
        """,
        {"organization_id": organization_id, "user_id": user_id},
    )
    if exists:
        session.execute(
            text(
                """
                UPDATE "organization_member"
                SET is_active = true,
                    is_owner = :is_owner
                WHERE member_id = :member_id
                """
            ),
            {"is_owner": is_owner, "member_id": exists},
        )
        return

    next_member_id = scalar(
        session,
        'SELECT COALESCE(MAX(member_id), 0) + 1 FROM "organization_member"',
        {},
    )
    session.execute(
        text(
            """
            INSERT INTO "organization_member" (
                member_id, organization_id, user_id, joined_at, is_active, is_owner
            ) VALUES (
                :member_id, :organization_id, :user_id, :joined_at, true, :is_owner
            )
            """
        ),
        {
            "member_id": next_member_id,
            "organization_id": organization_id,
            "user_id": user_id,
            "joined_at": now(),
            "is_owner": is_owner,
        },
    )


def get_or_create_program(session, organization_id, spec):
    program_id = scalar(session, 'SELECT program_id FROM "program" WHERE title = :title', {"title": spec["title"]})
    payload = {
        "organization_id": organization_id,
        "title": spec["title"],
        "description": spec["description"],
        "tags": json.dumps(spec.get("tags", [])),
        "program_type": spec.get("program_type", "WEB"),
        "start_date": date.today() - timedelta(days=20),
        "end_date": date.today() + timedelta(days=160),
        "updated_at": now(),
        "status": spec["status"],
        "visibility": spec["visibility"],
    }
    if program_id:
        payload["program_id"] = program_id
        session.execute(
            text(
                """
                UPDATE "program"
                SET organization_id = :organization_id,
                    description = :description,
                    tags = :tags,
                    program_type = :program_type,
                    start_date = :start_date,
                    end_date = :end_date,
                    updated_at = :updated_at,
                    status = :status,
                    visibility = :visibility
                WHERE program_id = :program_id
                """
            ),
            payload,
        )
        return program_id

    program_id = str(uuid.uuid4())
    payload["program_id"] = program_id
    payload["created_at"] = now()
    session.execute(
        text(
            """
            INSERT INTO "program" (
                program_id, organization_id, title, description, tags, program_type, start_date, end_date,
                created_at, updated_at, status, visibility
            ) VALUES (
                :program_id, :organization_id, :title, :description, :tags, :program_type, :start_date, :end_date,
                :created_at, :updated_at, :status, :visibility
            )
            """
        ),
        payload,
    )
    return program_id


def upsert_program_details(session, program_id, spec):
    setting_id = scalar(session, 'SELECT setting_id FROM "program_setting" WHERE program_id = :program_id', {"program_id": program_id})
    setting_payload = {
        "program_id": program_id,
        "reward_range": spec.get("reward_range", "TBD"),
        "disclosure_policy": spec.get("disclosure_policy", "Submit reports in English with impact, reproduction steps, and a concise proof of concept."),
        "testing_limitation": spec.get("testing_limitation", "No denial of service, no physical attacks, and no testing of third-party infrastructure."),
        "allow_duplicates": spec.get("allow_duplicates", False),
        "allow_public_disclosure": spec.get("allow_public_disclosure", False),
        "safe_harbor": spec.get("safe_harbor", True),
        "max_submissions_per_researcher": spec.get("max_submissions_per_researcher"),
        "sla_initial_response_days": spec.get("sla_initial_response_days", 2),
        "sla_resolution_days": spec.get("sla_resolution_days", 14),
    }
    if setting_id:
        setting_payload["setting_id"] = setting_id
        session.execute(
            text(
                """
                UPDATE "program_setting"
                SET reward_range = :reward_range,
                    disclosure_policy = :disclosure_policy,
                    testing_limitation = :testing_limitation,
                    allow_duplicates = :allow_duplicates,
                    allow_public_disclosure = :allow_public_disclosure,
                    safe_harbor = :safe_harbor,
                    max_submissions_per_researcher = :max_submissions_per_researcher,
                    sla_initial_response_days = :sla_initial_response_days,
                    sla_resolution_days = :sla_resolution_days
                WHERE setting_id = :setting_id
                """
            ),
            setting_payload,
        )
    else:
        setting_payload["setting_id"] = str(uuid.uuid4())
        session.execute(
            text(
                """
                INSERT INTO "program_setting" (
                    setting_id, program_id, reward_range, disclosure_policy,
                    testing_limitation, allow_duplicates, allow_public_disclosure,
                    safe_harbor, max_submissions_per_researcher,
                    sla_initial_response_days, sla_resolution_days
                ) VALUES (
                    :setting_id, :program_id, :reward_range, :disclosure_policy,
                    :testing_limitation, :allow_duplicates, :allow_public_disclosure,
                    :safe_harbor, :max_submissions_per_researcher,
                    :sla_initial_response_days, :sla_resolution_days
                )
                """
            ),
            setting_payload,
        )

    config_id = scalar(session, 'SELECT config_id FROM "program_reward_config" WHERE program_id = :program_id', {"program_id": program_id})
    config_payload = {
        "program_id": program_id,
        "low_bounty_min": Decimal("2500.00"),
        "low_bounty_max": Decimal("5000.00"),
        "medium_bounty_min": Decimal("5000.00"),
        "medium_bounty_max": Decimal("12000.00"),
        "high_bounty_min": Decimal("12000.00"),
        "high_bounty_max": Decimal("25000.00"),
        "critical_bounty_min": Decimal("25000.00"),
        "critical_bounty_max": Decimal("50000.00"),
    }
    if config_id:
        config_payload["config_id"] = config_id
        session.execute(
            text(
                """
                UPDATE "program_reward_config"
                SET low_bounty_min = :low_bounty_min,
                    low_bounty_max = :low_bounty_max,
                    medium_bounty_min = :medium_bounty_min,
                    medium_bounty_max = :medium_bounty_max,
                    high_bounty_min = :high_bounty_min,
                    high_bounty_max = :high_bounty_max,
                    critical_bounty_min = :critical_bounty_min,
                    critical_bounty_max = :critical_bounty_max
                WHERE config_id = :config_id
                """
            ),
            config_payload,
        )
    else:
        config_payload["config_id"] = str(uuid.uuid4())
        session.execute(
            text(
                """
                INSERT INTO "program_reward_config" (
                    config_id, program_id, low_bounty_min, low_bounty_max,
                    medium_bounty_min, medium_bounty_max, high_bounty_min, high_bounty_max,
                    critical_bounty_min, critical_bounty_max
                ) VALUES (
                    :config_id, :program_id, :low_bounty_min, :low_bounty_max,
                    :medium_bounty_min, :medium_bounty_max, :high_bounty_min, :high_bounty_max,
                    :critical_bounty_min, :critical_bounty_max
                )
                """
            ),
            config_payload,
        )

    for asset in spec["scope_assets"]:
        # Simple heuristic to determine asset type from identifier if not provided
        asset_type = "URL"
        if "*" in asset: asset_type = "WILDCARD"
        elif "/" in asset and "." not in asset: asset_type = "API"
        elif any(x in asset.lower() for x in [".apk", ".ipa", "app"]): asset_type = "MOBILE"
        elif any(c.isdigit() for c in asset) and asset.count('.') == 3: asset_type = "IP"

        scope_id = scalar(
            session,
            """
            SELECT scope_id FROM "scope"
            WHERE program_id = :program_id AND asset_identifier = :asset_identifier
            """,
            {"program_id": program_id, "asset_identifier": asset},
        )
        scope_payload = {
            "program_id": program_id,
            "asset_identifier": asset,
            "asset_type": asset_type,
            "instruction_notes": "Use test accounts only and avoid noisy automation.",
        }
        if scope_id:
            scope_payload["scope_id"] = scope_id
            session.execute(
                text(
                    """
                    UPDATE "scope"
                    SET asset_type = :asset_type,
                        instruction_notes = :instruction_notes,
                        is_in_scope = true
                    WHERE scope_id = :scope_id
                    """
                ),
                scope_payload,
            )
        else:
            scope_payload["scope_id"] = str(uuid.uuid4())
            session.execute(
                text(
                    """
                    INSERT INTO "scope" (
                        scope_id, program_id, asset_identifier, asset_type, instruction_notes, is_in_scope
                    ) VALUES (
                        :scope_id, :program_id, :asset_identifier, :asset_type, :instruction_notes, true
                    )
                    """
                ),
                scope_payload,
            )


def upsert_application(session, program_id, researcher_id, reviewer_user_id, cover_letter, status):
    application_id = scalar(
        session,
        """
        SELECT application_id FROM "application"
        WHERE program_id = :program_id AND researcher_id = :researcher_id
        """,
        {"program_id": program_id, "researcher_id": researcher_id},
    )
    payload = {
        "program_id": program_id,
        "researcher_id": researcher_id,
        "status": status,
        "cover_letter": cover_letter,
        "created_at": days_ago(15),
        "reviewed_at": days_ago(8),
        "reviewed_by_user_id": reviewer_user_id,
        "notes": "Strong fit for English-language triage and clear reproduction steps.",
    }
    if application_id:
        payload["application_id"] = application_id
        session.execute(
            text(
                """
                UPDATE "application"
                SET status = :status,
                    cover_letter = :cover_letter,
                    reviewed_at = :reviewed_at,
                    reviewed_by_user_id = :reviewed_by_user_id,
                    notes = :notes
                WHERE application_id = :application_id
                """
            ),
            payload,
        )
        return

    payload["application_id"] = str(uuid.uuid4())
    session.execute(
        text(
            """
            INSERT INTO "application" (
                application_id, program_id, researcher_id, status, cover_letter,
                created_at, reviewed_at, reviewed_by_user_id, notes
            ) VALUES (
                :application_id, :program_id, :researcher_id, :status, :cover_letter,
                :created_at, :reviewed_at, :reviewed_by_user_id, :notes
            )
            """
        ),
        payload,
    )


def upsert_program_researcher(session, program_id, researcher_id, username, idx, nda_status="SIGNED", joined_at=None):
    if joined_at is None:
        joined_at = days_ago(7)
    program_researcher_id = scalar(
        session,
        """
        SELECT program_researcher_id FROM "program_researcher"
        WHERE program_id = :program_id AND researcher_id = :researcher_id
        """,
        {"program_id": program_id, "researcher_id": researcher_id},
    )
    payload = {
        "program_id": program_id,
        "researcher_id": researcher_id,
        "joined_at": joined_at,
        "status": "ACTIVE",
        "nda_status": nda_status,
        "nda_file_path": f"/uploads/nda/{username}.pdf" if nda_status == "SIGNED" else None,
        "nda_signed_at": days_ago(6) if nda_status == "SIGNED" else None,
        "vpn_username": f"eng-eg-{username[-12:]}",
        "assigned_ip_address": f"10.88.0.{idx + 20}",
        "vpn_password": secrets.token_urlsafe(10),
        "testing_totp_secret": secrets.token_hex(10),
        "mfa_confirmed": True,
        "identity_revealed": True,
        "signer_ip": f"197.46.11.{idx + 10}",
        "document_hash": secrets.token_hex(32),
    }
    if program_researcher_id:
        payload["program_researcher_id"] = program_researcher_id
        session.execute(
            text(
                """
                UPDATE "program_researcher"
                SET status = :status,
                    nda_status = :nda_status,
                    nda_file_path = :nda_file_path,
                    nda_signed_at = :nda_signed_at,
                    vpn_username = :vpn_username,
                    assigned_ip_address = :assigned_ip_address,
                    vpn_password = :vpn_password,
                    testing_totp_secret = :testing_totp_secret,
                    mfa_confirmed = :mfa_confirmed,
                    identity_revealed = :identity_revealed,
                    signer_ip = :signer_ip,
                    document_hash = :document_hash
                WHERE program_researcher_id = :program_researcher_id
                """
            ),
            payload,
        )
        return

    payload["program_researcher_id"] = str(uuid.uuid4())
    session.execute(
        text(
            """
            INSERT INTO "program_researcher" (
                program_researcher_id, program_id, researcher_id, joined_at, status,
                nda_status, nda_file_path, nda_signed_at, vpn_username, assigned_ip_address,
                vpn_password, testing_totp_secret, mfa_confirmed, identity_revealed,
                signer_ip, document_hash
            ) VALUES (
                :program_researcher_id, :program_id, :researcher_id, :joined_at, :status,
                :nda_status, :nda_file_path, :nda_signed_at, :vpn_username, :assigned_ip_address,
                :vpn_password, :testing_totp_secret, :mfa_confirmed, :identity_revealed,
                :signer_ip, :document_hash
            )
            """
        ),
        payload,
    )


def upsert_report_and_bug(session, program_id, researcher_id, staff_id, report_spec, idx):
    report_id = scalar(
        session,
        """
        SELECT report_id FROM "vulnerability_report"
        WHERE program_id = :program_id AND title = :title
        """,
        {"program_id": program_id, "title": report_spec["title"]},
    )
    report_payload = {
        "program_id": program_id,
        "researcher_id": researcher_id,
        "title": report_spec["title"],
        "overview": report_spec["overview"],
        "total_bugs_submitted": 1,
        "created_at": days_ago(14 - idx),
        "submitted_at": days_ago(13 - idx),
        "updated_at": now(),
        "status": report_spec["status"],
        "assigned_staff_id": staff_id,
    }
    if report_id:
        report_payload["report_id"] = report_id
        session.execute(
            text(
                """
                UPDATE "vulnerability_report"
                SET researcher_id = :researcher_id,
                    overview = :overview,
                    total_bugs_submitted = :total_bugs_submitted,
                    submitted_at = :submitted_at,
                    updated_at = :updated_at,
                    status = :status,
                    assigned_staff_id = :assigned_staff_id
                WHERE report_id = :report_id
                """
            ),
            report_payload,
        )
    else:
        report_id = str(uuid.uuid4())
        report_payload["report_id"] = report_id
        session.execute(
            text(
                """
                INSERT INTO "vulnerability_report" (
                    report_id, researcher_id, program_id, title, overview, total_bugs_submitted,
                    created_at, submitted_at, updated_at, status, is_locked, assigned_staff_id
                ) VALUES (
                    :report_id, :researcher_id, :program_id, :title, :overview, :total_bugs_submitted,
                    :created_at, :submitted_at, :updated_at, :status, false, :assigned_staff_id
                )
                """
            ),
            report_payload,
        )

    bug_id = scalar(session, 'SELECT bug_id FROM "bug" WHERE report_id = :report_id', {"report_id": report_id})
    bug_payload = {
        "report_id": report_id,
        "bug_title": report_spec["title"],
        "bug_type": report_spec["bug_type"],
        "bug_description": report_spec["overview"],
        "affected_component": report_spec["affected_component"],
        "reproduction_steps": report_spec["reproduction_steps"],
        "reported_severity": report_spec["severity"],
        "final_severity": report_spec["severity"],
        "final_cvss_score": report_spec["cvss"],
        "status": report_spec["bug_status"],
        "created_at": days_ago(14 - idx),
        "finalized_at": days_ago(5) if report_spec["bug_status"] == "CONFIRMED" else None,
        "cwe_type": report_spec["cwe_type"],
        "endpoint_url": report_spec["endpoint_url"],
        "contributed_to_training": idx % 2 == 0,
        "bug_summary": report_spec["summary"],
        "asset_domain": report_spec["asset_domain"],
        "vulnerable_parameter": report_spec["vulnerable_parameter"],
        "poc_details": report_spec["poc_details"],
        "impact": report_spec["impact"],
        "recommendation": report_spec["recommendation"],
    }
    if bug_id:
        bug_payload["bug_id"] = bug_id
        session.execute(
            text(
                """
                UPDATE "bug"
                SET bug_title = :bug_title,
                    bug_type = :bug_type,
                    bug_description = :bug_description,
                    affected_component = :affected_component,
                    reproduction_steps = :reproduction_steps,
                    reported_severity = :reported_severity,
                    final_severity = :final_severity,
                    final_cvss_score = :final_cvss_score,
                    status = :status,
                    finalized_at = :finalized_at,
                    cwe_type = :cwe_type,
                    endpoint_url = :endpoint_url,
                    contributed_to_training = :contributed_to_training,
                    bug_summary = :bug_summary,
                    asset_domain = :asset_domain,
                    vulnerable_parameter = :vulnerable_parameter,
                    poc_details = :poc_details,
                    impact = :impact,
                    recommendation = :recommendation
                WHERE bug_id = :bug_id
                """
            ),
            bug_payload,
        )
    else:
        bug_payload["bug_id"] = str(uuid.uuid4())
        session.execute(
            text(
                """
                INSERT INTO "bug" (
                    bug_id, report_id, bug_title, bug_type, bug_description, affected_component,
                    reproduction_steps, reported_severity, final_severity, final_cvss_score,
                    status, created_at, finalized_at, cwe_type, endpoint_url, contributed_to_training,
                    bug_summary, asset_domain, vulnerable_parameter, poc_details, impact, recommendation
                ) VALUES (
                    :bug_id, :report_id, :bug_title, :bug_type, :bug_description, :affected_component,
                    :reproduction_steps, :reported_severity, :final_severity, :final_cvss_score,
                    :status, :created_at, :finalized_at, :cwe_type, :endpoint_url, :contributed_to_training,
                    :bug_summary, :asset_domain, :vulnerable_parameter, :poc_details, :impact, :recommendation
                )
                """
            ),
            bug_payload,
        )


def upsert_wallet_and_withdrawal(session, user_id, amount, withdrawal_details, idx):
    wallet_id = scalar(session, 'SELECT wallet_id FROM "wallet" WHERE user_id = :user_id', {"user_id": user_id})
    wallet_payload = {
        "user_id": user_id,
        "current_balance": amount,
        "last_updated_at": now(),
    }
    if wallet_id:
        wallet_payload["wallet_id"] = wallet_id
        session.execute(
            text(
                """
                UPDATE "wallet"
                SET current_balance = :current_balance,
                    currency_code = 'EGP',
                    last_updated_at = :last_updated_at,
                    is_active = true
                WHERE wallet_id = :wallet_id
                """
            ),
            wallet_payload,
        )
    else:
        wallet_id = str(uuid.uuid4())
        wallet_payload["wallet_id"] = wallet_id
        session.execute(
            text(
                """
                INSERT INTO "wallet" (
                    wallet_id, user_id, current_balance, currency_code, last_updated_at, is_active
                ) VALUES (
                    :wallet_id, :user_id, :current_balance, 'EGP', :last_updated_at, true
                )
                """
            ),
            wallet_payload,
        )

    ledger_id = scalar(
        session,
        """
        SELECT ledger_id FROM "ledger_entry"
        WHERE wallet_id = :wallet_id AND reference_type = 'DEPOSIT'
        """,
        {"wallet_id": wallet_id},
    )
    ledger_payload = {
        "wallet_id": wallet_id,
        "amount": amount,
        "balance_after": amount,
    }
    if ledger_id:
        ledger_payload["ledger_id"] = ledger_id
        session.execute(
            text(
                """
                UPDATE "ledger_entry"
                SET amount = :amount,
                    balance_after = :balance_after
                WHERE ledger_id = :ledger_id
                """
            ),
            ledger_payload,
        )
    else:
        ledger_payload["ledger_id"] = str(uuid.uuid4())
        ledger_payload["reference_id"] = str(uuid.uuid4())
        session.execute(
            text(
                """
                INSERT INTO "ledger_entry" (
                    ledger_id, wallet_id, entry_type, amount, reference_type,
                    reference_id, balance_after, created_at
                ) VALUES (
                    :ledger_id, :wallet_id, 'CREDIT', :amount, 'DEPOSIT',
                    :reference_id, :balance_after, :created_at
                )
                """
            ),
            {**ledger_payload, "created_at": now()},
        )

    withdrawal_id = scalar(session, 'SELECT withdrawal_id FROM "withdrawal" WHERE wallet_id = :wallet_id', {"wallet_id": wallet_id})
    withdrawal_payload = {
        "wallet_id": wallet_id,
        "amount": Decimal(str(500 + idx * 150)),
        "account_details": json.dumps(withdrawal_details),
        "processed_at": days_ago(2) if idx % 2 == 0 else None,
        "status": "COMPLETED" if idx % 2 == 0 else "PENDING",
        "method": "BANK_TRANSFER" if idx % 2 == 0 else "MOBILE_WALLET",
    }
    if withdrawal_id:
        withdrawal_payload["withdrawal_id"] = withdrawal_id
        session.execute(
            text(
                """
                UPDATE "withdrawal"
                SET amount = :amount,
                    currency = 'EGP',
                    status = :status,
                    method = :method,
                    account_details = :account_details,
                    processed_at = :processed_at
                WHERE withdrawal_id = :withdrawal_id
                """
            ),
            withdrawal_payload,
        )
    else:
        withdrawal_payload["withdrawal_id"] = str(uuid.uuid4())
        session.execute(
            text(
                """
                INSERT INTO "withdrawal" (
                    withdrawal_id, wallet_id, amount, currency, status, method,
                    account_details, created_at, processed_at
                ) VALUES (
                    :withdrawal_id, :wallet_id, :amount, 'EGP', :status, :method,
                    :account_details, :created_at, :processed_at
                )
                """
            ),
            {**withdrawal_payload, "created_at": now()},
        )


def main():
    session = SessionLocal()
    try:
        print("Seeding Egyptian English test data...")

        for code, name, symbol in [
            ("EGP", "Egyptian Pound", "EGP"),
            ("USD", "US Dollar", "$"),
            ("EUR", "Euro", "EUR"),
        ]:
            exists = scalar(session, 'SELECT currency_code FROM "currency" WHERE currency_code = :code', {"code": code})
            if not exists:
                session.execute(
                    text('INSERT INTO "currency" (currency_code, name, symbol) VALUES (:code, :name, :symbol)'),
                    {"code": code, "name": name, "symbol": symbol},
                )

        researcher_specs = [
            {
                "username": "eng.eg.ahmed.hassan",
                "email": "ahmed.hassan.eng@cypher-test.com",
                "full_name": "Ahmed Hassan",
                "phone": "+201001234560",
                "bio": "Application security researcher from Cairo who writes crisp English reports for fintech targets.",
                "expertise_area": "API Security, Access Control",
                "reputation_score": 820,
                "total_earnings": "13250.00",
                "date_of_birth": date(1994, 2, 14),
                "kyc_address": "Nasr City, Cairo, Egypt",
                "hacking_activity_frequency": "Weekly",
                "experience_level": "Advanced",
                "opportunity_types": ["Private Programs", "Public Programs"],
                "skills_json": ["API Testing", "Authorization", "Business Logic"],
                "skills_bio": "Focuses on auth bypass, payment abuse, and tenant isolation issues.",
                "technology_skills": ["React", "Node.js", "PostgreSQL"],
                "asset_types": ["Web App", "API"],
                "vulnerability_types": ["IDOR", "Privilege Escalation", "Authentication Bypass"],
                "certifications": ["eJPT", "OSWE Prep"],
            },
            {
                "username": "eng.eg.salma.nabil",
                "email": "salma.nabil.eng@cypher-test.com",
                "full_name": "Salma Nabil",
                "phone": "+201001234561",
                "bio": "Alexandria-based bug bounty hunter experienced in cloud misconfiguration and SSRF validation.",
                "expertise_area": "SSRF, Cloud Security",
                "reputation_score": 760,
                "total_earnings": "11800.00",
                "date_of_birth": date(1996, 7, 3),
                "kyc_address": "Smouha, Alexandria, Egypt",
                "hacking_activity_frequency": "Daily",
                "experience_level": "Advanced",
                "opportunity_types": ["Private Programs"],
                "skills_json": ["SSRF", "AWS", "Recon"],
                "skills_bio": "Enjoys tracing cloud trust boundaries and server-side integrations.",
                "technology_skills": ["AWS", "Python", "Terraform"],
                "asset_types": ["Cloud App", "API"],
                "vulnerability_types": ["SSRF", "Sensitive Data Exposure"],
                "certifications": ["AWS CCP"],
            },
            {
                "username": "eng.eg.omar.fathy",
                "email": "omar.fathy.eng@cypher-test.com",
                "full_name": "Omar Fathy",
                "phone": "+201001234562",
                "bio": "Web and mobile tester who specializes in session handling and identity workflows.",
                "expertise_area": "Mobile Security, Session Management",
                "reputation_score": 710,
                "total_earnings": "10400.00",
                "date_of_birth": date(1993, 11, 23),
                "kyc_address": "Dokki, Giza, Egypt",
                "hacking_activity_frequency": "Weekly",
                "experience_level": "Advanced",
                "opportunity_types": ["Public Programs"],
                "skills_json": ["iOS Testing", "Android Testing", "Session Fixation"],
                "skills_bio": "Finds broken auth and recovery paths in mobile-heavy systems.",
                "technology_skills": ["Kotlin", "Swift", "Burp Suite"],
                "asset_types": ["Mobile App", "API"],
                "vulnerability_types": ["Broken MFA", "Account Takeover"],
                "certifications": ["CEH"],
            },
            {
                "username": "eng.eg.mariam.atef",
                "email": "mariam.atef.eng@cypher-test.com",
                "full_name": "Mariam Atef",
                "phone": "+201001234563",
                "bio": "Security analyst focused on stored XSS, content injection, and customer support tooling.",
                "expertise_area": "XSS, Frontend Security",
                "reputation_score": 690,
                "total_earnings": "9650.00",
                "date_of_birth": date(1997, 5, 9),
                "kyc_address": "Heliopolis, Cairo, Egypt",
                "hacking_activity_frequency": "Weekly",
                "experience_level": "Intermediate",
                "opportunity_types": ["Private Programs", "VRT"],
                "skills_json": ["Stored XSS", "DOM XSS", "HTML Sanitization"],
                "skills_bio": "Reports are detailed and triage-friendly with exact payload behavior.",
                "technology_skills": ["JavaScript", "CSP", "TypeScript"],
                "asset_types": ["Web App"],
                "vulnerability_types": ["Stored XSS", "Reflected XSS"],
                "certifications": ["PortSwigger Practitioner"],
            },
            {
                "username": "eng.eg.youssef.wael",
                "email": "youssef.wael.eng@cypher-test.com",
                "full_name": "Youssef Wael",
                "phone": "+201001234564",
                "bio": "Fintech-focused researcher with strong attention to payout and reconciliation logic abuse.",
                "expertise_area": "Business Logic, Payment Abuse",
                "reputation_score": 845,
                "total_earnings": "14900.00",
                "date_of_birth": date(1992, 8, 30),
                "kyc_address": "New Cairo, Cairo, Egypt",
                "hacking_activity_frequency": "Daily",
                "experience_level": "Expert",
                "opportunity_types": ["Private Programs"],
                "skills_json": ["Business Logic", "Payments", "Race Conditions"],
                "skills_bio": "Finds edge cases in payment lifecycles and wallet reconciliation.",
                "technology_skills": ["Java", "Redis", "Kafka"],
                "asset_types": ["API", "Backoffice"],
                "vulnerability_types": ["Race Condition", "Privilege Escalation"],
                "certifications": ["OSCP"],
            },
            {
                "username": "eng.eg.nour.sherif",
                "email": "nour.sherif.eng@cypher-test.com",
                "full_name": "Nour Sherif",
                "phone": "+201001234565",
                "bio": "Cloud-native tester who reviews IAM, storage exposure, and telemetry leaks.",
                "expertise_area": "AWS, Azure, IAM",
                "reputation_score": 735,
                "total_earnings": "11100.00",
                "date_of_birth": date(1995, 1, 18),
                "kyc_address": "6th of October, Giza, Egypt",
                "hacking_activity_frequency": "Weekly",
                "experience_level": "Advanced",
                "opportunity_types": ["Public Programs", "Private Programs"],
                "skills_json": ["IAM Review", "Storage Security", "Cloud Logs"],
                "skills_bio": "Focuses on over-permissioned roles and cross-environment leakage.",
                "technology_skills": ["Azure", "AWS", "Docker"],
                "asset_types": ["Cloud App", "Internal Service"],
                "vulnerability_types": ["Sensitive Data Exposure", "Authorization Bypass"],
                "certifications": ["AZ-900"],
            },
            {
                "username": "eng.eg.karim.adel",
                "email": "karim.adel.eng@cypher-test.com",
                "full_name": "Karim Adel",
                "phone": "+201001234566",
                "bio": "Network-aware tester who validates CDN, DNS, and edge-layer assumptions.",
                "expertise_area": "Network Security, Edge Security",
                "reputation_score": 660,
                "total_earnings": "9100.00",
                "date_of_birth": date(1990, 12, 5),
                "kyc_address": "Mansoura, Dakahlia, Egypt",
                "hacking_activity_frequency": "Monthly",
                "experience_level": "Intermediate",
                "opportunity_types": ["Public Programs"],
                "skills_json": ["DNS Review", "CDN Analysis", "Origin Exposure"],
                "skills_bio": "Strong on edge bypass and caching mistakes.",
                "technology_skills": ["Nginx", "Cloudflare", "Linux"],
                "asset_types": ["Infrastructure", "Web App"],
                "vulnerability_types": ["Origin IP Exposure", "Cache Poisoning"],
                "certifications": ["Security+"],
            },
            {
                "username": "eng.eg.laila.gaber",
                "email": "laila.gaber.eng@cypher-test.com",
                "full_name": "Laila Gaber",
                "phone": "+201001234567",
                "bio": "Product-minded AppSec generalist with a strong eye for tenant separation mistakes.",
                "expertise_area": "IDOR, Multi-Tenancy",
                "reputation_score": 705,
                "total_earnings": "10200.00",
                "date_of_birth": date(1998, 4, 12),
                "kyc_address": "Zagazig, Sharqia, Egypt",
                "hacking_activity_frequency": "Weekly",
                "experience_level": "Intermediate",
                "opportunity_types": ["Private Programs"],
                "skills_json": ["IDOR", "Tenant Isolation", "GraphQL"],
                "skills_bio": "Prefers concise English writeups with exact impact statements.",
                "technology_skills": ["GraphQL", "PostgreSQL", "React"],
                "asset_types": ["Web App", "API"],
                "vulnerability_types": ["IDOR", "Authorization Bypass"],
                "certifications": ["eWPT"],
            },
            {
                "username": "eng.eg.tarek.samy",
                "email": "tarek.samy.eng@cypher-test.com",
                "full_name": "Tarek Samy",
                "phone": "+201001234568",
                "bio": "Backend security tester with experience in internal admin tools and hidden endpoints.",
                "expertise_area": "Privilege Escalation, Internal Tools",
                "reputation_score": 790,
                "total_earnings": "12600.00",
                "date_of_birth": date(1991, 9, 7),
                "kyc_address": "Tanta, Gharbia, Egypt",
                "hacking_activity_frequency": "Daily",
                "experience_level": "Expert",
                "opportunity_types": ["Private Programs"],
                "skills_json": ["Privilege Escalation", "Admin Panels", "JWT Analysis"],
                "skills_bio": "Tracks role drift, hidden admin paths, and privilege inheritance bugs.",
                "technology_skills": ["Go", "PostgreSQL", "Kubernetes"],
                "asset_types": ["Admin Console", "API"],
                "vulnerability_types": ["Privilege Escalation", "Broken Access Control"],
                "certifications": ["CRTP"],
            },
            {
                "username": "eng.eg.dina.mostafa",
                "email": "dina.mostafa.eng@cypher-test.com",
                "full_name": "Dina Mostafa",
                "phone": "+201001234569",
                "bio": "Security researcher covering object storage, document handling, and upload validation.",
                "expertise_area": "File Security, Object Storage",
                "reputation_score": 680,
                "total_earnings": "9400.00",
                "date_of_birth": date(1994, 6, 25),
                "kyc_address": "Ismailia, Egypt",
                "hacking_activity_frequency": "Weekly",
                "experience_level": "Intermediate",
                "opportunity_types": ["Public Programs", "Private Programs"],
                "skills_json": ["Object Storage", "File Upload", "Signed URLs"],
                "skills_bio": "Covers document leaks and draft file exposure in regulated workflows.",
                "technology_skills": ["S3", "MinIO", "Python"],
                "asset_types": ["Storage", "Portal"],
                "vulnerability_types": ["Insecure Object Storage", "Sensitive Data Exposure"],
                "certifications": ["ISC2 CC"],
            },
        ]

        org_user_specs = [
            ("eng.eg.rana.kamal", "rana.kamal.org@cypher-test.com", "Rana Kamal", "+201002000110"),
            ("eng.eg.mohamed.eid", "mohamed.eid.org@cypher-test.com", "Mohamed Eid", "+201002000111"),
            ("eng.eg.heba.saber", "heba.saber.org@cypher-test.com", "Heba Saber", "+201002000112"),
            ("eng.eg.walid.hany", "walid.hany.org@cypher-test.com", "Walid Hany", "+201002000113"),
            ("eng.eg.yasmine.ragab", "yasmine.ragab.org@cypher-test.com", "Yasmine Ragab", "+201002000114"),
            ("eng.eg.mahmoud.tarek", "mahmoud.tarek.org@cypher-test.com", "Mahmoud Tarek", "+201002000115"),
        ]

        staff_user_specs = [
            ("eng.eg.triage.mina", "mina.triage.staff@cypher-test.com", "Mina Samir", "+201003000210", "TRIAGE"),
            ("eng.eg.support.reem", "reem.support.staff@cypher-test.com", "Reem Nader", "+201003000211", "SUPPORT"),
            ("eng.eg.mod.ashraf", "ashraf.mod.staff@cypher-test.com", "Ashraf Saad", "+201003000212", "MODERATOR"),
        ]

        admin_user_specs = [
            ("eng.eg.admin.cairo", "cairo.admin.eng@cypher-test.com", "Cairo Admin", "+201004000310", "SUPER_ADMIN"),
            ("eng.eg.admin.alex", "alex.admin.eng@cypher-test.com", "Alex Admin", "+201004000311", "ADMIN"),
        ]

        researcher_ids = []
        researcher_user_ids = []
        for spec in researcher_specs:
            user_id = get_or_create_user(
                session,
                spec["username"],
                spec["email"],
                spec["full_name"],
                spec["phone"],
                "RESEARCHER",
            )
            researcher_ids.append(get_or_create_researcher(session, user_id, spec))
            researcher_user_ids.append(user_id)

        org_user_ids = []
        for username, email, full_name, phone in org_user_specs:
            org_user_ids.append(get_or_create_user(session, username, email, full_name, phone, "ORG_MEMBER"))

        staff_ids = []
        for username, email, full_name, phone, staff_type in staff_user_specs:
            user_id = get_or_create_user(session, username, email, full_name, phone, "STAFF")
            staff_ids.append(get_or_create_staff(session, user_id, staff_type))

        for username, email, full_name, phone, admin_level in admin_user_specs:
            user_id = get_or_create_user(session, username, email, full_name, phone, "ADMIN")
            get_or_create_admin(session, user_id, admin_level)

        organization_specs = [
            {
                "name": "Cairo Fintech Labs",
                "description": "Cairo-based fintech platform running an English-first private bug bounty program.",
                "website": "https://cairo-fintech-labs.test",
                "industry": "Fintech",
                "registered_address": "Smart Village, Giza, Egypt",
                "legal_representative_name": "Rana Kamal",
                "billing_contact_email": "rana.kamal.org@cypher-test.com",
                "tax_id": "EG-TAX-CFL-001",
            },
            {
                "name": "Alex Cloud Systems",
                "description": "Alexandria engineering team securing customer-facing cloud applications and APIs.",
                "website": "https://alex-cloud-systems.test",
                "industry": "Cloud Software",
                "registered_address": "Roushdy, Alexandria, Egypt",
                "legal_representative_name": "Mohamed Eid",
                "billing_contact_email": "mohamed.eid.org@cypher-test.com",
                "tax_id": "EG-TAX-ACS-002",
            },
            {
                "name": "Nile Commerce Group",
                "description": "Egyptian e-commerce operator testing checkout, loyalty, and account surfaces.",
                "website": "https://nile-commerce-group.test",
                "industry": "E-Commerce",
                "registered_address": "Sheikh Zayed, Giza, Egypt",
                "legal_representative_name": "Heba Saber",
                "billing_contact_email": "heba.saber.org@cypher-test.com",
                "tax_id": "EG-TAX-NCG-003",
            },
            {
                "name": "Delta Health Tech",
                "description": "Healthcare technology provider focused on patient portals and secure workflows.",
                "website": "https://delta-health-tech.test",
                "industry": "HealthTech",
                "registered_address": "Mansoura, Egypt",
                "legal_representative_name": "Walid Hany",
                "billing_contact_email": "walid.hany.org@cypher-test.com",
                "tax_id": "EG-TAX-DHT-004",
            },
            {
                "name": "Pharaoh Digital Bank",
                "description": "Digital banking sandbox with mobile, web, and partner API assets.",
                "website": "https://pharaoh-digital-bank.test",
                "industry": "Banking",
                "registered_address": "New Administrative Capital, Egypt",
                "legal_representative_name": "Yasmine Ragab",
                "billing_contact_email": "yasmine.ragab.org@cypher-test.com",
                "tax_id": "EG-TAX-PDB-005",
            },
            {
                "name": "Sphinx Telecom Security",
                "description": "Telecom security team validating customer portals and backend provisioning flows.",
                "website": "https://sphinx-telecom-security.test",
                "industry": "Telecom",
                "registered_address": "Maadi, Cairo, Egypt",
                "legal_representative_name": "Mahmoud Tarek",
                "billing_contact_email": "mahmoud.tarek.org@cypher-test.com",
                "tax_id": "EG-TAX-STS-006",
            },
        ]

        organization_ids = []
        for idx, spec in enumerate(organization_specs):
            organization_id = get_or_create_organization(session, org_user_ids[idx], spec)
            organization_ids.append(organization_id)
            ensure_org_member(session, organization_id, org_user_ids[idx], True)
            ensure_org_member(session, organization_id, org_user_ids[(idx + 1) % len(org_user_ids)], False)

        program_specs = [
            {
                "title": "PUBLIC API SECURITY",
                "description": "English-language scope for payment APIs, auth flows, and account recovery.",
                "reward_range": "EGP 2,500 - 40,000",
                "scope_assets": ["api.cairopayments.test", "payments.cairopayments.test"],
                "status": "PUBLISHED",
                "visibility": "PUBLIC",
                "allow_public_disclosure": True,
                "tags": ["api", "fintech", "payments", "payouts"],
            },
            {
                "title": "WEB DASHBOARD PORTAL",
                "description": "Targets admin authorization, tenant separation, and audit integrity.",
                "reward_range": "EGP 2,000 - 32,000",
                "scope_assets": ["admin.alexsaas.test", "api.alexsaas.test"],
                "status": "PUBLISHED",
                "visibility": "PRIVATE",
                "allow_public_disclosure": False,
                "safe_harbor": True,
                "max_submissions_per_researcher": 3,
                "sla_initial_response_days": 1,
                "sla_resolution_days": 7,
                "tags": ["web", "saas", "admin-panel", "auth"],
            },
            {
                "title": "MOBILE APP ASSETS",
                "description": "Covers checkout abuse, cart manipulation, and account takeover paths.",
                "reward_range": "EGP 2,200 - 35,000",
                "scope_assets": ["m.nilecommerce.test", "api.nilecommerce.test"],
                "status": "PUBLISHED",
                "visibility": "PUBLIC",
                "allow_public_disclosure": False,
                "tags": ["mobile", "ecommerce", "ios", "android", "checkout"],
            },
            {
                "title": "Delta Patient Portal Program",
                "description": "Reviews appointment, portal, and patient data access boundaries.",
                "reward_range": "EGP 3,000 - 38,000",
                "scope_assets": ["portal.deltahealth.test", "api.deltahealth.test"],
                "status": "PUBLISHED",
                "visibility": "PRIVATE",
                "allow_public_disclosure": False,
                "tags": ["healthcare", "pii", "web-portal", "hipaa-aligned"],
            },
            {
                "title": "Pharaoh Wallet Program",
                "description": "Focuses on wallet transfers, KYC paths, and payout workflows.",
                "reward_range": "EGP 3,500 - 45,000",
                "scope_assets": ["wallet.pharaohbank.test", "api.pharaohbank.test"],
                "status": "PUBLISHED",
                "visibility": "PUBLIC",
                "allow_public_disclosure": True,
                "safe_harbor": True,
                "max_submissions_per_researcher": 10,
                "sla_initial_response_days": 1,
                "sla_resolution_days": 5,
                "tags": ["banking", "wallet", "kyc", "crypto-ready"],
            },
            {
                "title": "Sphinx Customer Dashboard Program",
                "description": "Tests telecom account panels, billing, and provisioning actions.",
                "reward_range": "EGP 2,100 - 30,000",
                "scope_assets": ["dashboard.sphinxtelecom.test", "api.sphinxtelecom.test"],
                "status": "PUBLISHED",
                "visibility": "PRIVATE",
                "allow_public_disclosure": False,
                "tags": ["telecom", "billing", "dashboard", "provisioning"],
            },
            {
                "title": "Cairo Merchant Portal",
                "description": "B2B merchant controls, refund logic, and reporting endpoints.",
                "reward_range": "EGP 2,400 - 34,000",
                "scope_assets": ["merchant.cairopayments.test", "reports.cairopayments.test"],
                "status": "PUBLISHED",
                "visibility": "PUBLIC",
                "allow_public_disclosure": False,
                "tags": ["b2b", "merchant", "refunds", "reporting"],
            },
            {
                "title": "Alex Internal Tools Review",
                "description": "Private assessment of staff tooling and privilege boundaries.",
                "reward_range": "EGP 1,800 - 28,000",
                "scope_assets": ["staff.alexsaas.test", "ops.alexsaas.test"],
                "status": "PUBLISHED",
                "visibility": "PRIVATE",
                "allow_public_disclosure": False,
                "tags": ["internal", "privilege-escalation", "staff-tools"],
            },
            {
                "title": "Nile Loyalty Platform",
                "description": "Promotions, coupon handling, and account linking controls.",
                "reward_range": "EGP 2,000 - 31,000",
                "scope_assets": ["loyalty.nilecommerce.test", "coupons.nilecommerce.test"],
                "status": "PUBLISHED",
                "visibility": "PUBLIC",
                "allow_public_disclosure": False,
                "tags": ["loyalty", "coupons", "rewards", "web"],
            },
            {
                "title": "Pharaoh Business Banking APIs",
                "description": "Partner API surface for payments, statements, and beneficiary setup.",
                "reward_range": "EGP 4,000 - 50,000",
                "scope_assets": ["partners.pharaohbank.test", "openbanking.pharaohbank.test"],
                "status": "PUBLISHED",
                "visibility": "PRIVATE",
                "allow_public_disclosure": True,
                "tags": ["api", "banking", "open-banking", "partners"],
            },
            {
                "title": "VDP: Community Safety Initiative",
                "description": "A volunteer vulnerability disclosure program for non-critical community assets. Points and Hall of Fame only.",
                "reward_range": "VDP / Points Only",
                "scope_assets": ["community.cypher.test", "docs.cypher.test"],
                "status": "PUBLISHED",
                "visibility": "PUBLIC",
                "allow_public_disclosure": True,
                "safe_harbor": False,
                "max_submissions_per_researcher": 1,
                "sla_initial_response_days": 7,
                "sla_resolution_days": 90,
                "tags": ["vdp", "volunteer", "points", "community"],
            },
            {
                "title": "Delta Open Source Sandbox",
                "description": "Public sandbox for testing Delta's open source contributions. Points and recognition program.",
                "reward_range": "Points Only",
                "scope_assets": ["sandbox.deltahealth.test"],
                "status": "PUBLISHED",
                "visibility": "PUBLIC",
                "allow_public_disclosure": True,
                "tags": ["oss", "sandbox", "vdp", "healthcare"],
            },
        ]

        report_specs = [
            {
                "title": "IDOR in merchant payout details",
                "overview": "A researcher can read another merchant payout profile by changing a numeric identifier in the API.",
                "status": "ACCEPTED",
                "bug_type": "Access Control",
                "severity": "HIGH",
                "cvss": "8.6",
                "bug_status": "CONFIRMED",
                "affected_component": "merchant-api",
                "endpoint_url": "GET /api/v1/payouts/{id}",
                "reproduction_steps": "1. Log in as a regular merchant user.\n2. Capture the payout request.\n3. Change the payout id.\n4. Observe another merchant's payout details.",
                "cwe_type": "CWE-639",
                "summary": "Numeric object identifiers are not scoped to the authenticated merchant.",
                "asset_domain": "api.cairopayments.test",
                "vulnerable_parameter": "id",
                "poc_details": "Burp Repeater request showing payout detail access across merchants.",
                "impact": "Leads to exposure of sensitive payout references and bank metadata.",
                "recommendation": "Enforce ownership checks on payout record access before returning details.",
            },
            {
                "title": "Stored XSS in support ticket replies",
                "overview": "Unsanitized HTML in agent replies executes in the customer dashboard when the ticket is reopened.",
                "status": "IN_REVIEW",
                "bug_type": "Cross-Site Scripting",
                "severity": "MEDIUM",
                "cvss": "6.5",
                "bug_status": "IN_REVIEW",
                "affected_component": "support-portal",
                "endpoint_url": "POST /api/v1/tickets/replies",
                "reproduction_steps": "1. Submit a reply with a script payload.\n2. Reopen the ticket.\n3. Load the customer conversation view.\n4. Observe script execution.",
                "cwe_type": "CWE-79",
                "summary": "Stored reply content renders without output encoding in the ticket timeline.",
                "asset_domain": "admin.alexsaas.test",
                "vulnerable_parameter": "message",
                "poc_details": "A proof-of-concept payload executes in the ticket page after reopening.",
                "impact": "Can steal session context or perform actions on behalf of support staff.",
                "recommendation": "Sanitize and encode reply content before storage and before render.",
            },
            {
                "title": "Privilege escalation in admin role editor",
                "overview": "A low-privileged staff account can grant itself finance roles through a hidden endpoint.",
                "status": "ACCEPTED",
                "bug_type": "Privilege Escalation",
                "severity": "CRITICAL",
                "cvss": "9.8",
                "bug_status": "CONFIRMED",
                "affected_component": "admin-console",
                "endpoint_url": "PATCH /api/v1/admin/users/{id}/roles",
                "reproduction_steps": "1. Log in as support staff.\n2. Intercept a role update request.\n3. Replay it against your own user id.\n4. Observe elevated permissions.",
                "cwe_type": "CWE-269",
                "summary": "Hidden admin endpoints trust the caller's frontend role rather than backend authorization.",
                "asset_domain": "api.nilecommerce.test",
                "vulnerable_parameter": "role_ids",
                "poc_details": "A modified PATCH request grants the finance_admin role to a support user.",
                "impact": "Full privilege escalation to sensitive business and payout operations.",
                "recommendation": "Restrict role management to backend-authorized admin principals only.",
            },
            {
                "title": "SSRF in invoice logo fetcher",
                "overview": "The backend fetches attacker-controlled URLs when generating branded invoices.",
                "status": "IN_REVIEW",
                "bug_type": "Server-Side Request Forgery",
                "severity": "HIGH",
                "cvss": "8.1",
                "bug_status": "IN_REVIEW",
                "affected_component": "invoice-service",
                "endpoint_url": "POST /api/v1/invoices/preview",
                "reproduction_steps": "1. Set the logo URL to an attacker-controlled address.\n2. Generate an invoice preview.\n3. Observe outbound backend requests.",
                "cwe_type": "CWE-918",
                "summary": "Logo URL fetching is not restricted to allowlisted external hosts.",
                "asset_domain": "portal.deltahealth.test",
                "vulnerable_parameter": "logoUrl",
                "poc_details": "Collaborator interactions confirm backend requests to external listener endpoints.",
                "impact": "May expose internal services or cloud metadata depending on network access.",
                "recommendation": "Block internal ranges and allowlist trusted image hosts.",
            },
            {
                "title": "Broken MFA reset flow",
                "overview": "The account recovery sequence allows a password reset without a valid second-factor challenge.",
                "status": "ACCEPTED",
                "bug_type": "Authentication Bypass",
                "severity": "HIGH",
                "cvss": "8.7",
                "bug_status": "CONFIRMED",
                "affected_component": "auth-service",
                "endpoint_url": "POST /api/v1/auth/reset/confirm",
                "reproduction_steps": "1. Initiate MFA reset.\n2. Skip the expected challenge token.\n3. Complete password reset with a valid email link only.",
                "cwe_type": "CWE-287",
                "summary": "The recovery flow marks MFA as cleared before challenge completion.",
                "asset_domain": "wallet.pharaohbank.test",
                "vulnerable_parameter": "resetToken",
                "poc_details": "The final reset request succeeds without the server validating a second factor artifact.",
                "impact": "Enables account takeover against accounts protected by MFA.",
                "recommendation": "Require a verified MFA challenge outcome before password reset completion.",
            },
            {
                "title": "Weak authorization on statement exports",
                "overview": "Users can download statement exports for another business account by swapping the export token.",
                "status": "IN_REVIEW",
                "bug_type": "Insecure Direct Object Reference",
                "severity": "HIGH",
                "cvss": "8.0",
                "bug_status": "IN_REVIEW",
                "affected_component": "statement-exporter",
                "endpoint_url": "GET /api/v1/exports/{token}",
                "reproduction_steps": "1. Request your own export.\n2. Replace the token with another guessed token.\n3. Download another tenant's statement.",
                "cwe_type": "CWE-639",
                "summary": "Export token validation is not bound to the requesting account.",
                "asset_domain": "dashboard.sphinxtelecom.test",
                "vulnerable_parameter": "token",
                "poc_details": "Two export tokens from different tenants are interchangeable when replayed.",
                "impact": "Financial statements and billing details can be exposed across tenants.",
                "recommendation": "Bind export tokens to the requesting user and tenant context.",
            },
            {
                "title": "Coupon abuse through race condition",
                "overview": "Parallel redemption requests allow the same promo credit to be applied multiple times.",
                "status": "ACCEPTED",
                "bug_type": "Race Condition",
                "severity": "MEDIUM",
                "cvss": "6.8",
                "bug_status": "CONFIRMED",
                "affected_component": "loyalty-engine",
                "endpoint_url": "POST /api/v1/coupons/redeem",
                "reproduction_steps": "1. Open multiple concurrent sessions.\n2. Redeem the same coupon simultaneously.\n3. Observe repeated credit.",
                "cwe_type": "CWE-362",
                "summary": "Coupon state updates are non-atomic across concurrent redemption requests.",
                "asset_domain": "merchant.cairopayments.test",
                "vulnerable_parameter": "couponCode",
                "poc_details": "Five parallel requests applied the same promo credit before the balance lock updated.",
                "impact": "Users can inflate credits and distort platform accounting.",
                "recommendation": "Use atomic redemption checks and idempotency controls.",
            },
            {
                "title": "Leaked API key in mobile config",
                "overview": "A staging mobile build exposes a privileged API key tied to a backend integration.",
                "status": "IN_REVIEW",
                "bug_type": "Sensitive Data Exposure",
                "severity": "MEDIUM",
                "cvss": "6.2",
                "bug_status": "IN_REVIEW",
                "affected_component": "mobile-app",
                "endpoint_url": "mobile config bundle",
                "reproduction_steps": "1. Download the staging build.\n2. Inspect embedded configuration.\n3. Observe a privileged backend API key.",
                "cwe_type": "CWE-798",
                "summary": "A privileged API key is hardcoded into a distributed staging build.",
                "asset_domain": "staff.alexsaas.test",
                "vulnerable_parameter": "apiKey",
                "poc_details": "The key is visible in the mobile resource bundle without obfuscation or rotation.",
                "impact": "Allows backend integration abuse and expanded staging environment access.",
                "recommendation": "Remove embedded secrets and rotate the exposed key immediately.",
            },
            {
                "title": "Improper tenancy check in analytics",
                "overview": "Cross-tenant analytics data is exposed through a shared report endpoint.",
                "status": "ACCEPTED",
                "bug_type": "Authorization Bypass",
                "severity": "HIGH",
                "cvss": "8.4",
                "bug_status": "CONFIRMED",
                "affected_component": "analytics-service",
                "endpoint_url": "GET /api/v1/analytics/widgets",
                "reproduction_steps": "1. Log in as tenant A.\n2. Change the tenant id parameter.\n3. Observe tenant B metrics.",
                "cwe_type": "CWE-862",
                "summary": "Analytics endpoints trust client-supplied tenant identifiers.",
                "asset_domain": "loyalty.nilecommerce.test",
                "vulnerable_parameter": "tenantId",
                "poc_details": "Tenant-scoped requests return another tenant's metrics when the id is changed in transit.",
                "impact": "Exposes sensitive commercial analytics and usage metrics.",
                "recommendation": "Derive tenant context from the authenticated session on the server side.",
            },
            {
                "title": "Unauthenticated access to KYC draft files",
                "overview": "Predictable object paths expose unsubmitted identity document drafts.",
                "status": "IN_REVIEW",
                "bug_type": "Insecure Object Storage",
                "severity": "HIGH",
                "cvss": "8.3",
                "bug_status": "IN_REVIEW",
                "affected_component": "kyc-storage",
                "endpoint_url": "GET /uploads/kyc/{path}",
                "reproduction_steps": "1. Enumerate draft object paths.\n2. Request a valid draft URL.\n3. Observe exposed KYC files without auth.",
                "cwe_type": "CWE-200",
                "summary": "Draft uploads use predictable paths without access checks.",
                "asset_domain": "openbanking.pharaohbank.test",
                "vulnerable_parameter": "path",
                "poc_details": "Draft paths increment predictably and return documents without signed URL validation.",
                "impact": "Exposes sensitive identity documents prior to submission or review.",
                "recommendation": "Move drafts to private storage with signed, short-lived access URLs.",
            },
        ]

        program_ids = []
        for idx, spec in enumerate(program_specs):
            program_id = get_or_create_program(session, organization_ids[idx % len(organization_ids)], spec)
            program_ids.append(program_id)
            upsert_program_details(session, program_id, spec)

        # --- SPECIFIC DATA SCENARIOS FOR TOP 3 PROGRAMS ---
        # 1. PUBLIC API SECURITY
        # 2. WEB DASHBOARD PORTAL
        # 3. MOBILE APP ASSETS

        specific_scenarios = [
            {
                "program_idx": 0, # PUBLIC API SECURITY
                "researcher_idx": 0, # Ahmed Hassan
                "nda_status": "SIGNED",
                "submit_report": True,
                "application_status": "ACCEPTED"
            },
            {
                "program_idx": 1, # WEB DASHBOARD PORTAL
                "researcher_idx": 4, # Youssef Wael
                "nda_status": "NOT_SENT", # Researcher hasn't signed NDA but will submit report (user request)
                "submit_report": True,
                "application_status": "ACCEPTED"
            },
            {
                "program_idx": 2, # MOBILE APP ASSETS
                "researcher_idx": 2, # Omar Fathy
                "nda_status": "SIGNED",
                "submit_report": False,
                "application_status": "SELECTED"
            }
        ]

        for s in specific_scenarios:
            p_id = program_ids[s["program_idx"]]
            r_id = researcher_ids[s["researcher_idx"]]
            uname = researcher_specs[s["researcher_idx"]]["username"]
            rev_id = org_user_ids[s["program_idx"] % len(org_user_ids)]
            
            # Upsert Application
            upsert_application(
                session, p_id, r_id, rev_id,
                "Simulated application for high-priority target assessment.",
                s["application_status"]
            )
            
            # Upsert Program Researcher with specific NDA status
            upsert_program_researcher(session, p_id, r_id, uname, s["researcher_idx"], nda_status=s["nda_status"])
            
            # Submit Report if requested
            if s["submit_report"]:
                upsert_report_and_bug(
                    session, p_id, r_id, 
                    staff_ids[0], 
                    report_specs[s["researcher_idx"] % len(report_specs)], 
                    s["researcher_idx"]
                )

        # Keep the rest of the generic loop for remaining programs to keep the DB populated
        for idx in range(3, len(program_ids)):
            program_id = program_ids[idx]
            reviewer_user_id = org_user_ids[idx % len(org_user_ids)]
            researcher_id = researcher_ids[idx % len(researcher_ids)]
            username = researcher_specs[idx % len(researcher_specs)]["username"]
            upsert_application(
                session, program_id, researcher_id, reviewer_user_id,
                "Generic English-language triage application.",
                "ACCEPTED" if idx % 2 else "SELECTED",
            )
            upsert_program_researcher(session, program_id, researcher_id, username, idx)
            upsert_report_and_bug(session, program_id, researcher_id, staff_ids[idx % len(staff_ids)], report_specs[idx % len(report_specs)], idx)

        withdrawal_accounts = [
            {"bank": "Banque Misr", "account": "1002003004001", "iban": "EG120001002003004001000001"},
            {"wallet": "Vodafone Cash", "phone": "+201001234561"},
            {"bank": "National Bank of Egypt", "account": "1002003004002", "iban": "EG120001002003004002000002"},
            {"wallet": "Orange Cash", "phone": "+201001234563"},
            {"bank": "CIB", "account": "1002003004003", "iban": "EG120001002003004003000003"},
            {"wallet": "Etisalat Cash", "phone": "+201001234565"},
            {"bank": "Bank Alexandria", "account": "1002003004004", "iban": "EG120001002003004004000004"},
            {"wallet": "WE Pay", "phone": "+201001234567"},
            {"bank": "QNB Alahli", "account": "1002003004005", "iban": "EG120001002003004005000005"},
            {"wallet": "InstaPay", "phone": "+201001234569"},
        ]
        for idx, user_id in enumerate(researcher_user_ids):
            upsert_wallet_and_withdrawal(
                session,
                user_id,
                Decimal(str(3500 + idx * 900)),
                withdrawal_accounts[idx],
                idx,
            )

        session.commit()

        # --- TRIGGER AI SEVERITY PREDICTION FOR SUBMITTED REPORTS ---
        print("Triggering AI Analysis for all SUBMITTED reports...")
        try:
            from app.services.ai_service import run_ai_analysis
            # Query the database for all reports with SUBMITTED status
            submitted_reports = session.execute(
                text('SELECT report_id FROM "vulnerability_report" WHERE status = :status'),
                {"status": "SUBMITTED"}
            ).fetchall()
            
            for row in submitted_reports:
                report_id = row[0]
                print(f"Analyzing report: {report_id}")
                run_ai_analysis(session, report_id)
            
            print(f"AI Analysis completed for {len(submitted_reports)} reports.")
        except Exception as e:
            print(f"AI Analysis failed: {e}")

        print("Egyptian English test data seeded successfully.")
        print(f"Shared password: {PASSWORD}")
        print("Researcher login: ahmed.hassan.eng@cypher-test.com")
        print("Org member login: rana.kamal.org@cypher-test.com")
        print("Admin login: cairo.admin.eng@cypher-test.com")
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


if __name__ == "__main__":
    main()
