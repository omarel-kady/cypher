"""Add AI KYC fields manual 2

Revision ID: 7e94f00546f1
Revises: 9ecec662f155
Create Date: 2026-05-14 03:05:58.007422

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7e94f00546f1'
down_revision: Union[str, Sequence[str], None] = '9ecec662f155'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('kyc_verification_report', sa.Column('ai_summary', sa.String(length=50), nullable=True))
    op.add_column('kyc_verification_report', sa.Column('ai_notes', sa.Text(), nullable=True))
    op.add_column('kyc_verification_report', sa.Column('risk_level', sa.String(length=50), nullable=True))
    op.add_column('kyc_verification_report', sa.Column('verification_rating', sa.Float(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('kyc_verification_report', 'verification_rating')
    op.drop_column('kyc_verification_report', 'risk_level')
    op.drop_column('kyc_verification_report', 'ai_notes')
    op.drop_column('kyc_verification_report', 'ai_summary')
