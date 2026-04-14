"""kyc_image_b64_columns

Add id_front_b64 and id_back_b64 TEXT columns to kyc_verification_report.
These store base64-encoded image data so the Celery worker (a separate
Railway service) can run Gemini OCR without needing shared filesystem access.

Revision ID: f3a1b2c4d5e6
Revises: db8a5fc7aefa
Create Date: 2026-04-14 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'f3a1b2c4d5e6'
down_revision: Union[str, Sequence[str], None] = 'db8a5fc7aefa'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'kyc_verification_report',
        sa.Column('id_front_b64', sa.Text(), nullable=True),
    )
    op.add_column(
        'kyc_verification_report',
        sa.Column('id_back_b64', sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('kyc_verification_report', 'id_back_b64')
    op.drop_column('kyc_verification_report', 'id_front_b64')
