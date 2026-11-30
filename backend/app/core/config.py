import os
from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


def _default_db_url() -> str:
    if os.environ.get("VERCEL"):
        return "sqlite:////tmp/careertech_clarity.db"
    return "sqlite:///./careertech_clarity.db"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "CareerTech AI OS — Career Clarity Engine"
    app_version: str = "1.0.0"
    environment: str = Field(default="development")
    debug: bool = Field(default=False)

    # Database: PostgreSQL+pgvector in production/Docker; SQLite fallback for local dev/tests
    database_url: str = Field(default_factory=_default_db_url)
    db_pool_size: int = Field(default=10)
    db_max_overflow: int = Field(default=20)
    db_pool_timeout: int = Field(default=30)

    # Storage & Caching (extensible for Yotta S3-compatible object storage & Redis)
    storage_backend: str = Field(default="local")  # "local" | "s3"
    s3_endpoint_url: str | None = Field(default=None)
    s3_bucket: str | None = Field(default=None)
    s3_region: str = Field(default="in-west-1")
    max_upload_mb: int = Field(default=10)
    redis_url: str | None = Field(default=None)

    # Assessment Methodology ("deterministic_v1" | "careerdon_pending")
    assessment_methodology: str = Field(default="deterministic_v1")

    # Security & Auth (override via environment in production)
    jwt_secret_key: str = Field(default="dev-only-change-in-production-32bytes-min")
    jwt_algorithm: str = Field(default="HS256")
    jwt_expire_minutes: int = Field(default=60 * 24 * 7)
    allow_demo_user: bool = Field(default=False)
    session_cookie_name: str = Field(default="careertech_session")
    session_cookie_secure: bool = Field(default=False)

    # Email OTP & SMTP (when smtp_host is empty in development, uses explicit dev delivery mode)
    otp_expire_minutes: int = Field(default=10)
    otp_max_attempts: int = Field(default=5)
    otp_resend_cooldown_seconds: int = Field(default=30)
    smtp_host: str | None = Field(default=None)
    smtp_port: int = Field(default=587)
    smtp_user: str | None = Field(default=None)
    smtp_password: str | None = Field(default=None)
    smtp_from: str = Field(default="no-reply@careertech.ai")
    smtp_use_tls: bool = Field(default=True)

    # Google OAuth 2.0 (optional; when unset in dev, local Google simulator is enabled)
    google_client_id: str | None = Field(default=None)
    google_client_secret: str | None = Field(default=None)
    google_redirect_uri: str = Field(default="http://127.0.0.1:8000/api/v1/auth/google/callback")
    frontend_base_url: str = Field(default="http://127.0.0.1:3000")

    # CORS
    cors_origins: str = Field(default="http://localhost:3000,http://127.0.0.1:3000")

    # Rate Limiting
    rate_limit_requests_per_minute: int = Field(default=120)

    # LLM Configuration (optional; deterministic fallback used when unset)
    llm_provider: str = Field(default="none")  # "groq" | "gemini" | "openai" | "shakti_studio" | "none"
    groq_api_key: str | None = Field(default=None)
    groq_model: str = Field(default="openai/gpt-oss-120b")
    openai_api_key: str | None = Field(default=None)
    openai_model: str = Field(default="gpt-4o-mini")
    gemini_api_key: str | None = Field(default=None)
    gemini_model: str = Field(default="gemini-2.0-flash")
    shakti_studio_api_url: str | None = Field(default=None)
    shakti_studio_api_key: str | None = Field(default=None)
    shakti_studio_model: str | None = Field(default=None)

    # RAG Configuration
    rag_chunk_size: int = Field(default=500)
    rag_chunk_overlap: int = Field(default=60)
    rag_embedding_dim: int = Field(default=128)

    @property
    def is_production(self) -> bool:
        return self.environment.strip().lower() in {"production", "prod"}

    def validate_production_config(self) -> None:
        if self.is_production and self.database_url.startswith("sqlite"):
            raise RuntimeError(
                "DATABASE_URL must point to PostgreSQL in production; ephemeral SQLite is not permitted."
            )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def has_live_llm(self) -> bool:
        if self.llm_provider == "groq" and self.groq_api_key:
            return True
        if self.llm_provider == "openai" and self.openai_api_key:
            return True
        if self.llm_provider == "gemini" and self.gemini_api_key:
            return True
        return bool(self.groq_api_key or self.gemini_api_key or self.openai_api_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
