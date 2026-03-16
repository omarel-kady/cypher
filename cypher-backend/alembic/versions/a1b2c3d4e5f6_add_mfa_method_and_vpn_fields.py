"""Add mfa_method/otp fields to user and vpn_password/totp fields to program_researcher

Revision ID: a1b2c3d4e5f6
Revises: 200a7f8afb70
Create Date: 2026-03-16 00:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = '200a7f8afb70'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _column_exists(table: str, column: str) -> bool:
    from alembic import op as _op
    bind = _op.get_bind()
    result = bind.execute(sa.text(
        f"SELECT COUNT(*) FROM information_schema.COLUMNS "
        f"WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '{table}' AND COLUMN_NAME = '{column}'"
    ))
    return result.scalar() > 0


def upgrade() -> None:
    # Create program_invitation table only if it doesn't already exist
    bind = op.get_bind()
    tables = bind.execute(sa.text("SHOW TABLES LIKE 'program_invitation'")).fetchall()
    if not tables:
        op.create_table(
            'program_invitation',
            sa.Column('invitation_id', sa.LargeBinary(16), primary_key=True),
            sa.Column('program_id', sa.LargeBinary(16), sa.ForeignKey('program.program_id'), nullable=False),
            sa.Column('invited_researcher_id', sa.LargeBinary(16), sa.ForeignKey('researcher.researcher_id'), nullable=True),
            sa.Column('invited_email', sa.String(255), nullable=False),
            sa.Column('invitation_token', sa.String(64), nullable=False, unique=True),
            sa.Column('status', sa.Enum('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED', name='invitationstatus'), nullable=False, server_default='PENDING'),
            sa.Column('expires_at', sa.DateTime(), nullable=False),
            sa.Column('created_at', sa.DateTime(), nullable=False),
        )

    # Add MFA method columns to user table (skip if already present)
    if not _column_exists('user', 'mfa_method'):
        op.add_column('user', sa.Column(
            'mfa_method',
            sa.Enum('TOTP', 'EMAIL', 'SMS', name='mfamethod'),
            nullable=True,
            server_default='TOTP',
        ))
    if not _column_exists('user', 'email_otp_code'):
        op.add_column('user', sa.Column('email_otp_code', sa.String(length=10), nullable=True))
    if not _column_exists('user', 'email_otp_expires_at'):
        op.add_column('user', sa.Column('email_otp_expires_at', sa.DateTime(), nullable=True))

    # Add VPN credential columns to program_researcher table (skip if already present)
    if not _column_exists('program_researcher', 'vpn_password'):
        op.add_column('program_researcher', sa.Column('vpn_password', sa.String(length=255), nullable=True))
    if not _column_exists('program_researcher', 'testing_totp_secret'):
        op.add_column('program_researcher', sa.Column('testing_totp_secret', sa.String(length=64), nullable=True))
    if not _column_exists('program_researcher', 'mfa_confirmed'):
        op.add_column('program_researcher', sa.Column('mfa_confirmed', sa.Boolean(), nullable=False, server_default='0'))


def downgrade() -> None:
    op.drop_table('program_invitation')
    op.execute("DROP TYPE IF EXISTS invitationstatus")

    op.drop_column('program_researcher', 'mfa_confirmed')
    op.drop_column('program_researcher', 'testing_totp_secret')
    op.drop_column('program_researcher', 'vpn_password')

    op.drop_column('user', 'email_otp_expires_at')
    op.drop_column('user', 'email_otp_code')
    op.drop_column('user', 'mfa_method')
    op.execute("DROP TYPE IF EXISTS mfamethod")
