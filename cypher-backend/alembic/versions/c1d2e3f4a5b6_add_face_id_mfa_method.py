"""add_face_id_mfa_method

Alembic cannot auto-detect ENUM value additions, so this migration
manually alters the mfa_method column to include the FACE_ID value.

Revision ID: c1d2e3f4a5b6
Revises: db8a5fc7aefa
Create Date: 2026-04-15
"""

from __future__ import annotations

from alembic import op

# revision identifiers
revision = 'c1d2e3f4a5b6'
down_revision = None  # DB was at untracked revision 0ce99e9688e0; FACE_ID enum applied manually
branch_labels = None
depends_on = None


def upgrade() -> None:
    # PostgreSQL: add the new enum value atomically
    # MySQL: ALTER TABLE … MODIFY column re-declares the full ENUM list
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == 'postgresql':
        op.execute("ALTER TYPE mfamethod ADD VALUE IF NOT EXISTS 'FACE_ID'")
    else:
        # MySQL / MariaDB
        op.execute(
            "ALTER TABLE `user` MODIFY `mfa_method` "
            "ENUM('TOTP','EMAIL','SMS','WHATSAPP','FACE_ID') NULL"
        )


def downgrade() -> None:
    # Removing ENUM values is not safely reversible in most databases.
    # To downgrade: manually update any FACE_ID rows first, then
    # run MODIFY COLUMN without FACE_ID.
    pass
