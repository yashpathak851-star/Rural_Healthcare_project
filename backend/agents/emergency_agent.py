"""Emergency Response Agent.

Handles HIGH / EMERGENCY urgency cases using SIMULATED emergency & ambulance data:
  - Identifies urgent cases
  - Selects emergency-ready facilities
  - Checks simulated ambulance availability
  - Prioritizes & flags referrals for the Healthcare Worker dashboard

SAFETY RULE: NEVER actually contacts emergency services.
Always includes explicit emergency disclaimer.
"""
from __future__ import annotations

from typing import Optional

from sqlalchemy.orm import Session

from agents.facility_agent import facility_agent
from agents.language_agent import language_agent
from models.db_models import Patient, Referral
from utils.logger import log_agent_action


class EmergencyResponseAgent:
    AGENT_NAME = "Emergency Response Agent"

    def handle_urgent_case(
        self,
        db: Session,
        urgency_level: str,
        required_services: list,
        required_specialists: list,
        village: Optional[str] = "Muradnagar",
        origin_lat: Optional[float] = None,
        origin_lon: Optional[float] = None,
        patient: Optional[Patient] = None,
        referral: Optional[Referral] = None,
        language: str = "en",
    ) -> dict:
        is_urgent = urgency_level.upper() in ("EMERGENCY", "HIGH")
        if not is_urgent:
            return {
                "triggered": False,
                "urgency_level": urgency_level,
                "message": "Standard non-emergency coordination pathway applied.",
                "real_ems_contacted": False,
            }

        ranked = facility_agent.rank_facilities(
            db=db,
            required_services=list(set(required_services or []) | {"Emergency"}),
            required_specialists=required_specialists or [],
            urgency_level="EMERGENCY",
            village=village,
            origin_lat=origin_lat,
            origin_lon=origin_lon,
            limit=3,
        )
        emg_facilities = [f for f in ranked["top_facilities"] if f["emergency_available"]]
        chosen = emg_facilities[0] if emg_facilities else (ranked["top_facilities"][0] if ranked["top_facilities"] else None)

        alert_payload = {
            "triggered": True,
            "urgency_level": urgency_level.upper(),
            "worker_dashboard_alert": True,
            "recommended_emergency_facility": chosen,
            "simulated_ambulance_available": bool(chosen and chosen.get("ambulance_available")),
            "simulated_eta_minutes": chosen.get("travel_minutes") if chosen else None,
            "warning": language_agent.get_phrase("emergency_warning", language),
            "safety_note": "SIMULATED EMERGENCY WORKFLOW — RuralCare AI never places real emergency calls or dispatches real ambulances.",
            "real_ems_contacted": False,
            "is_simulated": True,
        }

        if referral:
            referral.emergency_alert = True
            referral.priority = "EMERGENCY" if urgency_level.upper() == "EMERGENCY" else "URGENT"

        log_agent_action(
            db=db,
            agent_name=self.AGENT_NAME,
            action="emergency_escalation",
            status="WARNING",
            task_summary=f"Flagged {urgency_level.upper()} alert for worker dashboard (simulated, no real EMS call)",
            patient_id=patient.id if patient else None,
            referral_id=referral.id if referral else None,
            details={"chosen_facility": chosen["name"] if chosen else None, "ambulance_simulated": alert_payload["simulated_ambulance_available"]},
            duration_ms=34,
            is_simulated=True,
        )
        return alert_payload


emergency_agent = EmergencyResponseAgent()
