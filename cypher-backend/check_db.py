import os
import sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app.models.application import Program_Researcher, Application
from app.models.finance import Invoice
from app.utils.uuid_helpers import bin_to_uuid

print("Fetching Database State...")
db = SessionLocal()

prs = db.query(Program_Researcher).all()
print(f"Total Program_Researchers: {len(prs)}")
for pr in prs:
    print(f"PR - ProgID: {bin_to_uuid(pr.program_id)}, ResID: {bin_to_uuid(pr.researcher_id)}, Status: {pr.status}, NDA_Status: {pr.nda_status}, SignerIP: {pr.signer_ip}")

apps = db.query(Application).all()
for a in apps:
    print(f"App - ID: {bin_to_uuid(a.application_id)}, Status: {a.status}, ResID: {bin_to_uuid(a.researcher_id)}")

invs = db.query(Invoice).all()
for i in invs:
    print(f"Invoice - ID: {bin_to_uuid(i.invoice_id)}, Status: {i.status}, Report_id: {i.report_id}")

db.close()
