"""Merge heads

Revision ID: 9ecec662f155
Revises: 3a9f1b2c4d5e, a1b2c3d4e5f6, egp_only_20260506
Create Date: 2026-05-14 03:03:23.127830

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9ecec662f155'
down_revision: Union[str, Sequence[str], None] = ('3a9f1b2c4d5e', 'a1b2c3d4e5f6', 'egp_only_20260506')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
