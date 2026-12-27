"""Agent activity audit logger writing real entries to agent_logs table."""
from __future__ import annotations

from typing import Any, Optional

from sqlalchemy.orm import Session

from models.db_models import AgentLog


def log_agent_action(
    db: Session,
    agent_name: str,
    action: str,
    task_summary: str,
    status: str = "COMPLETED",
    patient_id: Optional[int] = None,
    referral_id: Optional[int] = None,
    details: Optional[dict[str, Any]] = None,
    duration_ms: int = 0,
    is_simulated: bool = False,
    commit: bool = False,
) -> AgentLog:
    entry = AgentLog(
        agent_name=agent_name,
        action=action,
        status=status,
        task_summary=task_summary[:300],
        patient_id=patient_id,
        referral_id=referral_id,
        details=details or {},
        duration_ms=duration_ms,
        is_simulated=is_simulated,
    )
    db.add(entry)
    if commit:
        db.commit()
        db.refresh(entry)
    else:
        db.flush()
    return entry
