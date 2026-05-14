"""Add browser_liveness_score column

Revision ID: e59a0bcb86e9
Revises: a2c4f633e15b
Create Date: 2026-05-14 12:18:59.013254

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e59a0bcb86e9'
down_revision: Union[str, Sequence[str], None] = 'a2c4f633e15b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
