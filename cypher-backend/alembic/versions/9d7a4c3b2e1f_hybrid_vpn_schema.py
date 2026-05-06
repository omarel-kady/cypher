"""hybrid_vpn_schema

Revision ID: 9d7a4c3b2e1f
Revises: ee1c27af9d15
Create Date: 2026-05-06 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "9d7a4c3b2e1f"
down_revision: Union[str, Sequence[str], None] = "ee1c27af9d15"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("DO $$ BEGIN CREATE TYPE vpnmode AS ENUM ('NONE','ORG_MANAGED','CYPHER_MANAGED'); EXCEPTION WHEN duplicate_object THEN null; END $$;")
    op.execute("DO $$ BEGIN CREATE TYPE vpncredentialtype AS ENUM ('OPENVPN','WIREGUARD','USERNAME_PASSWORD','SSH_BASTION','PRIVATE_KEY','MANUAL_INSTRUCTIONS'); EXCEPTION WHEN duplicate_object THEN null; END $$;")
    op.execute("DO $$ BEGIN CREATE TYPE vpnprovisioningstatus AS ENUM ('PENDING','APPROVED','PROVISIONING','ACTIVE','FAILED','REVOKED'); EXCEPTION WHEN duplicate_object THEN null; END $$;")

    op.add_column("program", sa.Column("vpn_enabled", sa.Boolean(), server_default=sa.text("false"), nullable=False))
    vpnmode = postgresql.ENUM("NONE", "ORG_MANAGED", "CYPHER_MANAGED", name="vpnmode", create_type=False)
    vpncredentialtype = postgresql.ENUM("OPENVPN", "WIREGUARD", "USERNAME_PASSWORD", "SSH_BASTION", "PRIVATE_KEY", "MANUAL_INSTRUCTIONS", name="vpncredentialtype", create_type=False)
    vpnprovisioningstatus = postgresql.ENUM("PENDING", "APPROVED", "PROVISIONING", "ACTIVE", "FAILED", "REVOKED", name="vpnprovisioningstatus", create_type=False)

    op.add_column("program", sa.Column("vpn_mode", vpnmode, server_default="NONE", nullable=False))
    op.add_column("program", sa.Column("vpn_required_for_submission", sa.Boolean(), server_default=sa.text("false"), nullable=False))
    op.add_column("program", sa.Column("vpn_monthly_cost", sa.DECIMAL(10, 2), nullable=True))
    op.add_column("program", sa.Column("vpn_session_limit", sa.Integer(), nullable=True))
    op.add_column("program", sa.Column("vpn_notes", sa.Text(), nullable=True))

    op.create_table(
        "vpn_credential",
        sa.Column("credential_id", sa.UUID(), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.Column("program_id", sa.UUID(), nullable=False),
        sa.Column("researcher_id", sa.UUID(), nullable=True),
        sa.Column("vpn_type", vpncredentialtype, nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("encrypted_payload", sa.LargeBinary(), nullable=False),
        sa.Column("file_name", sa.String(255), nullable=True),
        sa.Column("file_size", sa.Integer(), nullable=True),
        sa.Column("uploaded_by", sa.UUID(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("expires_at", sa.DateTime(), nullable=True),
        sa.Column("viewed_at", sa.DateTime(), nullable=True),
        sa.Column("revoked_at", sa.DateTime(), nullable=True),
        sa.Column("one_time_view", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("download_count", sa.Integer(), server_default="0", nullable=False),
        sa.Column("reveal_attempt_count", sa.Integer(), server_default="0", nullable=False),
        sa.ForeignKeyConstraint(["organization_id"], ["organization.organization_id"]),
        sa.ForeignKeyConstraint(["program_id"], ["program.program_id"]),
        sa.ForeignKeyConstraint(["researcher_id"], ["researcher.researcher_id"]),
        sa.ForeignKeyConstraint(["uploaded_by"], ["user.user_id"]),
        sa.PrimaryKeyConstraint("credential_id"),
    )
    op.create_index("ix_vpn_credential_organization_id", "vpn_credential", ["organization_id"])
    op.create_index("ix_vpn_credential_program_id", "vpn_credential", ["program_id"])

    op.create_table(
        "vpn_provisioning_request",
        sa.Column("request_id", sa.UUID(), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.Column("program_id", sa.UUID(), nullable=False),
        sa.Column("requested_by", sa.UUID(), nullable=False),
        sa.Column("provisioning_status", vpnprovisioningstatus, server_default="PENDING", nullable=False),
        sa.Column("monthly_cost", sa.DECIMAL(10, 2), nullable=False),
        sa.Column("access_scope", sa.Text(), nullable=True),
        sa.Column("session_duration_hours", sa.Integer(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("approved_at", sa.DateTime(), nullable=True),
        sa.Column("approved_by", sa.UUID(), nullable=True),
        sa.Column("provisioned_at", sa.DateTime(), nullable=True),
        sa.Column("revoked_at", sa.DateTime(), nullable=True),
        sa.Column("rejection_reason", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["organization_id"], ["organization.organization_id"]),
        sa.ForeignKeyConstraint(["program_id"], ["program.program_id"]),
        sa.ForeignKeyConstraint(["requested_by"], ["user.user_id"]),
        sa.ForeignKeyConstraint(["approved_by"], ["user.user_id"]),
        sa.PrimaryKeyConstraint("request_id"),
        sa.UniqueConstraint("program_id"),
    )
    op.create_index("ix_vpn_provisioning_request_organization_id", "vpn_provisioning_request", ["organization_id"])
    op.create_index("ix_vpn_provisioning_request_program_id", "vpn_provisioning_request", ["program_id"])
    op.execute("ALTER TYPE ledgerreferencetype ADD VALUE IF NOT EXISTS 'VPN_FEE'")


def downgrade() -> None:
    op.drop_index("ix_vpn_provisioning_request_program_id", table_name="vpn_provisioning_request")
    op.drop_index("ix_vpn_provisioning_request_organization_id", table_name="vpn_provisioning_request")
    op.drop_table("vpn_provisioning_request")
    op.drop_index("ix_vpn_credential_program_id", table_name="vpn_credential")
    op.drop_index("ix_vpn_credential_organization_id", table_name="vpn_credential")
    op.drop_table("vpn_credential")
    op.drop_column("program", "vpn_notes")
    op.drop_column("program", "vpn_session_limit")
    op.drop_column("program", "vpn_monthly_cost")
    op.drop_column("program", "vpn_required_for_submission")
    op.drop_column("program", "vpn_mode")
    op.drop_column("program", "vpn_enabled")
    op.execute("DROP TYPE IF EXISTS vpnprovisioningstatus")
    op.execute("DROP TYPE IF EXISTS vpncredentialtype")
    op.execute("DROP TYPE IF EXISTS vpnmode")
