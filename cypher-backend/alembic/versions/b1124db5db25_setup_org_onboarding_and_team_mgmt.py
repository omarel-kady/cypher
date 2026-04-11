"""setup_org_onboarding_and_team_mgmt

Revision ID: b1124db5db25
Revises: db8a5fc7aefa
Create Date: 2026-04-11 17:27:14.143709

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import app.utils.uuid_helpers


# revision identifiers, used by Alembic.
revision: str = 'b1124db5db25'
down_revision: Union[str, Sequence[str], None] = 'db8a5fc7aefa'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Add SUBMITTED value to the enum first (must be committed separately in Postgres)
    op.execute("ALTER TYPE orgverifiedstatus ADD VALUE IF NOT EXISTS 'SUBMITTED'")

    # Update org_invitation table
    op.add_column('org_invitation', sa.Column('hex_code', sa.String(length=64), nullable=True))
    op.add_column('org_invitation', sa.Column('token', sa.String(length=64), nullable=True))
    op.add_column('org_invitation', sa.Column('role_assigned', sa.String(length=50), server_default='MEMBER', nullable=False))
    op.add_column('org_invitation', sa.Column('created_by', app.utils.uuid_helpers.UUIDType(), nullable=True))
    op.alter_column('org_invitation', 'recipient_email',
               existing_type=sa.VARCHAR(length=255),
               nullable=True)
    op.drop_constraint('org_invitation_invitation_code_key', 'org_invitation', type_='unique')
    op.create_unique_constraint(None, 'org_invitation', ['hex_code'])
    op.create_unique_constraint(None, 'org_invitation', ['token'])
    op.create_foreign_key(None, 'org_invitation', 'user', ['created_by'], ['user_id'])
    op.drop_column('org_invitation', 'invitation_code')

    # Update organization table
    op.add_column('organization', sa.Column('legal_company_name', sa.String(length=255), nullable=True))
    op.add_column('organization', sa.Column('billing_contact_email', sa.String(length=255), nullable=True))
    op.add_column('organization', sa.Column('tax_id', sa.String(length=100), nullable=True))
    op.add_column('organization', sa.Column('logo_url', sa.String(length=500), nullable=True))
    op.add_column('organization', sa.Column('onboarding_completed', sa.Boolean(), server_default='false', nullable=False))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('organization', 'onboarding_completed')
    op.drop_column('organization', 'logo_url')
    op.drop_column('organization', 'tax_id')
    op.drop_column('organization', 'billing_contact_email')
    op.drop_column('organization', 'legal_company_name')
    op.add_column('org_invitation', sa.Column('invitation_code', sa.VARCHAR(length=64), autoincrement=False, nullable=True))
    op.drop_constraint(None, 'org_invitation', type_='foreignkey')
    op.drop_constraint(None, 'org_invitation', type_='unique')
    op.drop_constraint(None, 'org_invitation', type_='unique')
    op.create_unique_constraint('org_invitation_invitation_code_key', 'org_invitation', ['invitation_code'])
    op.alter_column('org_invitation', 'recipient_email',
               existing_type=sa.VARCHAR(length=255),
               nullable=False)
    op.drop_column('org_invitation', 'created_by')
    op.drop_column('org_invitation', 'role_assigned')
    op.drop_column('org_invitation', 'token')
    op.drop_column('org_invitation', 'hex_code')
