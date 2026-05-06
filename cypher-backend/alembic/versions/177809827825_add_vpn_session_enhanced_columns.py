"""add_vpn_session_enhanced_columns

Revision ID: 177809827825
Revises: 9d7a4c3b2e1f
Create Date: 2026-05-06 23:11:18.522603

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '177809827825'
down_revision: Union[str, Sequence[str], None] = '9d7a4c3b2e1f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
