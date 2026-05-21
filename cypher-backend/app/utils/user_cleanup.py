import logging
import uuid
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.models.user import User
from app.utils.uuid_helpers import uuid_to_bin

logger = logging.getLogger(__name__)

def to_uuid_param(db: Session, val):
    if val is None:
        return None
    val_str = str(val)
    if db.bind.dialect.name == "sqlite":
        return val_str.replace("-", "")
    return val_str



def hard_delete_user_data(db: Session, user_id: str):
    """
    Permanently deletes a user and all of their associated data across all child tables.
    Runs inside a transaction.
    """
    try:
        # Set statement timeout on PostgreSQL to avoid hanging on locks
        if db.bind.dialect.name == "postgresql":
            logger.info("Setting statement timeout for PostgreSQL...")
            db.execute(text("SET statement_timeout = 5000"))

        # Find user object
        user = db.query(User).filter(User.user_id == uuid_to_bin(user_id)).first()
        if not user:
            logger.warning(f"User with ID {user_id} not found for hard delete.")
            return

        # 1. Query researcher ID
        researcher_row = db.execute(
            text("SELECT researcher_id FROM researcher WHERE user_id = :uid"),
            {"uid": to_uuid_param(db, user_id)}
        ).fetchone()
        researcher_id = str(researcher_row[0]) if researcher_row else None
        logger.info(f"Hard deleting user {user_id} (Researcher ID: {researcher_id})")

        # 2. Query organizations owned by this user
        org_rows = db.execute(
            text("SELECT organization_id FROM organization WHERE owner_id = :uid"),
            {"uid": to_uuid_param(db, user_id)}
        ).fetchall()
        org_ids = [str(r[0]) for r in org_rows]

        # 3. Query programs under these organizations
        program_ids = []
        for oid in org_ids:
            prog_rows = db.execute(
                text("SELECT program_id FROM program WHERE organization_id = :oid"),
                {"oid": to_uuid_param(db, oid)}
            ).fetchall()
            program_ids.extend([str(r[0]) for r in prog_rows])

        # 4. Collect report IDs (either submitted by researcher or associated with these programs)
        report_ids = set()
        if researcher_id:
            rep_rows = db.execute(
                text("SELECT report_id FROM vulnerability_report WHERE researcher_id = :rid"),
                {"rid": to_uuid_param(db, researcher_id)}
            ).fetchall()
            report_ids.update([str(r[0]) for r in rep_rows])
        for pid in program_ids:
            rep_rows = db.execute(
                text("SELECT report_id FROM vulnerability_report WHERE program_id = :pid"),
                {"pid": to_uuid_param(db, pid)}
            ).fetchall()
            report_ids.update([str(r[0]) for r in rep_rows])
        report_ids = list(report_ids)

        # 5. Collect bug IDs associated with these report IDs
        bug_ids = []
        for rid in report_ids:
            bug_rows = db.execute(
                text("SELECT bug_id FROM bug WHERE report_id = :rid"),
                {"rid": to_uuid_param(db, rid)}
            ).fetchall()
            bug_ids.extend([str(r[0]) for r in bug_rows])

        # ----------------------------------------------------
        # DELETION PHASE 1: Bug child tables and Bugs
        # ----------------------------------------------------
        if bug_ids:
            triage_rows = []
            for bid in bug_ids:
                t_rows = db.execute(
                    text("SELECT triage_id FROM triage WHERE bug_id = :bid"),
                    {"bid": to_uuid_param(db, bid)}
                ).fetchall()
                triage_rows.extend([str(r[0]) for r in t_rows])

            for tid in triage_rows:
                db.execute(text("DELETE FROM similar_bug WHERE triage_id = :tid"), {"tid": to_uuid_param(db, tid)})
            for bid in bug_ids:
                b_param = to_uuid_param(db, bid)
                db.execute(text("DELETE FROM similar_bug WHERE similar_bug_id = :bid"), {"bid": b_param})
                db.execute(text("DELETE FROM triage WHERE bug_id = :bid"), {"bid": b_param})
                db.execute(text("DELETE FROM cypher_ai_verification WHERE bug_id = :bid"), {"bid": b_param})
                db.execute(text("DELETE FROM bounty_payout WHERE bug_id = :bid"), {"bid": b_param})
                db.execute(text("DELETE FROM bug WHERE bug_id = :bid"), {"bid": b_param})

        # ----------------------------------------------------
        # DELETION PHASE 2: Report child tables and Reports
        # ----------------------------------------------------
        if report_ids:
            review_ids = []
            for rid in report_ids:
                rev_rows = db.execute(
                    text("SELECT review_id FROM review WHERE report_id = :rid"),
                    {"rid": to_uuid_param(db, rid)}
                ).fetchall()
                review_ids.extend([str(r[0]) for r in rev_rows])

            for rev_id in review_ids:
                r_param = to_uuid_param(db, rev_id)
                db.execute(text("DELETE FROM dispute WHERE review_id = :revid"), {"revid": r_param})
                db.execute(text("DELETE FROM review WHERE review_id = :revid"), {"revid": r_param})

            for rid in report_ids:
                r_param = to_uuid_param(db, rid)
                db.execute(text("DELETE FROM dispute WHERE report_id = :rid"), {"rid": r_param})
                db.execute(text("DELETE FROM review WHERE report_id = :rid"), {"rid": r_param})
                db.execute(text("DELETE FROM attachment WHERE report_id = :rid"), {"rid": r_param})
                db.execute(text("DELETE FROM report_comment WHERE report_id = :rid"), {"rid": r_param})
                db.execute(text("DELETE FROM edit_permission_request WHERE report_id = :rid"), {"rid": r_param})
                db.execute(text("DELETE FROM triage_message WHERE report_id = :rid"), {"rid": r_param})
                db.execute(text("DELETE FROM triage_note WHERE report_id = :rid"), {"rid": r_param})
                db.execute(text("DELETE FROM report_collaborator WHERE report_id = :rid"), {"rid": r_param})
                db.execute(text("UPDATE invoice SET report_id = NULL WHERE report_id = :rid"), {"rid": r_param})
                db.execute(text("DELETE FROM vulnerability_report WHERE report_id = :rid"), {"rid": r_param})

        # ----------------------------------------------------
        # DELETION PHASE 3: Program child tables and Programs
        # ----------------------------------------------------
        if program_ids:
            for pid in program_ids:
                p_param = to_uuid_param(db, pid)
                db.execute(text("DELETE FROM program_setting WHERE program_id = :pid"), {"pid": p_param})
                db.execute(text("DELETE FROM program_reward_config WHERE program_id = :pid"), {"pid": p_param})
                db.execute(text("DELETE FROM scope WHERE program_id = :pid"), {"pid": p_param})
                db.execute(text("DELETE FROM program_invitation WHERE program_id = :pid"), {"pid": p_param})
                db.execute(text("DELETE FROM program_researcher WHERE program_id = :pid"), {"pid": p_param})
                db.execute(text("DELETE FROM application WHERE program_id = :pid"), {"pid": p_param})
                db.execute(text("DELETE FROM vpn_credential WHERE program_id = :pid"), {"pid": p_param})
                db.execute(text("DELETE FROM vpn_provisioning_request WHERE program_id = :pid"), {"pid": p_param})
                
                # Delete any payments referencing these invoices
                invoice_rows = db.execute(
                    text("SELECT invoice_id FROM invoice WHERE program_id = :pid"),
                    {"pid": p_param}
                ).fetchall()
                for inv in invoice_rows:
                    inv_id = str(inv[0])
                    db.execute(text("DELETE FROM payment WHERE invoice_id = :invid"), {"invid": to_uuid_param(db, inv_id)})
                db.execute(text("DELETE FROM invoice WHERE program_id = :pid"), {"pid": p_param})
                db.execute(text("DELETE FROM program WHERE program_id = :pid"), {"pid": p_param})

        # ----------------------------------------------------
        # DELETION PHASE 4: Org child tables and Orgs
        # ----------------------------------------------------
        if org_ids:
            for oid in org_ids:
                o_param = to_uuid_param(db, oid)
                db.execute(text("DELETE FROM org_invitation WHERE organization_id = :oid"), {"oid": o_param})
                db.execute(text("DELETE FROM organization_member WHERE organization_id = :oid"), {"oid": o_param})
                
                org_wallets = db.execute(
                    text("SELECT wallet_id FROM wallet WHERE organization_id = :oid"),
                    {"oid": o_param}
                ).fetchall()
                for w in org_wallets:
                    wid = str(w[0])
                    db.execute(text("DELETE FROM ledger_entry WHERE wallet_id = :wid"), {"wid": to_uuid_param(db, wid)})
                db.execute(text("DELETE FROM wallet WHERE organization_id = :oid"), {"oid": o_param})
                db.execute(text("DELETE FROM organization WHERE organization_id = :oid"), {"oid": o_param})

        # ----------------------------------------------------
        # DELETION PHASE 5: User & Researcher specific records
        # ----------------------------------------------------
        u_param = to_uuid_param(db, user_id)
        db.execute(text("DELETE FROM organization_member WHERE user_id = :uid"), {"uid": u_param})
        db.execute(text("DELETE FROM notification WHERE user_id = :uid"), {"uid": u_param})
        db.execute(text("DELETE FROM audit_log WHERE user_id = :uid"), {"uid": u_param})
        db.execute(text("DELETE FROM rate_limit WHERE user_id = :uid"), {"uid": u_param})
        db.execute(text("DELETE FROM abuse_score WHERE user_id = :uid"), {"uid": u_param})
        db.execute(text("DELETE FROM vpn_session_log WHERE user_id = :uid"), {"uid": u_param})
        db.execute(text("DELETE FROM vpn_device_compliance WHERE user_id = :uid"), {"uid": u_param})

        db.execute(text("DELETE FROM kyc_verification_report WHERE user_id = :uid OR reviewed_by_user_id = :uid"), {"uid": u_param})
        db.execute(text("DELETE FROM verification_document WHERE user_id = :uid OR verified_by_user_id = :uid"), {"uid": u_param})
        
        db.execute(text("DELETE FROM vpn_credential WHERE uploaded_by = :uid"), {"uid": u_param})
        db.execute(text("DELETE FROM vpn_provisioning_request WHERE requested_by = :uid OR approved_by = :uid"), {"uid": u_param})
        
        db.execute(text("DELETE FROM application WHERE reviewed_by_user_id = :uid"), {"uid": u_param})
        
        if researcher_id:
            r_param = to_uuid_param(db, researcher_id)
            db.execute(text("DELETE FROM vpn_credential WHERE researcher_id = :rid"), {"rid": r_param})
            db.execute(text("DELETE FROM application WHERE researcher_id = :rid"), {"rid": r_param})
            db.execute(text("DELETE FROM program_researcher WHERE researcher_id = :rid"), {"rid": r_param})
            researcher_invoices = db.execute(
                text("SELECT invoice_id FROM invoice WHERE researcher_id = :rid"),
                {"rid": r_param}
            ).fetchall()
            for inv in researcher_invoices:
                inv_id = str(inv[0])
                db.execute(text("DELETE FROM payment WHERE invoice_id = :invid"), {"invid": to_uuid_param(db, inv_id)})
            db.execute(text("DELETE FROM invoice WHERE researcher_id = :rid"), {"rid": r_param})
            db.execute(text("DELETE FROM bounty_payout WHERE researcher_id = :rid"), {"rid": r_param})

        user_wallets = db.execute(
            text("SELECT wallet_id FROM wallet WHERE user_id = :uid"),
            {"uid": u_param}
        ).fetchall()
        for w in user_wallets:
            wid = str(w[0])
            db.execute(text("DELETE FROM ledger_entry WHERE wallet_id = :wid"), {"wid": to_uuid_param(db, wid)})
        db.execute(text("DELETE FROM wallet WHERE user_id = :uid"), {"uid": u_param})

        if researcher_id:
            db.execute(text("DELETE FROM researcher WHERE user_id = :uid"), {"uid": u_param})
        db.execute(text("DELETE FROM staff WHERE user_id = :uid"), {"uid": u_param})
        db.execute(text("DELETE FROM admin WHERE user_id = :uid"), {"uid": u_param})

        # Finally, delete the user record from the ORM session
        db.delete(user)
        db.commit()
        logger.info(f"Successfully hard-deleted user {user_id}")
    except Exception as e:
        db.rollback()
        logger.error(f"Error during user hard delete of {user_id}: {e}")
        raise e
