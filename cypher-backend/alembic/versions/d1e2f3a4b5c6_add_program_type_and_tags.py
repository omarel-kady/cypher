"""add_program_type_and_tags

Revision ID: d1e2f3a4b5c6
Revises: c9a0b1d2e3f4
Create Date: 2026-04-25 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d1e2f3a4b5c6"
down_revision: Union[str, Sequence[str], None] = "c9a0b1d2e3f4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("program", sa.Column("program_type", sa.String(length=50), nullable=False, server_default="WEB"))
    op.add_column("program", sa.Column("tags", sa.JSON(), nullable=True))
    op.alter_column("program", "program_type", server_default=None)


def downgrade() -> None:
    op.drop_column("program", "tags")
    op.drop_column("program", "program_type")
