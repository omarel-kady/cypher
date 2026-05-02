"""Add disclosure policy fields, researcher flags, triage_note table

Revision ID: c3d5e7f91b23
Revises: d1e2f3a4b5c6
Create Date: 2026-05-02

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "c3d5e7f91b23"
down_revision: Union[str, Sequence[str], None] = "d1e2f3a4b5c6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Disclosure fields on vulnerability_report
    op.add_column("vulnerability_report", sa.Column("disclosure_requested_at", sa.DateTime(), nullable=True))
    op.add_column("vulnerability_report", sa.Column("disclosure_approved_at", sa.DateTime(), nullable=True))
    op.add_column("vulnerability_report", sa.Column("disclosure_deadline", sa.DateTime(), nullable=True))
    op.add_column("vulnerability_report", sa.Column(
        "is_publicly_disclosed", sa.Boolean(), nullable=False, server_default=sa.text("false")
    ))

    # Researcher profile visibility / hall-of-fame opt-in
    op.add_column("researcher", sa.Column(
        "profile_is_public", sa.Boolean(), nullable=False, server_default=sa.text("false")
    ))
    op.add_column("researcher", sa.Column(
        "hall_of_fame_opt_in", sa.Boolean(), nullable=False, server_default=sa.text("true")
    ))

    # Suspension support on user
    op.add_column("user", sa.Column("suspended_until", sa.DateTime(), nullable=True))

    # Triage internal notes table
    op.create_table(
        "triage_note",
        sa.Column("note_id", postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column("report_id", postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column("staff_user_id", postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column("note_text", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["report_id"], ["vulnerability_report.report_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["staff_user_id"], ["user.user_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("note_id"),
    )
    op.create_index("ix_triage_note_report_id", "triage_note", ["report_id"])


def downgrade() -> None:
    op.drop_index("ix_triage_note_report_id", table_name="triage_note")
    op.drop_table("triage_note")
    op.drop_column("user", "suspended_until")
    op.drop_column("researcher", "hall_of_fame_opt_in")
    op.drop_column("researcher", "profile_is_public")
    op.drop_column("vulnerability_report", "is_publicly_disclosed")
    op.drop_column("vulnerability_report", "disclosure_deadline")
    op.drop_column("vulnerability_report", "disclosure_approved_at")
    op.drop_column("vulnerability_report", "disclosure_requested_at")
