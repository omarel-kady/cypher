"""
One-time data migration script: MySQL (XAMPP) → Supabase (PostgreSQL)

Usage:
    python migrate_mysql_to_supabase.py

Set your Supabase DB password in the SUPABASE_PASSWORD variable below,
or as environment variable: SUPABASE_PASSWORD=yourpassword python migrate_mysql_to_supabase.py
"""

import os
import json
import pymysql
import psycopg2
import psycopg2.extras
from decimal import Decimal
from datetime import datetime, date

# ─── Connection settings ──────────────────────────────────────────────────────

MYSQL_HOST = "127.0.0.1"
MYSQL_PORT = 3306
MYSQL_USER = "root"
MYSQL_PASSWORD = ""
MYSQL_DB = "cypher_platform"

SUPABASE_HOST = "db.lytvhqhvfuwetzzrokty.supabase.co"
SUPABASE_PORT = 5432
SUPABASE_USER = "postgres"
SUPABASE_DB = "postgres"
SUPABASE_PASSWORD = os.environ.get("SUPABASE_PASSWORD", "Cypher@yofo4")

# ─── UUID helpers (MySQL BINARY(16) swap=1 → UUID string) ────────────────────

def bin_to_uuid(b) -> str | None:
    if b is None:
        return None
    if isinstance(b, str):
        return b
    # Reverse the MySQL byte-swap: original = time_lo(4) time_mid(2) time_hi(2) rest(8)
    original = b[4:8] + b[2:4] + b[0:2] + b[8:]
    import uuid as _uuid
    return str(_uuid.UUID(bytes=bytes(original)))


# ─── Per-table UUID column definitions ───────────────────────────────────────
# Maps table_name → list of column names that are stored as BINARY(16) UUID

UUID_COLS = {
    "user":                 ["user_id"],
    "researcher":           ["researcher_id", "user_id"],
    "staff":                ["staff_id", "user_id"],
    "admin":                ["admin_id", "user_id"],
    "organization":         ["organization_id", "owner_id"],
    "organization_member":  ["organization_id", "user_id"],
    "org_invitation":       ["invitation_id", "organization_id"],
    "triage_team":          ["triage_team_id"],
    "internal_team":        ["internal_team_id"],
    "program":              ["program_id", "organization_id"],
    "program_setting":      ["setting_id", "program_id"],
    "program_reward_config":["config_id", "program_id"],
    "scope":                ["scope_id", "program_id"],
    "program_invitation":   ["invitation_id", "program_id", "invited_researcher_id"],
    "application":          ["application_id", "program_id", "researcher_id", "reviewed_by_user_id"],
    "program_researcher":   ["program_researcher_id", "program_id", "researcher_id"],
    "vulnerability_report": ["report_id", "researcher_id", "program_id"],
    "bug":                  ["bug_id", "report_id"],
    "attachment":           ["attachment_id", "report_id"],
    "report_comment":       ["comment_id", "report_id", "triage_team_id"],
    "triage":               ["triage_id", "bug_id", "triage_team_id"],
    "similar_bug":          ["id", "triage_id", "similar_bug_id"],
    "wallet":               ["wallet_id", "user_id", "organization_id"],
    "ledger_entry":         ["ledger_id", "wallet_id", "reference_id"],
    "invoice":              ["invoice_id", "organization_id", "program_id", "report_id"],
    "payment":              ["payment_id", "invoice_id"],
    "bounty_payout":        ["payout_id", "bug_id", "invoice_id", "researcher_id"],
    "withdrawal":           ["withdrawal_id", "wallet_id"],
    "verification_document":["document_id", "user_id", "verified_by_user_id"],
    "review":               ["review_id", "report_id", "reviewer_user_id"],
    "dispute":              ["dispute_id", "created_by_user_id", "report_id", "review_id", "resolved_by_admin_id"],
    "audit_log":            ["log_id", "user_id", "target_entity_id"],
    "rate_limit":           ["user_id"],
    "abuse_score":          ["user_id"],
}

# JSON columns that MySQL returns as strings and need no extra processing
# (psycopg2 with Json adapter handles them fine as dicts/lists)
JSON_COLS = {
    "triage":    ["similar_bug_ids"],
    "audit_log": ["old_payload", "new_payload"],
}

# LargeBinary columns — keep as bytes (AES-256 encrypted blobs)
BINARY_COLS = {
    "vulnerability_report": ["account_details"],
}

