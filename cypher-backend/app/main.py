import os
import mimetypes
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, Response, HTTPException, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db

# Import all models to register with metadata
import app.models as app_models  # noqa: F401

# Routers
from app.routers import (
    auth, users, organizations, programs,
    applications, reports, triage,
    payments, wallet, reviews, testing, admin,
)
from app.routers import vpn
from app.routers import kyc
from app.routers import notifications
from app.routers import sse
from app.routers import intelligence
from app.routers import collaborators
from app.routers import webhooks
from app.routers import chatbot
from app.routers import management
from app.routers import demo


import logging as _logging
_startup_logger = _logging.getLogger("cypher.startup")


# APIRouter for custom uploads and static serving (registered before mounting static directory)
uploads_router = APIRouter()


def _get_relative_upload_path(p: str) -> str:
    rel = p.replace("\\", "/")
    upload_prefix = settings.UPLOAD_DIR.replace("\\", "/")
    if rel.startswith(upload_prefix):
        rel = rel[len(upload_prefix):].lstrip("/")
    if rel.startswith("uploads/"):
        rel = rel[len("uploads/"):].lstrip("/")
    return rel


@uploads_router.get("/uploads/{path:path}")
@uploads_router.get("/static/{path:path}")
def get_uploaded_file(path: str, db: Session = Depends(get_db)):
    normalized_path = _get_relative_upload_path(path)
    
    # 1. Handle KYC documents/images stored in KYCVerificationReport
    parts = normalized_path.split("/")
    if len(parts) >= 4 and parts[0] == "kyc":
        user_id = parts[2]
        filename = parts[3]
        col_name = None
        if "selfie" in filename:
            col_name = "selfie_b64"
        elif "id_front" in filename:
            col_name = "id_front_b64"
        elif "id_back" in filename:
            col_name = "id_back_b64"
            
        if col_name:
            from app.models.kyc import KYCVerificationReport
            from app.utils.uuid_helpers import uuid_to_bin
            import base64
            try:
                report = db.query(KYCVerificationReport).filter(
                    KYCVerificationReport.user_id == uuid_to_bin(user_id)
                ).order_by(KYCVerificationReport.submitted_at.desc()).first()
                if report:
                    b64_data = getattr(report, col_name)
                    if b64_data:
                        if "," in b64_data:
                            b64_data = b64_data.split(",", 1)[1]
                        file_bytes = base64.b64decode(b64_data)
                        content_type, _ = mimetypes.guess_type(filename)
                        if not content_type:
                            content_type = "image/jpeg"
                        return Response(media_type=content_type, content=file_bytes)
            except Exception as e:
                _startup_logger.error(f"Error serving KYC image from DB: {e}")

    # 2. Handle generic files stored in file_storage
    from app.models.file_storage import FileStorage
    try:
        stored_file = db.query(FileStorage).filter(FileStorage.path == normalized_path).first()
        if stored_file:
            return Response(media_type=str(stored_file.content_type), content=stored_file.file_data)
    except Exception as e:
        _startup_logger.error(f"Error serving stored file from DB: {e}")

    # 3. Fallback to local disk
    local_path = os.path.join(settings.UPLOAD_DIR, normalized_path)
    if os.path.exists(local_path) and os.path.isfile(local_path):
        content_type, _ = mimetypes.guess_type(local_path)
        if not content_type:
            content_type = "application/octet-stream"
        try:
            with open(local_path, "rb") as f:
                return Response(media_type=content_type, content=f.read())
        except Exception as e:
            _startup_logger.error(f"Error reading local file fallback: {e}")

    raise HTTPException(status_code=404, detail="File not found")


@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(os.path.join(settings.UPLOAD_DIR, "documents"), exist_ok=True)
    os.makedirs(os.path.join(settings.UPLOAD_DIR, "attachments"), exist_ok=True)
    os.makedirs(os.path.join(settings.UPLOAD_DIR, "kyc"), exist_ok=True)
    if not (settings.VPN_ENCRYPTION_KEY or "").strip():
        _startup_logger.warning(
            "VPN_ENCRYPTION_KEY is not set. Falling back to a key derived from SECRET_KEY for this environment."
        )
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title="Cypher Platform API",
        description="Bug Bounty & Vulnerability Disclosure Platform",
        version="2.0.0",
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            settings.FRONTEND_URL,
            settings.FRONTEND_URL.rstrip("/"),
            "https://www.cypherplatfrom.me",
            "https://cypherplatfrom.me",
            "https://www.cypherplatform.me",
            "https://cypherplatform.me",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:5174",
            "http://127.0.0.1:5174",
            "http://localhost:5175",
            "http://127.0.0.1:5175",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Register custom upload serving routes
    app.include_router(uploads_router)

    # Static files for uploads — mount at /uploads to match UPLOAD_BASE_URL
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

    # Include routers
    app.include_router(auth.router)
    app.include_router(users.router)
    app.include_router(organizations.router)
    app.include_router(programs.router)
    app.include_router(applications.router)
    app.include_router(reports.router)
    app.include_router(triage.router)
    app.include_router(payments.router)
    app.include_router(wallet.router)
    app.include_router(reviews.router)
    app.include_router(testing.router)
    app.include_router(admin.router)
    app.include_router(vpn.router)
    app.include_router(kyc.router)
    app.include_router(notifications.router)
    app.include_router(sse.router)
    app.include_router(intelligence.router)
    app.include_router(collaborators.router)
    app.include_router(webhooks.router)
    app.include_router(chatbot.router)
    app.include_router(management.router)
    app.include_router(demo.router)

    @app.get("/health")
    def health_check():
        return {"status": "ok", "service": "Cypher Platform", "version": "2.0.0"}

    return app


app = create_app()
