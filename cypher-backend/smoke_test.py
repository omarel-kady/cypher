import asyncio
import os
import sys

# Add the app to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy.orm import Session
from app.database import SessionLocal, engine
from app.models.program import Program, Program_Reward_Config
from app.models.org import Organization
from app.models.finance import Invoice, InvoiceStatus
from app.routers.applications import _create_down_payment_invoice
from app.utils.uuid_helpers import generate_uuid_bin

print("Testing Bounty Logic...")

db = SessionLocal()

# Setup test program
org_id = generate_uuid_bin()
program_id = generate_uuid_bin()

try:
    o = Organization(organization_id=org_id, name="Test Org")
    db.add(o)
    db.commit()

    p = Program(program_id=program_id, organization_id=org_id, title="Test Prog")
    db.add(p)
    db.commit()

    # Bounty configuration 1 (Full)
    config = Program_Reward_Config(
        program_id=program_id,
        low_bounty_min=100, low_bounty_max=500,
        medium_bounty_min=500, medium_bounty_max=1500,
        high_bounty_min=1500, high_bounty_max=5000,
        critical_bounty_min=5000, critical_bounty_max=20000
    )
    db.add(config)
    db.commit()
    
    # Midpoints:
    # low = 300
    # critical = 12500
    # Expected: (12500 + 300) / 2 = 6400
    inv = _create_down_payment_invoice(db, p, None)
    print(f"Test 1 Value: {inv.total_bounty_amount}")
    assert inv.total_bounty_amount == 6400.0, f"Expected 6400.0, got {inv.total_bounty_amount}"
    print("Pass: Full Tier Midpoint calculation")

    # Bounty configuration 2 (No Low/Medium)
    config.low_bounty_max = 0
    config.medium_bounty_max = 0
    db.commit()
    
    # high = 3250
    # crt = 12500
    # expected: (12500 + 3250) / 2 = 7875.0
    inv = _create_down_payment_invoice(db, p, None)
    print(f"Test 2 Value: {inv.total_bounty_amount}")
    assert inv.total_bounty_amount == 7875.0
    print("Pass: Cascading bottom selection!")

except Exception as e:
    print(f"Failure: {e}")
finally:
    db.rollback()
    
    db.query(Program_Reward_Config).filter(Program_Reward_Config.program_id == program_id).delete()
    db.query(Program).filter(Program.program_id == program_id).delete()
    db.query(Organization).filter(Organization.organization_id == org_id).delete()
    db.commit()
    db.close()

print("All tests complete.")
