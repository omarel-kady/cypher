"""Alembic migration: add quality scores to vulnerability_report,
create report_collaborator and org_benchmark tables.

Revision ID: f5g7h9j11k23
Revises: e4f6g8h12j45
Create Date: 2026-05-02
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "f5g7h9j11k23"
down_revision: Union[str, Sequence[str], None] = "e4f6g8h12j45"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # C1: Quality score columns on vulnerability_report
    op.add_column("vulnerability_report", sa.Column("quality_score_reproducibility", sa.Integer(), nullable=True))
    op.add_column("vulnerability_report", sa.Column("quality_score_evidence",        sa.Integer(), nullable=True))
    op.add_column("vulnerability_report", sa.Column("quality_score_clarity",         sa.Integer(), nullable=True))
    op.add_column("vulnerability_report", sa.Column("quality_score_overall",         sa.Float(),   nullable=True))

    # D1: Collaborative reports
    op.create_table(
        "report_collaborator",
        sa.Column("id",                   postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column("report_id",            postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column("researcher_id",        postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column("bounty_split_percent", sa.Integer(),  nullable=False, server_default=sa.text("50")),
        sa.Column("invited_at",           sa.DateTime(), nullable=False),
        sa.Column("accepted_at",          sa.DateTime(), nullable=True),
        sa.Column("status",               sa.String(20), nullable=False, server_default=sa.text("'PENDING'")),
        sa.ForeignKeyConstraint(["report_id"],     ["vulnerability_report.report_id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["researcher_id"], ["researcher.researcher_id"],        ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_report_collaborator_report_id",     "report_collaborator", ["report_id"])
    op.create_index("ix_report_collaborator_researcher_id", "report_collaborator", ["researcher_id"])

    # D2: Org benchmark
    op.create_table(
        "org_benchmark",
        sa.Column("id",                           postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column("organization_id",              postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column("period",                       sa.Date(),     nullable=False),
        sa.Column("grade",                        sa.String(2),  nullable=False),
        sa.Column("mttr_score",                   sa.Float(),    nullable=False, server_default=sa.text("0")),
        sa.Column("program_count_score",          sa.Float(),    nullable=False, server_default=sa.text("0")),
        sa.Column("bounty_pool_score",            sa.Float(),    nullable=False, server_default=sa.text("0")),
        sa.Column("researcher_satisfaction_score",sa.Float(),    nullable=False, server_default=sa.text("0")),
        sa.Column("overall_score",                sa.Float(),    nullable=False, server_default=sa.text("0")),
        sa.Column("computed_at",                  sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["organization_id"], ["organization.organization_id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_org_benchmark_organization_id", "org_benchmark", ["organization_id"])
    op.create_index("ix_org_benchmark_period",          "org_benchmark", ["period"])


def downgrade() -> None:
    op.drop_index("ix_org_benchmark_period",          "org_benchmark")
    op.drop_index("ix_org_benchmark_organization_id", "org_benchmark")
    op.drop_table("org_benchmark")

    op.drop_index("ix_report_collaborator_researcher_id", "report_collaborator")
    op.drop_index("ix_report_collaborator_report_id",     "report_collaborator")
    op.drop_table("report_collaborator")

    op.drop_column("vulnerability_report", "quality_score_overall")
    op.drop_column("vulnerability_report", "quality_score_clarity")
    op.drop_column("vulnerability_report", "quality_score_evidence")
    op.drop_column("vulnerability_report", "quality_score_reproducibility")
