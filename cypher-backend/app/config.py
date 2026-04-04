from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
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
    KYC_FACE_MATCH_THRESHOLD: float = 85.0
    KYC_ENABLE_REAL_OCR: bool = False
    
    # AI Config
    GEMINI_API_KEY: str = ""

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
