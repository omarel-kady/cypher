"""kyc_pipeline_schema

Revision ID: b2f4a8c91e37
Revises: a351b1c66924
Create Date: 2026-03-24

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql as pg

# revision identifiers, used by Alembic.
revision = "b2f4a8c91e37"
down_revision = "a351b1c66924"
branch_labels = None
depends_on = None

def upgrade():
    conn = op.get_bind()

    # ------------------------------------------------------------------
    # 0. Create ENUM types idempotently utilizing raw SQL
    # ------------------------------------------------------------------
    conn.execute(sa.text("""
        DO $$ BEGIN
            CREATE TYPE kycstatus AS ENUM (
                'PROCESSING', 'PENDING_ADMIN_REVIEW', 'APPROVED', 'REJECTED'
            );
        EXCEPTION WHEN duplicate_object THEN null;
        END $$;
    """))

    conn.execute(sa.text("""
        DO $$ BEGIN
            CREATE TYPE capturemethod AS ENUM (
                'FILE_UPLOAD', 'GUIDED_CAMERA'
            );
        EXCEPTION WHEN duplicate_object THEN null;
        END $$;
    """))

    kycstatus_col = pg.ENUM(
        "PROCESSING", "PENDING_ADMIN_REVIEW", "APPROVED", "REJECTED",
        name="kycstatus", create_type=False
    )
    capturemethod_col = pg.ENUM(
        "FILE_UPLOAD", "GUIDED_CAMERA",
        name="capturemethod", create_type=False
    )

    # ------------------------------------------------------------------
    # 1. Create kyc_verification_report table
    # ------------------------------------------------------------------
    op.create_table(
        "kyc_verification_report",
        sa.Column("report_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("id_front_path", sa.String(500), nullable=True),
        sa.Column("id_back_path", sa.String(500), nullable=True),
        sa.Column("selfie_path", sa.String(500), nullable=True),
        sa.Column("ocr_extracted_data", sa.JSON(), nullable=True),
        sa.Column("face_match_confidence", sa.Float(), nullable=True),
        sa.Column("validation_results", sa.JSON(), nullable=True),
        sa.Column(
            "overall_status",
            kycstatus_col,
            nullable=False,
            server_default="PROCESSING",
        ),
        sa.Column("submitted_at", sa.DateTime(), nullable=False),
        sa.Column("reviewed_at", sa.DateTime(), nullable=True),
        sa.Column("reviewed_by_user_id", sa.Uuid(), nullable=True),
        sa.Column("admin_feedback", sa.Text(), nullable=True),
        sa.Column("admin_override_reason", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["user.user_id"]),
        sa.ForeignKeyConstraint(
            ["reviewed_by_user_id"], ["user.user_id"], name="fk_kyc_reviewed_by"
        ),
        sa.PrimaryKeyConstraint("report_id"),
    )
    op.create_index("ix_kyc_report_user_id", "kyc_verification_report", ["user_id"])

    # ------------------------------------------------------------------
    # 2. Add columns to verification_document
    # ------------------------------------------------------------------
    op.add_column(
        "verification_document",
        sa.Column("capture_method", capturemethod_col, nullable=True),
    )
    # Set existing rows to FILE_UPLOAD
    op.execute("UPDATE verification_document SET capture_method = 'FILE_UPLOAD' WHERE capture_method IS NULL")
    
    op.add_column(
        "verification_document",
        sa.Column("kyc_report_id", sa.Uuid(), nullable=True),
    )
    op.create_foreign_key(
        "fk_verdoc_kyc_report",
        "verification_document",
        "kyc_verification_report",
        ["kyc_report_id"],
        ["report_id"],
    )

    # ------------------------------------------------------------------
    # 3. Add KYC columns to researcher
    # ------------------------------------------------------------------
    op.add_column("researcher", sa.Column("date_of_birth", sa.Date(), nullable=True))
    op.add_column("researcher", sa.Column("nationality", sa.String(100), nullable=True))
    op.add_column("researcher", sa.Column("kyc_address", sa.String(500), nullable=True))
    op.add_column("researcher", sa.Column("id_number", sa.String(255), nullable=True))

    # ------------------------------------------------------------------
    # 4. Add KYC columns to organization
    # ------------------------------------------------------------------
    op.add_column("organization", sa.Column("registration_number", sa.String(255), nullable=True))
    op.add_column("organization", sa.Column("registered_address", sa.String(500), nullable=True))
    op.add_column("organization", sa.Column("legal_representative_name", sa.String(255), nullable=True))


def downgrade():
    op.drop_column("organization", "legal_representative_name")
    op.drop_column("organization", "registered_address")
    op.drop_column("organization", "registration_number")

    op.drop_column("researcher", "id_number")
    op.drop_column("researcher", "kyc_address")
    op.drop_column("researcher", "nationality")
    op.drop_column("researcher", "date_of_birth")

    op.drop_constraint(
        "fk_verdoc_kyc_report", "verification_document", type_="foreignkey"
    )
    op.drop_column("verification_document", "kyc_report_id")
    op.drop_column("verification_document", "capture_method")

    op.drop_index("ix_kyc_report_user_id", table_name="kyc_verification_report")
    op.drop_table("kyc_verification_report")

    op.execute("DROP TYPE IF EXISTS capturemethod CASCADE")
    op.execute("DROP TYPE IF EXISTS kycstatus CASCADE")
