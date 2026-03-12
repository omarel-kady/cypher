from .auth import router as auth_router
from .programs import router as programs_router
from .reports import router as reports_router
from .payments import router as payments_router
from .withdrawals import router as withdrawals_router
from .admin import router as admin_router
from .organizations import router as organizations_router
from .ws import router as ws_router

__all__ = [
    "auth", "programs", "reports", "payments",
    "withdrawals", "admin", "organizations", "ws",
]
