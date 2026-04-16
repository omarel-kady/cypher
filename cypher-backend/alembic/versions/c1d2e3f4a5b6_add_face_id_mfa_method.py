"""add FACE_ID to mfamethod enum

Revision ID: c1d2e3f4a5b6
Revises: 0ce99e9688e0
Create Date: 2026-04-15 12:00:00.000000

NOTE: The ALTER TYPE was applied directly to the database before this migration
file was created. The upgrade() is guarded so it is safe to run even if the
value already exists (PostgreSQL >= 9.1 does not support IF NOT EXISTS on
ALTER TYPE ... ADD VALUE, so we check pg_enum first).
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import text


# revision identifiers, used by Alembic.
revision = 'c1d2e3f4a5b6'
down_revision = '0ce99e9688e0'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Check whether FACE_ID already exists before trying to add it.
    # This makes the migration idempotent (safe to re-run).
    conn = op.get_bind()
    result = conn.execute(
        text(
            "SELECT 1 FROM pg_enum "
            "JOIN pg_type ON pg_enum.enumtypid = pg_type.oid "
            "WHERE pg_type.typname = 'mfamethod' "
            "AND pg_enum.enumlabel = 'FACE_ID'"
        )
    ).fetchone()

    if result is None:
        # Value not present yet — add it.
        op.execute("ALTER TYPE mfamethod ADD VALUE 'FACE_ID'")


def downgrade() -> None:
    # PostgreSQL does not support removing enum values without recreating the
    # type, which is a destructive operation.  We raise intentionally to
    # prevent accidental rollback.
    raise NotImplementedError(
        "Downgrading the mfamethod enum (removing FACE_ID) is not supported. "
        "Recreate the type manually if needed."
    )
