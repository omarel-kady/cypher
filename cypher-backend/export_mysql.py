import pymysql, json, datetime
from decimal import Decimal
from app.utils.uuid_helpers import bin_to_uuid

conn = pymysql.connect(host='127.0.0.1', port=3306, user='root', password='',
                       database='cypher_platform', charset='utf8mb4')
cur = conn.cursor()

UUID_COLS = {
    "user":["user_id"],"researcher":["researcher_id","user_id"],"staff":["staff_id","user_id"],
    "admin":["admin_id","user_id"],"organization":["organization_id","owner_id"],
    "organization_member":["organization_id","user_id"],"org_invitation":["invitation_id","organization_id"],
    "triage_team":["triage_team_id"],"internal_team":["internal_team_id"],
    "program":["program_id","organization_id"],"program_setting":["setting_id","program_id"],
    "program_reward_config":["config_id","program_id"],"scope":["scope_id","program_id"],
    "program_invitation":["invitation_id","program_id","invited_researcher_id"],
    "application":["application_id","program_id","researcher_id","reviewed_by_user_id"],
    "program_researcher":["program_researcher_id","program_id","researcher_id"],
    "vulnerability_report":["report_id","researcher_id","program_id"],
    "bug":["bug_id","report_id"],"attachment":["attachment_id","report_id"],
    "report_comment":["comment_id","report_id","triage_team_id"],
    "triage":["triage_id","bug_id","triage_team_id"],
    "similar_bug":["id","triage_id","similar_bug_id"],
    "wallet":["wallet_id","user_id","organization_id"],
    "ledger_entry":["ledger_id","wallet_id","reference_id"],
    "invoice":["invoice_id","organization_id","program_id","report_id"],
    "payment":["payment_id","invoice_id"],
    "bounty_payout":["payout_id","bug_id","invoice_id","researcher_id"],
    "withdrawal":["withdrawal_id","wallet_id"],
    "verification_document":["document_id","user_id","verified_by_user_id"],
    "review":["review_id","report_id","reviewer_user_id"],
    "dispute":["dispute_id","created_by_user_id","report_id","review_id","resolved_by_admin_id"],
    "audit_log":["log_id","user_id","target_entity_id"],
    "rate_limit":["user_id"],"abuse_score":["user_id"],
}
JSON_COLS = {"triage":["similar_bug_ids"],"audit_log":["old_payload","new_payload"]}
BINARY_COLS = {"vulnerability_report":["account_details"]}

INSERT_ORDER = [
    "currency","user","researcher","staff","admin","organization",
    "organization_member","org_invitation","triage_team","internal_team",
    "program","program_setting","program_reward_config","scope",
    "program_invitation","application","program_researcher",
    "vulnerability_report","bug","attachment","report_comment","triage",
    "similar_bug","wallet","ledger_entry","invoice","payment","bounty_payout",
    "withdrawal","verification_document","review","dispute","audit_log",
    "rate_limit","abuse_score",
]

def pg_literal(v, col, table):
    if v is None:
        return 'NULL'
    if table in UUID_COLS and col in UUID_COLS[table]:
        return "'" + bin_to_uuid(v) + "'"
    if table in JSON_COLS and col in JSON_COLS[table]:
        if isinstance(v, (dict, list)):
            s = json.dumps(v)
        elif isinstance(v, str):
            s = v
        else:
            return 'NULL'
        return "'" + s.replace("'", "''") + "'"
    if table in BINARY_COLS and col in BINARY_COLS[table]:
        if isinstance(v, (bytes, bytearray)):
            return "'" + r'\x' + v.hex() + "'"
        return 'NULL'
    if isinstance(v, bool):
        return 'TRUE' if v else 'FALSE'
    if isinstance(v, int):
        return str(v)
    if isinstance(v, float):
        return str(v)
    if isinstance(v, Decimal):
        return str(v)
    if isinstance(v, datetime.datetime):
        return "'" + v.isoformat() + "'"
    if isinstance(v, datetime.date):
        return "'" + v.isoformat() + "'"
    escaped = str(v).replace("'", "''")
    return "'" + escaped + "'"

all_sql = {}
for table in INSERT_ORDER:
    cur.execute("SELECT * FROM `" + table + "`")
    rows = cur.fetchall()
    cols = [d[0] for d in cur.description]
    if not rows:
        all_sql[table] = ""
        continue
    col_names = ", ".join(['"' + c + '"' for c in cols])
    stmts = []
    for row in rows:
        vals = ", ".join(pg_literal(row[i], cols[i], table) for i in range(len(cols)))
        stmts.append('INSERT INTO "' + table + '" (' + col_names + ') VALUES (' + vals + ') ON CONFLICT DO NOTHING;')
    all_sql[table] = "\n".join(stmts)

print(json.dumps(all_sql))
cur.close()
conn.close()
