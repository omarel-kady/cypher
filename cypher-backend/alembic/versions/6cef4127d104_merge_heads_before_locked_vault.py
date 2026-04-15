"""merge_heads_before_locked_vault

Revision ID: 6cef4127d104
Revises: b1124db5db25, f3a1b2c4d5e6
Create Date: 2026-04-15 14:09:12.385327

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '6cef4127d104'
down_revision: Union[str, Sequence[str], None] = ('b1124db5db25', 'f3a1b2c4d5e6')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
