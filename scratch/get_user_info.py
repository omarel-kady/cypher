import os
import sys

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), 'cypher-backend'))

from dotenv import load_dotenv
load_dotenv(os.path.join(os.getcwd(), 'cypher-backend', '.env'))

from sqlalchemy import text
from app.database import SessionLocal

db = SessionLocal()
try:
    user = db.execute(text("SELECT user_id, email, username FROM \"user\" WHERE email = 'youssef.yoya.yoyo@gmail.com'")).fetchone()
    if user:
        print(f"USER_ID: {user[0]}")
        print(f"USERNAME: {user[2]}")
        
        # Check if researcher exists
        researcher = db.execute(text(f"SELECT researcher_id FROM researcher WHERE user_id = '{user[0]}'")).fetchone()
        if researcher:
            print(f"RESEARCHER_ID: {researcher[0]}")
        else:
            print("No researcher found.")
            
        # Get a program ID to submit to
        program = db.execute(text("SELECT program_id, title FROM program LIMIT 1")).fetchone()
        if program:
            print(f"PROGRAM_ID: {program[0]}")
            print(f"PROGRAM_TITLE: {program[1]}")
    else:
        print("User not found.")
finally:
    db.close()
