"""add researcher skills interests fields

Revision ID: e4f1a2b3c4d5
Revises: d0e4bdc8a55d
Create Date: 2026-04-10 18:05:00

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "e4f1a2b3c4d5"
down_revision: Union[str, Sequence[str], None] = "d0e4bdc8a55d"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("researcher", sa.Column("hacking_activity_frequency", sa.String(length=50), nullable=True))
    op.add_column("researcher", sa.Column("experience_level", sa.String(length=50), nullable=True))
    op.add_column("researcher", sa.Column("opportunity_types", sa.JSON(), nullable=True))
    op.add_column("researcher", sa.Column("skills_json", sa.JSON(), nullable=True))
    op.add_column("researcher", sa.Column("skills_bio", sa.Text(), nullable=True))
    op.add_column("researcher", sa.Column("technology_skills", sa.JSON(), nullable=True))
    op.add_column("researcher", sa.Column("asset_types", sa.JSON(), nullable=True))
    op.add_column("researcher", sa.Column("vulnerability_types", sa.JSON(), nullable=True))
    op.add_column("researcher", sa.Column("certifications", sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column("researcher", "certifications")
    op.drop_column("researcher", "vulnerability_types")
    op.drop_column("researcher", "asset_types")
    op.drop_column("researcher", "technology_skills")
    op.drop_column("researcher", "skills_bio")
    op.drop_column("researcher", "skills_json")
    op.drop_column("researcher", "opportunity_types")
    op.drop_column("researcher", "experience_level")
    op.drop_column("researcher", "hacking_activity_frequency")
