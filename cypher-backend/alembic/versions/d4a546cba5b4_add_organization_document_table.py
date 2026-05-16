"""add_organization_document_table

Revision ID: d4a546cba5b4
Revises: f1a2b3c4d5e6
Create Date: 2026-05-16 21:12:27.663940

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from app.utils.uuid_helpers import UUIDType

# revision identifiers, used by Alembic.
revision: str = 'd4a546cba5b4'
down_revision: Union[str, Sequence[str], None] = 'f1a2b3c4d5e6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('organization_document',
        sa.Column('document_id', UUIDType(), nullable=False),
        sa.Column('organization_id', UUIDType(), nullable=False),
        sa.Column('file_path', sa.String(length=500), nullable=False),
        sa.Column('document_type', sa.String(length=50), nullable=False),
        sa.Column('uploaded_at', sa.DateTime(), nullable=False),
        sa.Column('verified_status', sa.Enum('PENDING', 'SUBMITTED', 'VERIFIED', 'REJECTED', name='orgverifiedstatus'), nullable=False),
        sa.Column('admin_feedback', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['organization_id'], ['organization.organization_id'], ),
        sa.PrimaryKeyConstraint('document_id')
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table('organization_document')
