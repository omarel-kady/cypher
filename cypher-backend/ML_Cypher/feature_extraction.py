"""
Security Feature Extraction Layer (Phase A & B)
Parses conversational/implicit text to extract structured security signals
and infers Vulnerability Types before ML severity prediction.
"""
import re
from typing import Dict

def extract_conversational_features(text: str) -> Dict[str, bool]:
    """Extracts boolean heuristic flags based on conversational regex patterns."""
    text = text.lower()
    
    features = {
        "auth_bypass": False,
        "idor_indicator": False,
        "admin_access": False,
        "command_execution": False,
        "arbitrary_file_read": False,
        "arbitrary_file_upload": False,
        "privilege_escalation": False,
        "pii_exposure": False,
        "internal_network_access": False,
        "sql_payload_detected": False,
        "business_logic_abuse": False,
        "account_takeover": False
    }

    # IDOR / PII
    if re.search(r"chang\w+ the number|see other users|read any user['s]* private|access everyone['s]*", text):
        features["idor_indicator"] = True
        features["pii_exposure"] = True
        
    if re.search(r"view other.*(?:invoice|profile|data|order|patient|record)", text):
        features["idor_indicator"] = True
        features["pii_exposure"] = True
        
    if re.search(r"change the user_id|ceo['s]* id|graphql query", text):
        features["idor_indicator"] = True
        features["pii_exposure"] = True

    # Command Execution
    if re.search(r"execute.*command|run ping|diagnostic tool allows|run anything you want", text):
        features["command_execution"] = True
        
    if re.search(r"(?:ping -c|; id|whoami|cat /etc/passwd)", text):
        features["command_execution"] = True

    # Auth Bypass / ATO / PrivEsc
    if re.search(r"admin panel accessible without login|bypass authentication|logs you in anyway", text):
        features["auth_bypass"] = True
        features["admin_access"] = True
        
    if re.search(r"reset token predictable|take over any account|impersonate another|replaced my cookie.*superuser", text):
        features["account_takeover"] = True
        
    # File Operations
    if re.search(r"upload.*php|change the null byte", text):
        features["arbitrary_file_upload"] = True
        
    if re.search(r"read /etc/passwd|download.*passwd", text):
        features["arbitrary_file_read"] = True
        
    # SSRF
    if re.search(r"pointed it to 127\.0\.0\.1|internal server|webhook.*aws access key", text):
        features["internal_network_access"] = True
        
    # Business Logic / Data Exposure
    if re.search(r"negative value|checkout form again.*blank order|changing the 'status' field.*succeeded", text):
        features["business_logic_abuse"] = True
        
    if re.search(r"hashed password|password reset token.*json", text):
        features["pii_exposure"] = True
        
    # SQLi
    if re.search(r"syntax error in.*database|delay for a long time.*database", text):
        features["sql_payload_detected"] = True

    return features

def infer_vulnerability_type(features: Dict[str, bool], original_type: str) -> str:
    """Infers an absolute vulnerability type (Phase B) to floor severity."""
    # Priority order matters (e.g. RCE beats IDOR)
    if features.get("command_execution"):
        return "RCE"
    if features.get("sql_payload_detected"):
        return "SQLI"
    if features.get("arbitrary_file_upload"):
        return "RCE_UPLOAD"
    if features.get("auth_bypass") or features.get("account_takeover"):
        return "AUTH_BYPASS"
    if features.get("arbitrary_file_read"):
        return "PATH_TRAVERSAL"
    if features.get("internal_network_access"):
        return "SSRF"
    if features.get("idor_indicator") or features.get("pii_exposure"):
        return "IDOR_SEVERE"
    if features.get("business_logic_abuse"):
        return "BUSINESS_LOGIC_SEVERE"
        
    return original_type.upper() if original_type else "UNKNOWN"
