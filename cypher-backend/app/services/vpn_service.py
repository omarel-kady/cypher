import logging
import ipaddress
import random
from typing import Optional
import pyotp
import uuid

logger = logging.getLogger(__name__)


def generate_vpn_credentials(researcher_id: str, program_id: str) -> dict:
    """
    Stub: Generate VPN username and assign an IP from a mock RFC1918 pool.
    In production, integrate with WireGuard/OpenVPN management API.
    """
    vpn_username = f"cypher_{researcher_id[:8]}_{program_id[:8]}"
    # Mock IP from 10.100.0.0/16 range
    last_octet = random.randint(2, 254)
    third_octet = random.randint(0, 255)
    assigned_ip = f"10.100.{third_octet}.{last_octet}"

    logger.info(f"[VPN STUB] Assigned {vpn_username} → {assigned_ip}")
    return {"vpn_username": vpn_username, "assigned_ip_address": assigned_ip}


def generate_totp_secret() -> str:
    """Generate a new TOTP secret for MFA setup."""
    return pyotp.random_base32()


def get_totp_uri(secret: str, username: str) -> str:
    """Build the otpauth URI for QR code generation."""
    totp = pyotp.TOTP(secret)
    return totp.provisioning_uri(name=username, issuer_name="Cypher Platform")


def verify_totp(secret: str, otp_code: str) -> bool:
    """Verify a TOTP code against a stored secret."""
    totp = pyotp.TOTP(secret)
    return totp.verify(otp_code, valid_window=1)
