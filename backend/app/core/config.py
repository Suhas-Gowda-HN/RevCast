import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "RevCast"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "revcast-secret-key-for-jwt-signing-2026-secure")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./revcast.db")
    
    # Uploads & Artifacts
    BASE_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
    UPLOAD_DIR: str = os.path.join(BASE_DIR, "uploads")
    ARTIFACTS_DIR: str = os.path.join(BASE_DIR, "backend/artifacts")
    DEMO_DIR: str = os.path.join(BASE_DIR, "data/demo")
    
    # Anthropic API Key for narrative insights (optional)
    ANTHROPIC_API_KEY: str | None = os.getenv("ANTHROPIC_API_KEY", None)

    class Config:
        env_file = ".env"

settings = Settings()
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.ARTIFACTS_DIR, exist_ok=True)
os.makedirs(settings.DEMO_DIR, exist_ok=True)
