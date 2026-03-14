"""SQLAlchemy model for the Admin table - separated to avoid circular imports in routers."""
# Re-export from user model for convenience
from app.models.user import Admin  # noqa: F401

__all__ = ["Admin"]
