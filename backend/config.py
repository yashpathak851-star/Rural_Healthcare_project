"""Configuration loader for RuralCare AI backend.

All secrets, database URLs, LLM keys, and demo credentials come from environment
variables (.env). Never hardcode production secrets here.
"""
from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import List

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    APP_NAME: str = "RuralCare AI API"
    APP_VERSION: str = "1.0.0"
    TAGLINE: str = "Right Care. Right Facility. Right Referral."

    # Database
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{(BASE_DIR / 'ruralcare_demo.db').as_posix()}",
    )
    ALLOW_SQLITE_FALLBACK: bool = os.getenv("ALLOW_SQLITE_FALLBACK", "true").lower() in ("1", "true", "yes")
    SQLITE_FALLBACK_URL: str = os.getenv(
        "SQLITE_FALLBACK_URL",
        f"sqlite:///{(BASE_DIR / 'ruralcare_demo.db').as_posix()}",
    )

    # Security / JWT (ephemeral dev default warning handled in main.py)
    SECRET_KEY: str = os.getenv("SECRET_KEY", "ruralcare-dev-ephemeral-secret-change-in-env")
    JWT_SECRET: str = os.getenv("JWT_SECRET", "ruralcare-dev-ephemeral-jwt-change-in-env")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_EXPIRE_MINUTES: int = int(os.getenv("JWT_EXPIRE_MINUTES", "720"))

    # Optional LLM API
    LLM_API_KEY: str = os.getenv("LLM_API_KEY", "").strip()
    LLM_MODEL: str = os.getenv("LLM_MODEL", "gpt-4o-mini").strip()
    LLM_API_BASE: str = os.getenv("LLM_API_BASE", "https://api.openai.com/v1").strip()

    # URLs & CORS
    API_BASE_URL: str = os.getenv("API_BASE_URL", "http://localhost:8000")
    CORS_ORIGINS_RAW: str = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000",
    )

    # Demo mode & configurable demo credentials
    DEMO_MODE: bool = os.getenv("DEMO_MODE", "true").lower() in ("1", "true", "yes")
    DEMO_PATIENT_EMAIL: str = os.getenv("DEMO_PATIENT_EMAIL", "patient@ruralcare.demo")
    DEMO_PATIENT_PASSWORD: str = os.getenv("DEMO_PATIENT_PASSWORD", "Patient@Demo2026")
    DEMO_WORKER_EMAIL: str = os.getenv("DEMO_WORKER_EMAIL", "worker@ruralcare.demo")
    DEMO_WORKER_PASSWORD: str = os.getenv("DEMO_WORKER_PASSWORD", "Worker@Demo2026")
    DEMO_ADMIN_EMAIL: str = os.getenv("DEMO_ADMIN_EMAIL", "admin@ruralcare.demo")
    DEMO_ADMIN_PASSWORD: str = os.getenv("DEMO_ADMIN_PASSWORD", "Admin@Demo2026")

    @property
    def cors_origins(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS_RAW.split(",") if o.strip()]

    @property
    def has_llm_key(self) -> bool:
        return bool(self.LLM_API_KEY and not self.LLM_API_KEY.startswith("CHANGE_ME"))


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
