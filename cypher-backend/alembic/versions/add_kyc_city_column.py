"""Add kyc_city column to researcher and retroactively verify organizations with approved docs

Revision ID: add_kyc_city_column
Revises: f7c2d9a1b3e4
Create Date: 2026-05-24 02:46:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'add_kyc_city_column'
down_revision: Union[str, Sequence[str], None] = 'f7c2d9a1b3e4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add kyc_city column to researcher table (only if it doesn't already exist)
    conn = op.get_bind()
    res = conn.execute(sa.text(
        "SELECT column_name FROM information_schema.columns "
        "WHERE table_name='researcher' AND column_name='kyc_city'"
    )).fetchone()
    
    if not res:
        op.add_column('researcher', sa.Column('kyc_city', sa.String(length=100), nullable=True))

    # 2. Retroactively verify organizations that have an approved verification document
    op.execute(
        sa.text(
            "UPDATE organization "
            "SET verified_status = 'VERIFIED' "
            "WHERE organization_id IN ("
            "    SELECT om.organization_id "
            "    FROM organization_member om "
            "    JOIN verification_document vd ON om.user_id = vd.user_id "
            "    WHERE vd.verification_status = 'APPROVED' AND om.is_active = true"
            ")"
        )
    )


def downgrade() -> None:
    # Remove the column
    op.drop_column('researcher', 'kyc_city')
