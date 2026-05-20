import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings

# Import all models to register with metadata
import app.models  # noqa: F401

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
