import uuid

from sqlalchemy import types


def generate_uuid_bin() -> str:
    """Generate a new UUID string."""
    return str(uuid.uuid4())


def new_uuid() -> str:
    """Generate a new UUID string."""
    return str(uuid.uuid4())


class UUIDType(types.TypeDecorator):
    """Stores UUID as PostgreSQL native uuid type."""

    impl = types.Uuid
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        return str(value)

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return str(value)


def uuid_to_bin(uuid_str: str) -> str:
    """Pass-through for PostgreSQL compatibility (UUIDs stored as native uuid type)."""
    return uuid_str


def bin_to_uuid(b) -> str:
    """Convert MySQL binary(16) (swap=1) to UUID string."""
    if b is None:
        return None
    if isinstance(b, str):
        return b
    if isinstance(b, uuid.UUID):
        return str(b)
    if not isinstance(b, (bytes, bytearray)):
        return str(b)
    original = b[4:8] + b[2:4] + b[0:2] + b[8:]
    return str(uuid.UUID(bytes=original))
