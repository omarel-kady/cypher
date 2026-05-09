"""add_vpn_session_metrics_columns

Adds bytes_uploaded, bytes_downloaded, last_activity_at, and anomaly_score
to vpn_session_log. These were referenced by the vpn connect/disconnect
endpoints but never created (the previous migration 177809827825 was a no-op).

Revision ID: 3a9f1b2c4d5e
Revises: 177809827825
Create Date: 2026-05-09 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '3a9f1b2c4d5e'
down_revision: Union[str, Sequence[str], None] = '177809827825'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('vpn_session_log', sa.Column('bytes_uploaded', sa.BigInteger(), nullable=True, server_default='0'))
    op.add_column('vpn_session_log', sa.Column('bytes_downloaded', sa.BigInteger(), nullable=True, server_default='0'))
    op.add_column('vpn_session_log', sa.Column('last_activity_at', sa.DateTime(), nullable=True))
    op.add_column('vpn_session_log', sa.Column('anomaly_score', sa.Integer(), nullable=False, server_default='0'))


def downgrade() -> None:
    op.drop_column('vpn_session_log', 'anomaly_score')
    op.drop_column('vpn_session_log', 'last_activity_at')
    op.drop_column('vpn_session_log', 'bytes_downloaded')
    op.drop_column('vpn_session_log', 'bytes_uploaded')
