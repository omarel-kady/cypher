"""Add WhatsApp MFA, phone verification fields, and brute-force protection

Revision ID: c3d4e5f6g7h8
Revises: a1b2c3d4e5f6
Create Date: 2026-03-16 00:01:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'c3d4e5f6g7h8'
down_revision: Union[str, Sequence[str], None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _column_exists(table: str, column: str) -> bool:
    bind = op.get_bind()
    result = bind.execute(sa.text(
        f"SELECT COUNT(*) FROM information_schema.COLUMNS "
        f"WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '{table}' AND COLUMN_NAME = '{column}'"
    ))
    return result.scalar() > 0


def upgrade() -> None:
    bind = op.get_bind()

    # Extend mfa_method enum to include WHATSAPP (MySQL-specific ALTER)
    bind.execute(sa.text(
        "ALTER TABLE `user` MODIFY COLUMN `mfa_method` "
        "ENUM('TOTP','EMAIL','SMS','WHATSAPP') NULL DEFAULT 'TOTP'"
    ))

    # Phone OTP fields (for phone-number verification flow)
    if not _column_exists('user', 'phone_otp_code'):
        op.add_column('user', sa.Column('phone_otp_code', sa.String(10), nullable=True))
    if not _column_exists('user', 'phone_otp_expires_at'):
        op.add_column('user', sa.Column('phone_otp_expires_at', sa.DateTime(), nullable=True))

    # Track whether the user's phone number has been verified
    if not _column_exists('user', 'phone_verified'):
        op.add_column('user', sa.Column('phone_verified', sa.Boolean(), nullable=False, server_default='0'))

    # Brute-force protection counters for OTP verification
    if not _column_exists('user', 'mfa_otp_attempts'):
        op.add_column('user', sa.Column('mfa_otp_attempts', sa.Integer(), nullable=False, server_default='0'))
    if not _column_exists('user', 'mfa_otp_locked_until'):
        op.add_column('user', sa.Column('mfa_otp_locked_until', sa.DateTime(), nullable=True))


def downgrade() -> None:
    bind = op.get_bind()

    op.drop_column('user', 'mfa_otp_locked_until')
    op.drop_column('user', 'mfa_otp_attempts')
    op.drop_column('user', 'phone_verified')
    op.drop_column('user', 'phone_otp_expires_at')
    op.drop_column('user', 'phone_otp_code')

    # Revert mfa_method enum
    bind.execute(sa.text(
        "ALTER TABLE `user` MODIFY COLUMN `mfa_method` "
        "ENUM('TOTP','EMAIL','SMS') NULL DEFAULT 'TOTP'"
    ))
