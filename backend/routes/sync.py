"""Offline & Sync Agent endpoints (prototype localStorage synchronization)."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from agents.offline_sync_agent import offline_sync_agent
from database import get_db
from models.db_models import AgentLog, User
from schemas.schemas import OfflineSyncBatch
from utils.security import get_optional_user

router = APIRouter(prefix="/api/sync", tags=["Offline Sync"])


@router.post("/batch")
def sync_batch(
    payload: OfflineSyncBatch,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    result = offline_sync_agent.process_batch(
        db=db,
        patients_data=payload.patients,
        assessments_data=payload.assessments,
        referrals_data=payload.referrals,
        user_id=current_user.id if current_user else None,
        device_label=payload.device_label or "Browser LocalStorage Queue",
    )
    db.commit()
    return result


@router.get("/status")
def sync_status(db: Session = Depends(get_db)):
    last = (
        db.query(AgentLog)
        .filter(AgentLog.agent_name == offline_sync_agent.AGENT_NAME)
        .order_by(AgentLog.created_at.desc())
        .first()
    )
    return {
        "online": True,
        "last_sync": last.created_at.isoformat() if last else None,
        "last_summary": last.task_summary if last else "No sync events yet.",
        "prototype_notice": "Offline Mode uses browser localStorage to simulate low-connectivity rural workflows.",
    }
