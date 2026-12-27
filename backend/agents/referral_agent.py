"""Referral Coordination Agent.

Manages digital referral creation and status workflow:
  PENDING → SENT → ACCEPTED → IN TRANSIT → IN TREATMENT → COMPLETED
  plus: REJECTED, ESCALATED, CANCELLED
"""
from __future__ import annotations

import random
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.orm import Session

from agents.referral_risk_agent import referral_risk_agent
from agents.transport_agent import transport_agent
from models.db_models import Facility, Patient, Referral
from utils.logger import log_agent_action

VALID_STATUSES = [
    "PENDING",
    "SENT",
    "ACCEPTED",
    "IN TRANSIT",
    "IN TREATMENT",
    "COMPLETED",
    "REJECTED",
    "ESCALATED",
    "CANCELLED",
]

ALLOWED_TRANSITIONS = {
    "PENDING": {"SENT", "ACCEPTED", "REJECTED", "ESCALATED", "CANCELLED"},
    "SENT": {"ACCEPTED", "REJECTED", "ESCALATED", "CANCELLED"},
    "ACCEPTED": {"IN TRANSIT", "IN TREATMENT", "ESCALATED", "CANCELLED", "REJECTED"},
    "IN TRANSIT": {"IN TREATMENT", "COMPLETED", "ESCALATED", "CANCELLED"},
    "IN TREATMENT": {"COMPLETED", "ESCALATED"},
    "ESCALATED": {"SENT", "ACCEPTED", "IN TRANSIT", "IN TREATMENT", "COMPLETED", "CANCELLED"},
    "REJECTED": {"SENT", "ESCALATED", "CANCELLED", "PENDING"},
    "COMPLETED": set(),
    "CANCELLED": {"PENDING"},
}


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _generate_code(db: Session) -> str:
    year = _now().year
    for _ in range(20):
        num = random.randint(1100, 9999)
        code = f"RC-{year}-{num}"
        if not db.query(Referral).filter(Referral.referral_code == code).first():
            return code
    return f"RC-{year}-{int(_now().timestamp()) % 100000}"


