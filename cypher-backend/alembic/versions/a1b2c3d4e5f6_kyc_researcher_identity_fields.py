"""Add gender, full_name_on_id, full_name_arabic columns to researcher table

Revision ID: a1b2c3d4e5f6
Revises: f3a1b2c4d5e6
Create Date: 2026-05-13 17:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = 'a1b2c3d4e5f6'
down_revision = 'f3a1b2c4d5e6'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('researcher', sa.Column('gender', sa.String(10), nullable=True))
    op.add_column('researcher', sa.Column('full_name_on_id', sa.String(500), nullable=True))
    op.add_column('researcher', sa.Column('full_name_arabic', sa.String(500), nullable=True))


def downgrade() -> None:
    op.drop_column('researcher', 'full_name_arabic')
    op.drop_column('researcher', 'full_name_on_id')
    op.drop_column('researcher', 'gender')
