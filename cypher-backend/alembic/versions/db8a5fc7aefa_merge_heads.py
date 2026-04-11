"""merge_heads

Revision ID: db8a5fc7aefa
Revises: 68012f07e2dc, e1f2a3b4c5d6
Create Date: 2026-04-11 17:26:38.642391

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'db8a5fc7aefa'
down_revision: Union[str, Sequence[str], None] = ('68012f07e2dc', 'e1f2a3b4c5d6')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
