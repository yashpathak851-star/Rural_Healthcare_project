"""Language & localization endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from agents.language_agent import language_agent
from database import get_db
from schemas.schemas import TranslateRequest
from utils.logger import log_agent_action

router = APIRouter(prefix="/api", tags=["Language & Localization"])


@router.get("/languages")
def list_languages():
    return {
        "languages": language_agent.get_supported_languages(),
        "default": "en",
    }


@router.post("/language/translate")
def translate_text(payload: TranslateRequest, db: Session = Depends(get_db)):
    res = language_agent.translate_text(
        text=payload.text,
        target_language=payload.target_language,
        source_language=payload.source_language,
    )
    log_agent_action(
        db=db,
        agent_name=language_agent.AGENT_NAME,
        action="translate_text",
        status="COMPLETED",
        task_summary=f"Translated text to {res['target_name']} ({res['mode']})",
        duration_ms=14,
        is_simulated=res["is_simulated"],
        commit=True,
    )
    return res
