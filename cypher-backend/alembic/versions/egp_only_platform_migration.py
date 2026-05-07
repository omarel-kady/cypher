"""egp_only_platform_migration

Revision ID: egp_only_20260506
Revises: 0ce99e9688e0, ee1c27af9d15
Create Date: 2026-05-06 22:45:00.000000
"""
from typing import Sequence, Union

from alembic import op


revision: str = "egp_only_20260506"
down_revision: Union[str, Sequence[str], None] = ("0ce99e9688e0", "ee1c27af9d15")
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        INSERT INTO currency (currency_code, name, symbol)
        VALUES ('EGP', 'Egyptian Pound', 'EGP')
        ON CONFLICT (currency_code) DO UPDATE
        SET name = EXCLUDED.name, symbol = EXCLUDED.symbol
        """
    )
    op.execute(
        """
        DO $$ BEGIN
            ALTER TYPE paymentmethod ADD VALUE IF NOT EXISTS 'MEEZA_CARD';
            ALTER TYPE paymentmethod ADD VALUE IF NOT EXISTS 'LOCAL_BANK_GATEWAY';
        EXCEPTION
            WHEN undefined_object THEN NULL;
        END $$;
        """
    )

    # Convert only rows explicitly marked USD. Existing EGP rows are treated as already correct.
    op.execute(
        """
        CREATE TEMP TABLE egp_migration_usd_programs AS
        SELECT DISTINCT program_id
        FROM invoice
        WHERE currency = 'USD' AND program_id IS NOT NULL
        """
    )
    op.execute(
        """
        CREATE TEMP TABLE egp_migration_usd_researchers AS
        SELECT DISTINCT r.researcher_id
        FROM researcher r
        JOIN wallet w ON w.user_id = r.user_id
        WHERE w.currency_code = 'USD'
        """
    )
    op.execute(
        """
        UPDATE ledger_entry le
        SET amount = le.amount * 50,
            balance_after = le.balance_after * 50
        FROM wallet w
        WHERE le.wallet_id = w.wallet_id
          AND w.currency_code = 'USD'
        """
    )
    op.execute("UPDATE wallet SET current_balance = current_balance * 50, currency_code = 'EGP' WHERE currency_code = 'USD'")
    op.execute("UPDATE invoice SET total_bounty_amount = total_bounty_amount * 50, researcher_bounty_amount = researcher_bounty_amount * 50, currency = 'EGP' WHERE currency = 'USD'")
    op.execute("UPDATE payment SET amount = amount * 50, currency = 'EGP' WHERE currency = 'USD'")
    op.execute("UPDATE bounty_payout SET researcher_amount = researcher_amount * 50, platform_fee = platform_fee * 50, currency = 'EGP' WHERE currency = 'USD'")
    op.execute("UPDATE withdrawal SET amount = amount * 50, currency = 'EGP' WHERE currency = 'USD'")

    op.execute(
        """
        UPDATE program_reward_config
        SET low_bounty_min = low_bounty_min * 50,
            low_bounty_max = low_bounty_max * 50,
            medium_bounty_min = medium_bounty_min * 50,
            medium_bounty_max = medium_bounty_max * 50,
            high_bounty_min = high_bounty_min * 50,
            high_bounty_max = high_bounty_max * 50,
            critical_bounty_min = critical_bounty_min * 50,
            critical_bounty_max = critical_bounty_max * 50
        WHERE program_id IN (SELECT program_id FROM egp_migration_usd_programs)
        """
    )
    op.execute(
        """
        UPDATE researcher
        SET total_earnings = ((NULLIF(total_earnings, '')::numeric * 50)::numeric(15,2))::text
        WHERE NULLIF(total_earnings, '') IS NOT NULL
          AND NULLIF(total_earnings, '')::numeric > 0
          AND researcher_id IN (SELECT researcher_id FROM egp_migration_usd_researchers)
        """
    )


def downgrade() -> None:
    # Data conversion is intentionally not reversed to avoid corrupting mixed historical finance rows.
    pass
