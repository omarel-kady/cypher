import argparse
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

import app.models  # noqa: F401
from app.database import SessionLocal
from app.models.application import Program_Researcher
from app.models.org import Organization_Member
from app.models.program import Program
from app.models.user import Researcher, User
from app.models.vpn import VPNCredentialType, VPNMode, VPN_Credential
from app.services.hybrid_vpn_service import encrypt_payload, validate_credential_payload, validate_upload
from app.utils.uuid_helpers import bin_to_uuid, generate_uuid_bin, uuid_to_bin


FIXTURE_DIR = Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "vpn_credentials"
DEFAULT_FIXTURES = {
    VPNCredentialType.OPENVPN: FIXTURE_DIR / "openvpn-demo.ovpn",
    VPNCredentialType.WIREGUARD: FIXTURE_DIR / "wireguard-demo.conf",
    VPNCredentialType.USERNAME_PASSWORD: FIXTURE_DIR / "username-password.txt",
    VPNCredentialType.SSH_BASTION: FIXTURE_DIR / "ssh-bastion.txt",
    VPNCredentialType.PRIVATE_KEY: FIXTURE_DIR / "private-key.txt",
    VPNCredentialType.MANUAL_INSTRUCTIONS: FIXTURE_DIR / "manual-instructions.txt",
}


def parse_args():
    parser = argparse.ArgumentParser(description="Seed an org-managed VPN credential for faster manual testing.")
    parser.add_argument("--program-id", required=True, help="Program UUID that should receive the credential")
    parser.add_argument(
        "--vpn-type",
        choices=[choice.value for choice in VPNCredentialType],
        default=VPNCredentialType.OPENVPN.value,
        help="Credential type to seed",
    )
    parser.add_argument("--fixture", help="Optional path to a plaintext fixture file. Defaults to the built-in fixture for the chosen VPN type")
    parser.add_argument("--title", default="Cypher Demo VPN Access", help="Credential title shown in the UI")
    parser.add_argument("--file-name", help="Stored download filename. Defaults to the fixture filename")
    parser.add_argument("--researcher-email", help="Attach the credential to one researcher by email")
    parser.add_argument("--researcher-id", help="Attach the credential to one researcher by UUID")
    parser.add_argument("--one-time-view", action="store_true", help="Mark the credential as one-time view")
    parser.add_argument("--replace-existing", action="store_true", help="Revoke active credentials with the same title for the same target before inserting")
    parser.add_argument("--force-org-managed", action="store_true", help="Switch the program to ORG_MANAGED if needed")
    return parser.parse_args()


def resolve_fixture_path(args, vpn_type: VPNCredentialType) -> Path:
    if args.fixture:
        return Path(args.fixture).expanduser().resolve()
    return DEFAULT_FIXTURES[vpn_type]


def resolve_uploader(session, program: Program) -> User:
    owner_member = (
        session.query(User)
        .join(Organization_Member, Organization_Member.user_id == User.user_id)
        .filter(
            Organization_Member.organization_id == program.organization_id,
            Organization_Member.is_active == True,
            Organization_Member.is_owner == True,
        )
        .first()
    )
    if owner_member:
        return owner_member

    member = (
        session.query(User)
        .join(Organization_Member, Organization_Member.user_id == User.user_id)
        .filter(
            Organization_Member.organization_id == program.organization_id,
            Organization_Member.is_active == True,
        )
        .first()
    )
    if not member:
        raise ValueError("No active organization member found to mark as uploader")
    return member


def resolve_researcher(session, args, program: Program):
    if args.researcher_email and args.researcher_id:
        raise ValueError("Provide only one of --researcher-email or --researcher-id")

    if not args.researcher_email and not args.researcher_id:
        return None

    query = session.query(Researcher)
    if args.researcher_email:
        query = query.join(User, User.user_id == Researcher.user_id).filter(User.email == args.researcher_email)
    else:
        query = query.filter(Researcher.researcher_id == uuid_to_bin(args.researcher_id))

    researcher = query.first()
    if not researcher:
        raise ValueError("Researcher not found")

    attached = (
        session.query(Program_Researcher)
        .filter(
            Program_Researcher.program_id == program.program_id,
            Program_Researcher.researcher_id == researcher.researcher_id,
        )
        .first()
    )
    if not attached:
        raise ValueError("Researcher is not attached to the target program")
    return researcher


def main():
    args = parse_args()
    vpn_type = VPNCredentialType(args.vpn_type)
    fixture_path = resolve_fixture_path(args, vpn_type)
    if not fixture_path.exists():
        raise SystemExit(f"Fixture file not found: {fixture_path}")

    raw = fixture_path.read_bytes()
    file_name = validate_upload(args.file_name or fixture_path.name, raw)
    payload = {"file_content": raw.decode("utf-8", errors="replace")}
    validate_credential_payload(vpn_type, payload)

    with SessionLocal() as session:
        try:
            program = session.query(Program).filter(Program.program_id == uuid_to_bin(args.program_id)).first()
            if not program:
                raise ValueError(f"Program not found: {args.program_id}")

            if program.vpn_mode != VPNMode.ORG_MANAGED:
                if not args.force_org_managed:
                    raise ValueError("Program is not ORG_MANAGED. Re-run with --force-org-managed to switch it for testing.")
                program.vpn_enabled = True
                program.vpn_mode = VPNMode.ORG_MANAGED

            uploader = resolve_uploader(session, program)
            researcher = resolve_researcher(session, args, program)

            if args.replace_existing:
                existing_query = session.query(VPN_Credential).filter(
                    VPN_Credential.program_id == program.program_id,
                    VPN_Credential.title == args.title,
                    VPN_Credential.revoked_at.is_(None),
                )
                if researcher:
                    existing_query = existing_query.filter(VPN_Credential.researcher_id == researcher.researcher_id)
                else:
                    existing_query = existing_query.filter(VPN_Credential.researcher_id.is_(None))

                for credential in existing_query.all():
                    credential.revoked_at = datetime.now(timezone.utc)

            credential = VPN_Credential(
                credential_id=generate_uuid_bin(),
                organization_id=program.organization_id,
                program_id=program.program_id,
                researcher_id=researcher.researcher_id if researcher else None,
                vpn_type=vpn_type,
                title=args.title,
                encrypted_payload=encrypt_payload(payload),
                file_name=file_name,
                file_size=len(raw),
                uploaded_by=uploader.user_id,
                one_time_view=args.one_time_view,
            )
            session.add(credential)
            session.commit()

            print("Seeded VPN credential successfully")
            print(f"  credential_id: {bin_to_uuid(credential.credential_id)}")
            print(f"  program_id:    {bin_to_uuid(program.program_id)}")
            print(f"  vpn_type:      {credential.vpn_type.value}")
            print(f"  title:         {credential.title}")
            print(f"  file_name:     {credential.file_name}")
            print(f"  fixture:       {fixture_path}")
            print(f"  uploaded_by:   {uploader.email}")
            print(f"  researcher:    {bin_to_uuid(researcher.researcher_id) if researcher else 'shared credential'}")
        except Exception as exc:
            session.rollback()
            raise SystemExit(f"Seeding failed: {exc}") from exc


if __name__ == "__main__":
    main()
