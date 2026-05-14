from __future__ import annotations

import argparse

from app.database import SessionLocal
from app.models.kyc import KYCVerificationReport
from app.tasks.kyc_tasks import process_kyc_verification
from app.utils.uuid_helpers import bin_to_uuid


def needs_reprocess(report: KYCVerificationReport) -> bool:
    return any(
        (
            report.validation_results and not report.detailed_reasoning,
            report.validation_results and report.verification_rating is None,
            report.validation_results and not report.risk_level,
            report.ocr_extracted_data and report.ai_confidence_score is None,
            report.ocr_extracted_data and not report.ai_summary,
        )
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Reprocess KYC reports with missing AI output fields.")
    parser.add_argument("--report-id", help="Only reprocess a single report UUID.")
    parser.add_argument("--limit", type=int, default=20, help="Max number of reports to reprocess.")
    args = parser.parse_args()

    session = SessionLocal()
    try:
        query = session.query(KYCVerificationReport).order_by(KYCVerificationReport.submitted_at.desc())
        reports = query.all()
        selected: list[KYCVerificationReport] = []

        for report in reports:
            report_uuid = bin_to_uuid(report.report_id)
            if args.report_id and report_uuid != args.report_id:
                continue
            if args.report_id or needs_reprocess(report):
                selected.append(report)
            if not args.report_id and len(selected) >= args.limit:
                break

        if not selected:
            print("No matching reports found.")
            return 0

        print(f"Reprocessing {len(selected)} report(s)...")
        for report in selected:
            report_uuid = bin_to_uuid(report.report_id)
            result = process_kyc_verification.run(report_uuid)
            print(report_uuid, result)

        return 0
    finally:
        session.close()


if __name__ == "__main__":
    raise SystemExit(main())
