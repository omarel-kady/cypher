"""kyc_enhancement_ai_fields

Add selfie_b64, ai_confidence_score, and detailed_reasoning columns
to kyc_verification_report for real AI pipeline and admin review.

Revision ID: a2c4f633e15b
Revises: 7e94f00546f1
Create Date: 2026-05-14 03:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a2c4f633e15b'
down_revision: Union[str, Sequence[str], None] = '7e94f00546f1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'kyc_verification_report',
        sa.Column('selfie_b64', sa.Text(), nullable=True),
    )
    op.add_column(
        'kyc_verification_report',
        sa.Column('ai_confidence_score', sa.Float(), nullable=True),
    )
    op.add_column(
        'kyc_verification_report',
        sa.Column('detailed_reasoning', sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('kyc_verification_report', 'detailed_reasoning')
    op.drop_column('kyc_verification_report', 'ai_confidence_score')
    op.drop_column('kyc_verification_report', 'selfie_b64')
