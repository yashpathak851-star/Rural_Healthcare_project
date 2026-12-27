"""RuralCare AI — FastAPI Main Application Entry Point."""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from agents.orchestrator import LANGGRAPH_AVAILABLE
from config import settings
from database import SessionLocal, get_db_info, init_db
from routes import admin, ai, analytics, assessments, auth, facilities, followups, language, patients, referrals, sync
from services.seed_service import seed_database

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("ruralcare.main")


@asynccontextmanager
async def lifespan(_: FastAPI):
    logger.info("Initializing RuralCare AI database...")
    init_db()
    if settings.DEMO_MODE:
        db = SessionLocal()
        try:
            res = seed_database(db, force=False)
            logger.info("Demo seed check: %s", res)
        finally:
            db.close()
    yield
    logger.info("RuralCare AI API shutting down.")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "AI-Based Rural Healthcare Access & Referral Coordination System — "
        "Right Care. Right Facility. Right Referral."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all modular REST API routers
app.include_router(auth.router)
app.include_router(patients.router)
app.include_router(assessments.router)
app.include_router(ai.router)
app.include_router(facilities.router)
app.include_router(referrals.router)
app.include_router(followups.router)
app.include_router(analytics.router)
app.include_router(language.router)
app.include_router(sync.router)
app.include_router(admin.router)


@app.get("/")
def root():
    return {
        "name": "RuralCare AI",
        "tagline": settings.TAGLINE,
        "concept": "Don't Just Find the Nearest Hospital — Find the Right Care, Check Reachability, Coordinate the Referral, and Follow Up.",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "demo_mode": settings.DEMO_MODE,
        "llm_configured": settings.has_llm_key,
        "langgraph_active": LANGGRAPH_AVAILABLE,
        "database": get_db_info(),
        "disclaimer": (
            "RuralCare AI is a prototype decision-support and referral coordination system. "
            "It does not provide medical diagnosis or replace qualified healthcare professionals."
        ),
    }
