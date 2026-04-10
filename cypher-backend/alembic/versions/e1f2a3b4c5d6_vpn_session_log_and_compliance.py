"""vpn_session_log and vpn_device_compliance tables

Revision ID: e1f2a3b4c5d6
Revises: d0e4bdc8a55d
Create Date: 2026-04-10 17:50:00.000000

Phase 5 – VPN Session Log (Task 5.1 full audit trail)
Phase 3 – VPN Device Compliance (Task 3.3 posture check persistence)
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'e1f2a3b4c5d6'
down_revision: Union[str, Sequence[str], None] = 'd0e4bdc8a55d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create vpn_session_log and vpn_device_compliance tables."""

    # ── Phase 5 · VPN Session Log ─────────────────────────────────────────
    op.create_table(
        'vpn_session_log',
        sa.Column('session_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('program_researcher_id', postgresql.UUID(as_uuid=False), nullable=True),
        sa.Column('vpn_username', sa.String(length=255), nullable=True),
        sa.Column('source_ip', sa.String(length=45), nullable=True),
        sa.Column('assigned_vpn_ip', sa.String(length=45), nullable=True),
        sa.Column('connected_at', sa.DateTime(), nullable=False),
        sa.Column('disconnected_at', sa.DateTime(), nullable=True),
        sa.Column('duration_seconds', sa.Integer(), nullable=True),
        sa.Column('bytes_transferred', sa.BigInteger(), server_default=sa.text('0'), nullable=False),
        sa.Column('anomaly_flags', sa.JSON(), nullable=True),
        sa.Column('mfa_verified', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('compliance_status', sa.String(length=50), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['user.user_id'], ),
        sa.ForeignKeyConstraint(
            ['program_researcher_id'],
            ['program_researcher.program_researcher_id'],
        ),
        sa.PrimaryKeyConstraint('session_id'),
    )
    op.create_index(
        op.f('ix_vpn_session_log_user_id'),
        'vpn_session_log',
        ['user_id'],
        unique=False,
    )

    # ── Phase 3 · VPN Device Compliance ──────────────────────────────────
    op.create_table(
        'vpn_device_compliance',
        sa.Column('compliance_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('program_researcher_id', postgresql.UUID(as_uuid=False), nullable=True),
        sa.Column('compliant', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('failed_checks', sa.JSON(), nullable=True),
        sa.Column('remediation', sa.String(length=50), nullable=True),
        sa.Column('raw_posture', sa.JSON(), nullable=True),
        sa.Column('evaluated_at', sa.DateTime(), nullable=False),
        sa.Column('os_name', sa.String(length=255), nullable=True),
        sa.Column('client_version', sa.String(length=50), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['user.user_id'], ),
        sa.ForeignKeyConstraint(
            ['program_researcher_id'],
            ['program_researcher.program_researcher_id'],
        ),
        sa.PrimaryKeyConstraint('compliance_id'),
    )
    op.create_index(
        op.f('ix_vpn_device_compliance_user_id'),
        'vpn_device_compliance',
        ['user_id'],
        unique=False,
    )



def downgrade() -> None:
    """Drop vpn_session_log and vpn_device_compliance tables."""
    op.drop_index(op.f('ix_vpn_device_compliance_user_id'), table_name='vpn_device_compliance')
    op.drop_table('vpn_device_compliance')
    op.drop_index(op.f('ix_vpn_session_log_user_id'), table_name='vpn_session_log')
    op.drop_table('vpn_session_log')
