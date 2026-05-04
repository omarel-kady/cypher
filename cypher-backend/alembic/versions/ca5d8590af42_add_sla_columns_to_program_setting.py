"""add_sla_columns_to_program_setting

Revision ID: ca5d8590af42
Revises: f5g7h9j11k23
Create Date: 2026-05-03 08:34:25.354014

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'ca5d8590af42'
down_revision: Union[str, Sequence[str], None] = 'f5g7h9j11k23'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('program_setting', sa.Column('sla_initial_response_days', sa.Integer(), nullable=True))
    op.add_column('program_setting', sa.Column('sla_resolution_days', sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column('program_setting', 'sla_resolution_days')
    op.drop_column('program_setting', 'sla_initial_response_days')
