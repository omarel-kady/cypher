"""add_force_password_change

Revision ID: 9ee2f5349f7e
Revises: e59a0bcb86e9
Create Date: 2026-05-16 15:32:01.309252

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9ee2f5349f7e'
down_revision: Union[str, Sequence[str], None] = 'e59a0bcb86e9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