# FK-safe insert order (parent tables before children)
INSERT_ORDER = [
    "currency",
    "user",
    "researcher",
    "staff",
    "admin",
    "organization",
    "organization_member",
    "org_invitation",
    "triage_team",
    "internal_team",
    "program",
    "program_setting",
    "program_reward_config",
    "scope",
    "program_invitation",
    "application",
    "program_researcher",
    "vulnerability_report",
    "bug",
    "attachment",
    "report_comment",
    "triage",
    "similar_bug",
    "wallet",
    "ledger_entry",
    "invoice",
    "payment",
    "bounty_payout",
    "withdrawal",
    "verification_document",
    "review",
    "dispute",
    "audit_log",
    "rate_limit",
    "abuse_score",
]


def coerce_value(value, col_name, table_name):
    """Convert a MySQL row value to a PostgreSQL-compatible Python value."""
    # Decode UUID binary columns
    if table_name in UUID_COLS and col_name in UUID_COLS[table_name]:
        return bin_to_uuid(value)

    # Parse JSON columns (MySQL may return them as str or dict)
    if table_name in JSON_COLS and col_name in JSON_COLS[table_name]:
        if value is None:
            return None
        if isinstance(value, str):
            return json.loads(value)
        return value  # already parsed by pymysql

    # LargeBinary — pass through as bytes
    if table_name in BINARY_COLS and col_name in BINARY_COLS[table_name]:
        return value  # bytes or None

    # MySQL TINYINT(1) booleans come back as int 0/1
    if isinstance(value, int) and col_name.startswith("is_") or col_name in (
        "mfa_enabled", "phone_verified", "mfa_confirmed",
        "allow_duplicates", "allow_public_disclosure",
        "is_disputed", "dispute_resolved",
    ):
        if isinstance(value, int) and not isinstance(value, bool):
            return bool(value)

    # Decimal — psycopg2 handles Decimal natively, but convert str to Decimal if needed
    if isinstance(value, str):
        try:
            # Only convert if it looks like a number (for total_earnings stored as string)
            float(value)
            return value  # keep as string — model stores it as string
        except (ValueError, TypeError):
            pass

    return value


def migrate_table(mysql_cur, pg_cur, table_name):
    mysql_cur.execute(f"SELECT * FROM `{table_name}`")
    rows = mysql_cur.fetchall()
    if not rows:
        print(f"  {table_name}: 0 rows (skipping)")
        return

    columns = [desc[0] for desc in mysql_cur.description]
    col_placeholders = ", ".join(["%s"] * len(columns))
    col_names = ", ".join([f'"{c}"' for c in columns])
    insert_sql = f'INSERT INTO "{table_name}" ({col_names}) VALUES ({col_placeholders}) ON CONFLICT DO NOTHING'

    converted_rows = []
    for row in rows:
        converted = tuple(
            coerce_value(row[i], columns[i], table_name)
            for i in range(len(columns))
        )
        converted_rows.append(converted)

    psycopg2.extras.execute_batch(pg_cur, insert_sql, converted_rows, page_size=200)
    print(f"  {table_name}: {len(rows)} rows migrated")


def main():
    print("Connecting to MySQL...")
    mysql_conn = pymysql.connect(
        host=MYSQL_HOST,
        port=MYSQL_PORT,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        database=MYSQL_DB,
        charset="utf8mb4",
    )

    print("Connecting to Supabase (PostgreSQL)...")
    pg_conn = psycopg2.connect(
        host=SUPABASE_HOST,
        port=SUPABASE_PORT,
        user=SUPABASE_USER,
        password=SUPABASE_PASSWORD,
        dbname=SUPABASE_DB,
        sslmode="require",
        options="-c search_path=public",
    )
    pg_conn.autocommit = False

    mysql_cur = mysql_conn.cursor()
    pg_cur = pg_conn.cursor()

    print("\nMigrating tables...\n")
    try:
        for table in INSERT_ORDER:
            migrate_table(mysql_cur, pg_cur, table)
        pg_conn.commit()
        print("\nAll tables migrated successfully.")
    except Exception as e:
        pg_conn.rollback()
        print(f"\nERROR: {e}")
        raise
    finally:
        mysql_cur.close()
        mysql_conn.close()
        pg_cur.close()
        pg_conn.close()


if __name__ == "__main__":
    main()
