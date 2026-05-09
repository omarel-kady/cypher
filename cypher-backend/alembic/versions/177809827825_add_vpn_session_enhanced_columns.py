"""add_vpn_session_enhanced_columns

Revision ID: 177809827825
Revises: 9d7a4c3b2e1f
Create Date: 2026-05-06 23:11:18.522603

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '177809827825'
down_revision: Union[str, Sequence[str], None] = '9d7a4c3b2e1f'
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
