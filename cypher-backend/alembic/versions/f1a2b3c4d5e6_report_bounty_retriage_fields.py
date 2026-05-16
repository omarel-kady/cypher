"""report_bounty_retriage_fields

Revision ID: f1a2b3c4d5e6
Revises: 9ee2f5349f7e
Create Date: 2026-05-16 16:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f1a2b3c4d5e6'
down_revision: Union[str, Sequence[str], None] = '9ee2f5349f7e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute('SET statement_timeout TO 0')
    op.add_column(
        'bug',
        sa.Column('final_bounty_amount', sa.DECIMAL(precision=10, scale=2), nullable=True),
    )
    op.add_column(
        'vulnerability_report',
        sa.Column('retriage_round', sa.Integer(), nullable=False, server_default='0'),
    )
    op.add_column(
        'vulnerability_report',
        sa.Column('latest_org_feedback', sa.Text(), nullable=True),
    )
    op.alter_column('vulnerability_report', 'retriage_round', server_default=None)


def downgrade() -> None:
    op.execute('SET statement_timeout TO 0')
    op.drop_column('vulnerability_report', 'latest_org_feedback')
    op.drop_column('vulnerability_report', 'retriage_round')
    op.drop_column('bug', 'final_bounty_amount')