class ReferralCoordinationAgent:
    AGENT_NAME = "Referral Coordination Agent"

    def create_referral(
        self,
        db: Session,
        patient: Patient,
        target_facility: Facility,
        reason: str,
        priority: str = "NORMAL",
        risk_level: str = "MEDIUM",
        assessment_id: Optional[int] = None,
        source_facility_id: Optional[int] = None,
        created_by_id: Optional[int] = None,
        assigned_worker_id: Optional[int] = None,
        transport_mode: Optional[str] = None,
        notes: Optional[str] = None,
        required_services: Optional[list] = None,
        required_specialists: Optional[list] = None,
        client_draft_id: Optional[str] = None,
    ) -> tuple[Referral, dict]:
        risk_result = referral_risk_agent.predict(
            db=db,
            target_facility=target_facility,
            urgency_level=risk_level,
            required_services=required_services,
            required_specialists=required_specialists,
            village=patient.village,
            origin_lat=patient.latitude,
            origin_lon=patient.longitude,
            acceptance_status="PENDING",
            transport_mode=transport_mode,
        )
        reach = risk_result["transport_check"]
        alt_id = risk_result["alternative_facility"]["facility_id"] if risk_result.get("alternative_facility") else None

        initial_status = "PENDING"
        now_iso = _now().isoformat()
        referral = Referral(
            referral_code=_generate_code(db),
            patient_id=patient.id,
            assessment_id=assessment_id,
            source_facility_id=source_facility_id,
            target_facility_id=target_facility.id,
            alternative_facility_id=alt_id,
            created_by_id=created_by_id,
            assigned_worker_id=assigned_worker_id,
            reason=reason,
            priority=priority.upper(),
            risk_level=risk_level.upper(),
            failure_risk=risk_result["failure_risk"],
            failure_risk_score=risk_result["failure_risk_score"],
            failure_risk_factors=risk_result["factors"],
            failure_risk_explanation=risk_result["explanation"],
            status=initial_status,
            status_history=[{
                "status": initial_status,
                "timestamp": now_iso,
                "note": "Digital referral created by Referral Coordination Agent",
            }],
            transport_mode=transport_mode or reach["recommended_transport"],
            estimated_travel_minutes=reach["estimated_travel_minutes"],
            distance_km=reach["distance_km"],
            emergency_alert=risk_level.upper() == "EMERGENCY" or priority.upper() == "EMERGENCY",
            notes=notes,
            client_draft_id=client_draft_id,
        )
        db.add(referral)
        db.flush()

        log_agent_action(
            db=db,
            agent_name=self.AGENT_NAME,
            action="create_referral",
            status="COMPLETED",
            task_summary=f"Created referral {referral.referral_code} → {target_facility.name} (Risk: {referral.failure_risk})",
            patient_id=patient.id,
            referral_id=referral.id,
            details={"priority": referral.priority, "failure_risk": referral.failure_risk, "distance_km": referral.distance_km},
            duration_ms=48,
        )
        log_agent_action(
            db=db,
            agent_name=referral_risk_agent.AGENT_NAME,
            action="predict_risk",
            status="WARNING" if risk_result["failure_risk"] == "HIGH" else "COMPLETED",
            task_summary=f"{referral.referral_code} failure risk: {risk_result['failure_risk']} ({risk_result['failure_risk_score']}/100)",
            patient_id=patient.id,
            referral_id=referral.id,
            details={"factors": risk_result["factors"], "alternative": risk_result.get("alternative_facility")},
            duration_ms=36,
        )
        return referral, risk_result

    def update_status(
        self,
        db: Session,
        referral: Referral,
        new_status: str,
        note: Optional[str] = None,
        new_target_facility_id: Optional[int] = None,
    ) -> Referral:
        st = new_status.strip().upper()
        if st not in VALID_STATUSES:
            raise ValueError(f"Invalid status '{st}'. Allowed: {', '.join(VALID_STATUSES)}")

        if new_target_facility_id and new_target_facility_id != referral.target_facility_id:
            target = db.query(Facility).filter(Facility.id == new_target_facility_id).first()
            if not target:
                raise ValueError("Target facility not found.")
            referral.target_facility_id = target.id
            patient = db.query(Patient).filter(Patient.id == referral.patient_id).first()
            reach = transport_agent.evaluate_reachability(
                target,
                origin_lat=patient.latitude if patient else None,
                origin_lon=patient.longitude if patient else None,
                village=patient.village if patient else None,
                urgency_level=referral.risk_level,
            )
            referral.distance_km = reach["distance_km"]
            referral.estimated_travel_minutes = reach["estimated_travel_minutes"]
            referral.transport_mode = reach["recommended_transport"]
            # Re-evaluate risk on new facility
            risk_res = referral_risk_agent.predict(
                db=db,
                target_facility=target,
                urgency_level=referral.risk_level,
                village=patient.village if patient else None,
                acceptance_status=st,
            )
            referral.failure_risk = risk_res["failure_risk"]
            referral.failure_risk_score = risk_res["failure_risk_score"]
            referral.failure_risk_factors = risk_res["factors"]
            referral.failure_risk_explanation = risk_res["explanation"]

        referral.status = st
        history = list(referral.status_history or [])
        history.append({
            "status": st,
            "timestamp": _now().isoformat(),
            "note": note or f"Status updated to {st}",
        })
        referral.status_history = history
        if note:
            referral.notes = note

        log_agent_action(
            db=db,
            agent_name=self.AGENT_NAME,
            action="update_status",
            status="WARNING" if st in ("REJECTED", "ESCALATED") else "COMPLETED",
            task_summary=f"{referral.referral_code} moved to {st}",
            patient_id=referral.patient_id,
            referral_id=referral.id,
            details={"new_status": st, "note": note},
            duration_ms=26,
        )
        return referral


referral_agent = ReferralCoordinationAgent()
