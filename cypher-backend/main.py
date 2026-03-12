"""
FastAPI application factory — Cypher Cybersecurity Platform
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from config import get_settings
from routers import auth, programs, reports, payments, withdrawals, admin, organizations, ws

settings = get_settings()

# Rate limiter
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="Cypher Platform API",
    description="Cybersecurity Bug Bounty & Vulnerability Disclosure Platform",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Include routers
app.include_router(auth.router)
app.include_router(programs.router)
app.include_router(reports.router)
app.include_router(payments.router)
app.include_router(withdrawals.router)
app.include_router(admin.router)
app.include_router(organizations.router)
app.include_router(ws.router)


@app.get("/", tags=["Health"])
async def health():
    return {"status": "ok", "platform": "Cypher", "version": "1.0.0"}


@app.on_event("startup")
async def on_startup():
    print("🚀 Cypher Platform API starting...")
    print(f"   Docs: http://localhost:8000/docs")
