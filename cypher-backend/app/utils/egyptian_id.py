"""
Egyptian National ID parser.

Format: [C][YY][MM][DD][GG][SSSS][X]  (14 digits)
  C       = century code  2 → 1900-1999, 3 → 2000-2099
  YY MM DD = birth date
  GG      = governorate code (see GOVERNORATES)
  SSSS    = sequence — digit at index 12 odd → male, even → female
  X       = check digit (structural only, no checksum algorithm)
"""
from __future__ import annotations

from datetime import date
from typing import Optional, TypedDict


GOVERNORATES: dict[str, str] = {
    "01": "Cairo",            "02": "Alexandria",       "03": "Port Said",
    "04": "Suez",             "11": "Damietta",         "12": "Dakahlia",
    "13": "Sharqia",          "14": "Qalyubia",         "15": "Kafr El Sheikh",
    "16": "Gharbia",          "17": "Monufia",           "18": "Beheira",
    "19": "Ismailia",         "21": "Giza",              "22": "Beni Suef",
    "23": "Fayoum",           "24": "Minya",             "25": "Assiut",
    "26": "Sohag",            "27": "Qena",              "28": "Aswan",
    "29": "Luxor",            "31": "Red Sea",            "32": "New Valley",
    "33": "Matrouh",          "34": "North Sinai",       "35": "South Sinai",
    "88": "Foreign (Born Abroad)",
}


class EgyptianIDData(TypedDict):
    date_of_birth:    str   # YYYY-MM-DD
    gender:           str   # "male" | "female"
    governorate:      str   # human-readable name
    governorate_code: str   # 2-digit code


def parse_egyptian_id(id_number: str) -> Optional[EgyptianIDData]:
    """
    Parse a 14-digit Egyptian National ID.
    Returns None if the ID fails any structural check.
    """
    if not id_number or not id_number.isdigit() or len(id_number) != 14:
        return None

    century_code = id_number[0]
    if century_code == "2":
        century = 1900
    elif century_code == "3":
        century = 2000
    else:
        return None

    yy = int(id_number[1:3])
    mm = int(id_number[3:5])
    dd = int(id_number[5:7])
    gov_code = id_number[7:9]

    year = century + yy

    try:
        dob = date(year, mm, dd)
    except ValueError:
        return None

    governorate = GOVERNORATES.get(gov_code)
    if not governorate:
        return None

    gender = "male" if int(id_number[12]) % 2 != 0 else "female"

    return EgyptianIDData(
        date_of_birth=dob.isoformat(),
        gender=gender,
        governorate=governorate,
        governorate_code=gov_code,
    )


def validate_egyptian_id_structure(id_number: str) -> tuple[bool, str]:
    """
    Returns (is_valid, description).
    Description is a summary string on success or an error message on failure.
    """
    parsed = parse_egyptian_id(id_number)
    if parsed is None:
        if not id_number or len(id_number) != 14 or not id_number.isdigit():
            return False, "Must be exactly 14 digits"
        if id_number[0] not in ("2", "3"):
            return False, "Invalid century code (must start with 2 or 3)"
        gov = id_number[7:9]
        if gov not in GOVERNORATES:
            return False, f"Unknown governorate code: {gov}"
        return False, "Invalid birth date encoded in ID"
    summary = (
        f"Valid · {parsed['governorate']} · "
        f"{parsed['gender'].capitalize()} · DOB {parsed['date_of_birth']}"
    )
    return True, summary
