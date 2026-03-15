import uuid
import struct


def uuid_to_bin(uuid_str: str) -> bytes:
    """Convert UUID string to binary(16) with swap=1 (MySQL uuid_to_bin with swap)."""
    u = uuid.UUID(uuid_str)
    # Swap time-low and time-high for better index locality (swap=1)
    # MySQL uuid_to_bin(uuid, 1) rearranges: time_high, time_mid, time_low, rest
    b = u.bytes
    # Original byte layout: time_low(4) time_mid(2) time_hi_ver(2) clock_seq(2) node(6)
    # Swapped:              time_hi_ver(2) time_mid(2) time_low(4) clock_seq(2) node(6)
    return b[6:8] + b[4:6] + b[0:4] + b[8:]


def bin_to_uuid(b) -> str:
    """Convert binary(16) (swap=1) to UUID string.
    Also accepts a UUID string (already decoded by ORM UUIDType) and returns it as-is.
    """
    if b is None:
        return None
    if isinstance(b, str):
        # Already a UUID string (returned by UUIDType ORM descriptor)
        return b
    # Reverse the swap
    original = b[4:8] + b[2:4] + b[0:2] + b[8:]
    u = uuid.UUID(bytes=original)
    return str(u)


def generate_uuid_bin() -> bytes:
    """Generate a new UUID and return as binary(16) with swap."""
    return uuid_to_bin(str(uuid.uuid4()))


def new_uuid() -> str:
    """Generate a new UUID string."""
    return str(uuid.uuid4())


# SQLAlchemy custom type for BINARY(16) UUIDs
from sqlalchemy import types


class UUIDType(types.TypeDecorator):
    """Stores UUID as BINARY(16) with MySQL byte-swap for better index performance."""

    impl = types.BINARY(16)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if isinstance(value, bytes):
            return value
        return uuid_to_bin(str(value))

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return bin_to_uuid(value)
