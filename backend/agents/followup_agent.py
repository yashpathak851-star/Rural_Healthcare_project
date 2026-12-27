"""Follow-up Agent.

Creates follow-up dates based on urgency, manages reminders, records previous
follow-up history, supports reassessment flags, and escalates if symptoms worsen.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy.orm import Session

from models.db_models import FollowUp, Patient
from utils.logger import log_agent_action


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class FollowUpAgent:
    AGENT_NAME = "Follow-up Agent"

    def recommend_days(self, urgency_level: str) -> int:
        return {
            "EMERGENCY": 1,
            "HIGH": 2,
            "MEDIUM": 4,
            "LOW": 7,
        }.get((urgency_level or "MEDIUM").upper(), 3)

    def create_followup(
        self,
        db: Session,
        patient_id: int,
        referral_id: Optional[int] = None,
        urgency_level: str = "MEDIUM",
        days_from_now: Optional[int] = None,
        due_date: Optional[datetime] = None,
        notes: Optional[str] = None,
        created_by_id: Optional[int] = None,
        reassessment_needed: bool = False,
    ) -> FollowUp:
        days = days_from_now if days_from_now is not None else self.recommend_days(urgency_level)
        target_due = due_date or (_now() + timedelta(days=days))

        fu = FollowUp(
            patient_id=patient_id,
            referral_id=referral_id,
            created_by_id=created_by_id,
            due_date=target_due,
            reminder_sent=False,
            status="SCHEDULED",
            notes=notes or f"Scheduled {urgency_level.upper()} follow-up check & symptom reassessment.",
            previous_notes=[{"date": _now().strftime("%Y-%m-%d %H:%M"), "note": f"Auto-scheduled ({days} day interval)."}],
            reassessment_needed=reassessment_needed or urgency_level.upper() in ("HIGH", "EMERGENCY"),
        )
        db.add(fu)
        db.flush()

        log_agent_action(
            db=db,
            agent_name=self.AGENT_NAME,
            action="schedule_followup",
            status="COMPLETED",
            task_summary=f"Scheduled follow-up #{fu.id} due {target_due.strftime('%Y-%m-%d')} for patient #{patient_id}",
            patient_id=patient_id,
            referral_id=referral_id,
            details={"due_date": target_due.isoformat(), "reassessment_needed": fu.reassessment_needed},
            duration_ms=22,
        )
        return fu

    def update_followup(self, db: Session, fu: FollowUp, payload: dict) -> FollowUp:
        prev = list(fu.previous_notes or [])
        if payload.get("notes") and payload["notes"] != fu.notes:
            if fu.notes:
                prev.append({"date": _now().strftime("%Y-%m-%d %H:%M"), "note": fu.notes})
            fu.notes = payload["notes"]
            fu.previous_notes = prev

        if payload.get("due_date") is not None:
            fu.due_date = payload["due_date"]
        if payload.get("reminder_sent") is not None:
            fu.reminder_sent = payload["reminder_sent"]
        if payload.get("reassessment_needed") is not None:
            fu.reassessment_needed = payload["reassessment_needed"]
        if payload.get("outcome") is not None:
            fu.outcome = payload["outcome"]
        if payload.get("status"):
            fu.status = payload["status"].upper()

        if payload.get("symptoms_worsened"):
            fu.symptoms_worsened = True
            fu.reassessment_needed = True
            fu.status = "ESCALATED"
            log_agent_action(
                db=db,
                agent_name=self.AGENT_NAME,
                action="escalate_worsened",
                status="WARNING",
                task_summary=f"Escalated follow-up #{fu.id} — symptoms worsened, reassessment required",
                patient_id=fu.patient_id,
                referral_id=fu.referral_id,
                details={"status": fu.status},
                duration_ms=20,
            )
        else:
            log_agent_action(
                db=db,
                agent_name=self.AGENT_NAME,
                action="update_followup",
                status="COMPLETED",
                task_summary=f"Updated follow-up #{fu.id} to status {fu.status}",
                patient_id=fu.patient_id,
                referral_id=fu.referral_id,
                details={"status": fu.status},
                duration_ms=18,
            )
        return fu


followup_agent = FollowUpAgent()
