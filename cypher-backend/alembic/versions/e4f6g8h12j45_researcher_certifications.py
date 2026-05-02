"""Add researcher_certification table

Revision ID: e4f6g8h12j45
Revises: c3d5e7f91b23
Create Date: 2026-05-02

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "e4f6g8h12j45"
down_revision: Union[str, Sequence[str], None] = "c3d5e7f91b23"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "researcher_certification",
        sa.Column("cert_id", postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column("researcher_id", postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column("certification_type", sa.String(100), nullable=False),
        sa.Column("earned_at", sa.DateTime(), nullable=False),
        sa.Column("report_count", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.ForeignKeyConstraint(
            ["researcher_id"], ["researcher.researcher_id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("cert_id"),
    )
    op.create_index(
        "ix_researcher_certification_researcher_id",
        "researcher_certification",
        ["researcher_id"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_researcher_certification_researcher_id",
        table_name="researcher_certification",
    )
    op.drop_table("researcher_certification")
