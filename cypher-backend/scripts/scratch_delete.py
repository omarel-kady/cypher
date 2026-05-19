import sys
import os
sys.path.append(os.getcwd())

from sqlalchemy import text
from app.database import SessionLocal
from app.models.user import User

def perform_delete():
    db = SessionLocal()
    try:
        u = db.query(User).filter(User.email == 'youssefwmk@gmail.com').first()
        if not u:
            print("User not found.")
            return

        user_id = str(u.user_id)
        
        # 1. Organization
        orgs = db.execute(text("SELECT organization_id FROM organization WHERE owner_id = :uid"), {"uid": user_id}).fetchall()
        print(f"Found orgs: {orgs}")
        for org in orgs:
            org_id = str(org[0])
            print(f"Deleting org: {org_id}")
            
            # Delete programs
            programs = db.execute(text("SELECT program_id FROM program WHERE organization_id = :oid"), {"oid": org_id}).fetchall()
            for p in programs:
                p_id = str(p[0])
                print(f"Deleting program: {p_id}")
                db.execute(text("DELETE FROM program_setting WHERE program_id = :pid"), {"pid": p_id})
                db.execute(text("DELETE FROM program_reward_config WHERE program_id = :pid"), {"pid": p_id})
                db.execute(text("DELETE FROM scope WHERE program_id = :pid"), {"pid": p_id})
                db.execute(text("DELETE FROM program_invitation WHERE program_id = :pid"), {"pid": p_id})
                db.execute(text("DELETE FROM program_researcher WHERE program_id = :pid"), {"pid": p_id})
                db.execute(text("DELETE FROM application WHERE program_id = :pid"), {"pid": p_id})
                
                vulns = db.execute(text("SELECT report_id FROM vulnerability_report WHERE program_id = :pid"), {"pid": p_id}).fetchall()
                for v in vulns:
                    vid = str(v[0])
                    db.execute(text("DELETE FROM attachment WHERE report_id = :vid"), {"vid": vid})
                    db.execute(text("DELETE FROM report_comment WHERE report_id = :vid"), {"vid": vid})
                db.execute(text("DELETE FROM vulnerability_report WHERE program_id = :pid"), {"pid": p_id})
                
                db.execute(text("DELETE FROM program WHERE program_id = :pid"), {"pid": p_id})
            
            db.execute(text("DELETE FROM org_invitation WHERE organization_id = :oid"), {"oid": org_id})
            db.execute(text("DELETE FROM organization_member WHERE organization_id = :oid"), {"oid": org_id})
            db.execute(text("DELETE FROM verification_document WHERE organization_id = :oid"), {"oid": org_id})
            db.execute(text("DELETE FROM organization WHERE organization_id = :oid"), {"oid": org_id})

        # 2. User specific
        db.execute(text("DELETE FROM organization_member WHERE user_id = :uid"), {"uid": user_id})
        db.execute(text("DELETE FROM notification WHERE target_user_id = :uid"), {"uid": user_id})
        
        # Reports reported by this user (just in case they submitted reports instead of just org programs)
        vulns_by_user = db.execute(text("SELECT report_id FROM vulnerability_report WHERE reporter_id = :uid"), {"uid": user_id}).fetchall()
        for v in vulns_by_user:
            vid = str(v[0])
            db.execute(text("DELETE FROM attachment WHERE report_id = :vid"), {"vid": vid})
            db.execute(text("DELETE FROM report_comment WHERE report_id = :vid"), {"vid": vid})
        db.execute(text("DELETE FROM vulnerability_report WHERE reporter_id = :uid"), {"uid": user_id})

        # Applications submitted
        db.execute(text("DELETE FROM application WHERE researcher_id = :uid"), {"uid": user_id})
        db.execute(text("DELETE FROM program_researcher WHERE researcher_id = :uid"), {"uid": user_id})

        # Audit Logs
        try:
            db.execute(text("DELETE FROM audit_log WHERE actor_id = :uid OR target_id = :uid"), {"uid": user_id})
        except Exception as ex:
            print("audit log err", ex)

        # KYC & Verification
        try:
            db.execute(text("DELETE FROM kyc_verification_report WHERE user_id = :uid OR reviewed_by = :uid"), {"uid": user_id})
            db.execute(text("DELETE FROM verification_document WHERE user_id = :uid"), {"uid": user_id})
        except Exception as ex:
            print("kyc err", ex)

        # Finance
        try:
            wallets = db.execute(text("SELECT wallet_id FROM wallet WHERE user_id = :uid"), {"uid": user_id}).fetchall()
            for w in wallets:
                wid = str(w[0])
                db.execute(text("DELETE FROM ledger_entry WHERE wallet_id = :wid"), {"wid": wid})
            db.execute(text("DELETE FROM wallet WHERE user_id = :uid"), {"uid": user_id})
        except Exception as ex:
            print("finance err", ex)

        # Roles
        try: db.execute(text("DELETE FROM researcher WHERE user_id = :uid"), {"uid": user_id})
        except: pass
        try: db.execute(text("DELETE FROM staff WHERE user_id = :uid"), {"uid": user_id})
        except: pass
        try: db.execute(text("DELETE FROM admin WHERE user_id = :uid"), {"uid": user_id})
        except: pass

        db.delete(u)
        db.commit()
        print("Successfully hard deleted youssefwmk@gmail.com")
    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    perform_delete()
