"""add triage_message table

Revision ID: a7f3c2e1d4b9
Revises: 8eb6326a5362
Create Date: 2026-04-19 12:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = 'a7f3c2e1d4b9'
down_revision: Union[str, Sequence[str], None] = '8eb6326a5362'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'triage_message',
        sa.Column('message_id',     postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('report_id',      postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('sender_id',      postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('content',        sa.Text(), nullable=False),
        sa.Column('is_from_triage', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('is_read',        sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('created_at',     sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['report_id'], ['vulnerability_report.report_id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['sender_id'],  ['user.user_id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('message_id'),
    )
    op.create_index('ix_triage_message_report_id', 'triage_message', ['report_id'])


def downgrade() -> None:
    op.drop_index('ix_triage_message_report_id', table_name='triage_message')
    op.drop_table('triage_message')
