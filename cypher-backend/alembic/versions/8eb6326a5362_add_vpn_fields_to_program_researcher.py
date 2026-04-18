"""add_vpn_fields_to_program_researcher

Revision ID: 8eb6326a5362
Revises: 208c953974ec
Create Date: 2026-04-18 15:39:52.949989

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8eb6326a5362'
down_revision: Union[str, Sequence[str], None] = '208c953974ec'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _column_exists(table: str, column: str) -> bool:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    cols = [c['name'] for c in inspector.get_columns(table)]
    return column in cols


def upgrade() -> None:
    """Upgrade schema."""
    if not _column_exists('program_researcher', 'vpn_username'):
        op.add_column('program_researcher', sa.Column('vpn_username', sa.String(255), nullable=True))
    if not _column_exists('program_researcher', 'vpn_password'):
        op.add_column('program_researcher', sa.Column('vpn_password', sa.String(255), nullable=True))
    if not _column_exists('program_researcher', 'assigned_ip_address'):
        op.add_column('program_researcher', sa.Column('assigned_ip_address', sa.String(45), nullable=True))
    if not _column_exists('program_researcher', 'testing_totp_secret'):
        op.add_column('program_researcher', sa.Column('testing_totp_secret', sa.String(64), nullable=True))
    if not _column_exists('program_researcher', 'mfa_confirmed'):
        op.add_column('program_researcher', sa.Column('mfa_confirmed', sa.Boolean(), server_default=sa.text('false'), nullable=False))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('program_researcher', 'mfa_confirmed')
    op.drop_column('program_researcher', 'testing_totp_secret')
    op.drop_column('program_researcher', 'assigned_ip_address')
    op.drop_column('program_researcher', 'vpn_password')
    op.drop_column('program_researcher', 'vpn_username')
