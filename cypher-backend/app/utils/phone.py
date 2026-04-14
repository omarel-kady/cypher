import re
import logging

logger = logging.getLogger(__name__)

def normalize_phone(phone: str) -> str:
    """
    Normalizes a phone number by removing all non-digit characters.
    If it starts with a '+', it's preserved.
    """
    if not phone:
        return ""
    
    # Preserve the '+' if it exists at the start
    prefix = "+" if phone.startswith('+') else ""
    digits = re.sub(r'\D', '', phone)
    
    return f"{prefix}{digits}"

def compare_phones(phone1: str, phone2: str) -> bool:
    """
    Compares two phone numbers for equality, accounting for variations in formatting.
    Numbers match if:
    1. Their normalized versions (digits only) are identical.
    2. One is a suffix of the other (matching at least 9 digits to avoid false positives).
    """
    if not phone1 or not phone2:
        return False
        
    n1 = re.sub(r'\D', '', phone1)
    n2 = re.sub(r'\D', '', phone2)
    
    if n1 == n2:
        return True
        
    # Check if one is a suffix of the other (at least 9 digits)
    # This handles cases like +201012345678 vs 01012345678 (where 20 is country code and 0 is local prefix)
    # Most mobile numbers have 9+ digits.
    min_match_len = 9
    if len(n1) >= min_match_len and len(n2) >= min_match_len:
        if n1.endswith(n2) or n2.endswith(n1):
            return True
            
    return False
