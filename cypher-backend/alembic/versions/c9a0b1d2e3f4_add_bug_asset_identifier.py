"""add_bug_asset_identifier

Revision ID: c9a0b1d2e3f4
Revises: a7f3c2e1d4b9
Create Date: 2026-04-25 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c9a0b1d2e3f4"
down_revision: Union[str, Sequence[str], None] = "a7f3c2e1d4b9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("bug", sa.Column("asset_identifier", sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column("bug", "asset_identifier")
