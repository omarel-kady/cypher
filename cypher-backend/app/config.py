import base64
import hashlib
from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    DATABASE_URL: str = "postgresql+psycopg2://postgres:password@localhost:5432/postgres"
    SECRET_KEY: str = "changeme"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    REDIS_URL: str = "redis://localhost:6379/0"
    MAIL_SERVER: str = "smtp.mailtrap.io"
    MAIL_PORT: int = 587
    MAIL_USERNAME: str = ""
    MAIL_PASSWORD: str = ""
    MAIL_FROM: str = "noreply@cypher.platform"
    FRONTEND_URL: str = "http://localhost:5173"
    MAX_UPLOAD_SIZE_MB: int = 10
    PLATFORM_FEE_PERCENT: float = 10.0
    UPLOAD_DIR: str = "uploads"
    UPLOAD_BASE_URL: str = "http://localhost:8000/uploads"
    TRIAGE_NOTIFICATION_EMAIL: str = "triage@cypher.io"
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_FROM_NUMBER: str = ""
    TWILIO_VERIFY_SERVICE_SID: str = ""
    # KYC settings
    KYC_MAX_SUBMISSIONS_PER_DAY: int = 3
    KYC_FACE_MATCH_THRESHOLD: float = 70.0
    
    # Resend email API
    RESEND_API_KEY: str = ""

    # Firebase Admin SDK (JSON string of service account)
    FIREBASE_SERVICE_ACCOUNT_JSON: str = ""

    # NVIDIA NIM AI
    NVIDIA_API_KEY: str = ""
    NVIDIA_BASE_URL: str = "https://integrate.api.nvidia.com/v1"
    # Default startup state. Super Admins can override at runtime via Redis.
    NVIDIA_NIM_ENABLED: bool = True

    # AI rate limiting (calls per user per hour)
    NIM_RATE_LIMIT_PER_HOUR: int = 20

    # ── Phase 1 · VPN Server Configuration ──────────────────────────────────
    # Live WireGuard server: GCP VM cypher-vpn (us-central1-a), managed by wg-easy.
    VPN_SERVER_ENDPOINT: str = "35.202.69.61:51820"
    VPN_SERVER_PUBLIC_KEY: str = "mU4GBUEcLiKwS2qTIhzcbd8GwHxXAkqBYdMLzTjXXgE="
    VPN_CLIENT_IP_POOL: str = "10.100.0.0/16"          # Task 1.7 — IP address pool
    VPN_DNS_SERVERS: str = "10.100.0.1, 1.1.1.1"       # Task 1.8 — split-tunnel DNS

    # ── wg-easy Management API (peer auto-add/remove) ───────────────────────
    # The container itself now boots with PASSWORD_HASH, but API auth still uses
    # the plaintext admin password via POST /api/session.
    WG_EASY_URL: str = "http://35.202.69.61:51821"  # wg-easy admin panel
    WG_EASY_PASSWORD: str = ""                        # plaintext password for API auth

    # ── Phase 5 · Anomaly Detection Thresholds ───────────────────────────
    VPN_BUSINESS_HOURS_START: int = 8    # 08:00 UTC — Task 5.3c
    VPN_BUSINESS_HOURS_END: int = 20     # 20:00 UTC — Task 5.3c
    VPN_HIGH_TRANSFER_BYTES: int = 1_073_741_824  # 1 GB — Task 5.3d
    VPN_ENCRYPTION_KEY: str = ""
    VPN_ENCRYPTION_KEY_LEGACY: str = ""
    VPN_MONTHLY_COST_USD: float = 15.0
    VPN_REVEAL_RATE_LIMIT: int = 5

    def vpn_encryption_key_value(self) -> str:
        key = (self.VPN_ENCRYPTION_KEY or "").strip()
        if key:
            return key
        # Development-safe fallback so VPN endpoints stay usable when the env key is missing.
        digest = hashlib.sha256(self.SECRET_KEY.encode("utf-8")).digest()
        return base64.urlsafe_b64encode(digest).decode("ascii")

    def vpn_encryption_legacy_keys(self) -> list[str]:
        raw = (self.VPN_ENCRYPTION_KEY_LEGACY or "").strip()
        if not raw:
            return []
        parts = raw.replace("\n", ",").replace(";", ",").split(",")
        return [p.strip() for p in parts if p.strip()]



@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
