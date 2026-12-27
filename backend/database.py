"""SQLAlchemy database engine and session management.

Configured for PostgreSQL as the primary database. When ALLOW_SQLITE_FALLBACK=true
and PostgreSQL is not reachable (e.g. instant local Demo Mode evaluation), falls
back gracefully to SQLite while reporting the active engine transparently.
"""
from __future__ import annotations

import logging
from typing import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker, Session

from config import settings

logger = logging.getLogger("ruralcare.db")

Base = declarative_base()

ACTIVE_DB_URL = settings.DATABASE_URL
ACTIVE_DB_ENGINE_NAME = "postgresql" if ACTIVE_DB_URL.startswith("postgres") else "sqlite"


def _build_engine(url: str):
    is_sqlite = url.startswith("sqlite")
    kwargs = {"pool_pre_ping": True}
    if is_sqlite:
        kwargs["connect_args"] = {"check_same_thread": False}
    else:
        kwargs["pool_size"] = 10
        kwargs["max_overflow"] = 20
    return create_engine(url, **kwargs)


def _init_engine():
    global ACTIVE_DB_URL, ACTIVE_DB_ENGINE_NAME
    target_url = settings.DATABASE_URL
    if "CHANGE_ME_PASSWORD" in target_url and settings.ALLOW_SQLITE_FALLBACK:
        logger.warning(
            "PostgreSQL placeholder credentials detected; using local SQLite fallback for Demo Mode. "
            "Configure DATABASE_URL in backend/.env for PostgreSQL."
        )
        ACTIVE_DB_URL = settings.SQLITE_FALLBACK_URL
        ACTIVE_DB_ENGINE_NAME = "sqlite"
        return _build_engine(ACTIVE_DB_URL)

    try:
        eng = _build_engine(target_url)
        with eng.connect() as conn:
            conn.execute(text("SELECT 1"))
        ACTIVE_DB_URL = target_url
        ACTIVE_DB_ENGINE_NAME = "postgresql" if target_url.startswith("postgres") else "sqlite"
        logger.info("Connected to database engine: %s", ACTIVE_DB_ENGINE_NAME)
        return eng
    except Exception as exc:
        if settings.ALLOW_SQLITE_FALLBACK and not target_url.startswith("sqlite"):
            logger.warning(
                "Could not reach PostgreSQL (%s). Falling back to SQLite Demo DB: %s",
                exc,
                settings.SQLITE_FALLBACK_URL,
            )
            ACTIVE_DB_URL = settings.SQLITE_FALLBACK_URL
            ACTIVE_DB_ENGINE_NAME = "sqlite"
            return _build_engine(ACTIVE_DB_URL)
        raise


engine = _init_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a scoped SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create all tables with relationships and indexes."""
    import models.db_models  # noqa: F401
    Base.metadata.create_all(bind=engine)


def get_db_info() -> dict:
    return {
        "engine": ACTIVE_DB_ENGINE_NAME,
        "demo_fallback": ACTIVE_DB_ENGINE_NAME == "sqlite" and settings.DATABASE_URL.startswith("postgres"),
    }
