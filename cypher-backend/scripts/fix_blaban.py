import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from app.database import SessionLocal
from app.models.org import Organization, OrgVerifiedStatus

session = SessionLocal()
org = session.query(Organization).filter(Organization.name == 'blaban').first()
if org:
    org.reputation_score = 4.92
    org.description = 'Industrial grade security protocol management hub for Blaban infrastructure.'
    org.verified_status = OrgVerifiedStatus.VERIFIED
    org.industry = 'Advanced Security'
    org.country = 'United Kingdom'
    session.commit()
    print('Organization blaban updated to premium status.')
else:
    print('Organization blaban not found.')
session.close()
