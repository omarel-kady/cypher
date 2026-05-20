"""null_out_legacy_whatsapp_mfa

Revision ID: f7c2d9a1b3e4
Revises: d4a546cba5b4
Create Date: 2026-05-20 19:55:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f7c2d9a1b3e4'
down_revision: Union[str, Sequence[str], None] = 'd4a546cba5b4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute(
        sa.text(
            'UPDATE "user" '
            'SET mfa_method = NULL '
            "WHERE mfa_method::text = 'WHATSAPP'"
        )
    )


def downgrade() -> None:
    """Downgrade schema."""
    # Irreversible data cleanup: legacy WHATSAPP rows were normalized to NULL.
    pass
