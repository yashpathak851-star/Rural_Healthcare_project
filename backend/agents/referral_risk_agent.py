"""Referral Failure Prediction Agent.

Predicts LOW, MEDIUM, or HIGH referral failure/delay risk by evaluating:
  specialist availability, workload, emergency readiness, transport, distance,
  travel time, operating status, and acceptance status/history.
If risk is HIGH, automatically recommends a safer alternative facility!
"""
from __future__ import annotations

from typing import List, Optional

from sqlalchemy.orm import Session

from agents.facility_agent import facility_agent
from agents.transport_agent import transport_agent
from models.db_models import Facility


class ReferralRiskAgent:
    AGENT_NAME = "Referral Failure Prediction Agent"

    def predict(
        self,
        db: Session,
        target_facility: Facility,
        urgency_level: str = "MEDIUM",
        required_services: Optional[List[str]] = None,
        required_specialists: Optional[List[str]] = None,
        village: Optional[str] = "Muradnagar",
        origin_lat: Optional[float] = None,
        origin_lon: Optional[float] = None,
        acceptance_status: str = "PENDING",
        transport_mode: Optional[str] = None,
    ) -> dict:
        reach = transport_agent.evaluate_reachability(
            target_facility,
            origin_lat=origin_lat,
            origin_lon=origin_lon,
            village=village,
            urgency_level=urgency_level,
        )

        risk_score = 10
        factors = []
        is_urgent = urgency_level in ("HIGH", "EMERGENCY")

        # 1. Operating status
        if target_facility.operating_status == "CLOSED":
            risk_score += 75
            factors.append({"factor": "Operating Status", "impact": "high", "note": "Facility is CLOSED (simulated)."})
        elif target_facility.operating_status == "BUSY":
            risk_score += 22
            factors.append({"factor": "Operating Status", "impact": "high", "note": "Facility status is BUSY — delays likely."})
        elif target_facility.operating_status == "LIMITED":
            risk_score += 18
            factors.append({"factor": "Operating Status", "impact": "medium", "note": "Limited operating capacity."})
        else:
            factors.append({"factor": "Operating Status", "impact": "low", "note": "Facility is OPEN."})

        # 2. Workload
        wl = float(target_facility.workload_percent or 50.0)
        if wl >= 85:
            risk_score += 26
            factors.append({"factor": "Facility Workload", "impact": "high", "note": f"Very high workload ({wl:.0f}% beds occupied)."})
        elif wl >= 70:
            risk_score += 14
            factors.append({"factor": "Facility Workload", "impact": "medium", "note": f"Elevated workload ({wl:.0f}% beds occupied)."})
        else:
            factors.append({"factor": "Facility Workload", "impact": "low", "note": f"Healthy capacity ({wl:.0f}% occupied)."})

        # 3. Specialist availability
        req_specs = {s.lower() for s in (required_specialists or [])}
        f_specs = {s.lower() for s in (target_facility.specialists or [])}
        if target_facility.doctors_available <= 0:
            risk_score += 30
            factors.append({"factor": "Doctor Availability", "impact": "high", "note": "No doctor currently listed on duty."})
        elif req_specs and not any(rs in fs or fs in rs for rs in req_specs for fs in f_specs):
            risk_score += 24
            factors.append({"factor": "Specialist Availability", "impact": "high", "note": "Required specialist not listed at this facility."})
        else:
            factors.append({"factor": "Specialist Availability", "impact": "low", "note": f"{target_facility.doctors_available} doctor(s) available (simulated)."})

        # 4. Emergency readiness
        if is_urgent and not target_facility.emergency_available:
            risk_score += 24
            factors.append({"factor": "Emergency Readiness", "impact": "high", "note": "No dedicated emergency unit for urgent case."})
        elif target_facility.emergency_available:
            factors.append({"factor": "Emergency Readiness", "impact": "low", "note": "Emergency unit ready (simulated)."})

        # 5. Transport & Road & Distance
        if reach["road_condition"] in ("Flood-Prone", "Gravel"):
            risk_score += 16
            factors.append({"factor": "Road Condition", "impact": "medium", "note": f"{reach['road_condition']} road may cause transit delay."})
        if not target_facility.ambulance_available and is_urgent:
            risk_score += 15
            factors.append({"factor": "Transport", "impact": "high", "note": "No ambulance listed for urgent transport."})
        if reach["distance_km"] > 20:
            risk_score += 12
            factors.append({"factor": "Distance", "impact": "medium", "note": f"Long rural transit ({reach['distance_km']:.1f} km, ~{reach['estimated_travel_minutes']} min)."})
        elif reach["distance_km"] > 12:
            risk_score += 6
            factors.append({"factor": "Distance", "impact": "low", "note": f"Regional distance ({reach['distance_km']:.1f} km, ~{reach['estimated_travel_minutes']} min)."})

        # 6. Historical acceptance & current status
        acc_rate = float(target_facility.acceptance_rate or 80.0)
        if acc_rate < 65:
            risk_score += 14
            factors.append({"factor": "Acceptance History", "impact": "high", "note": f"Low historical acceptance rate ({acc_rate:.0f}%)."})
        if acceptance_status.upper() == "REJECTED":
            risk_score = max(risk_score, 90)
            factors.append({"factor": "Acceptance Status", "impact": "high", "note": "Referral was REJECTED — immediate rerouting required."})
        elif acceptance_status.upper() == "ACCEPTED":
            risk_score = max(5, risk_score - 12)
            factors.append({"factor": "Acceptance Status", "impact": "low", "note": "Receiving desk accepted referral."})

        risk_score = min(99, max(5, int(round(risk_score))))

        if risk_score >= 62:
            risk_level = "HIGH"
        elif risk_score >= 35:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        alternative = None
        notify_worker = risk_level == "HIGH"
        if risk_level == "HIGH":
            ranked = facility_agent.rank_facilities(
                db=db,
                required_services=required_services or (["Emergency", "General OPD"] if is_urgent else ["General OPD"]),
                required_specialists=required_specialists or [],
                urgency_level=urgency_level,
                village=village,
                origin_lat=origin_lat,
                origin_lon=origin_lon,
                limit=5,
            )["top_facilities"]
            for cand in ranked:
                if cand["facility_id"] != target_facility.id and cand["operating_status"] != "CLOSED":
                    alternative = {
                        "facility_id": cand["facility_id"],
                        "name": cand["name"],
                        "facility_type": cand["facility_type"],
                        "suitability_score": cand["suitability_score"],
                        "distance_km": cand["distance_km"],
                        "travel_minutes": cand["travel_minutes"],
                        "workload_percent": cand["workload_percent"],
                        "emergency_available": cand["emergency_available"],
                        "reasons": cand["reasons"],
                    }
                    break

        if risk_level == "HIGH":
            explanation = (
                f"HIGH referral delay/failure risk ({risk_score}/100) at {target_facility.name}. "
                + (
                    f"Recommended alternative: {alternative['name']} (Suitability {alternative['suitability_score']}/100, {alternative['distance_km']:.1f} km)."
                    if alternative else "Please notify the healthcare worker to select a backup facility."
                )
            )
        elif risk_level == "MEDIUM":
            explanation = f"MEDIUM referral delay risk ({risk_score}/100). Monitor acceptance confirmation and transport departure closely."
        else:
            explanation = f"LOW referral delay risk ({risk_score}/100). Good readiness, manageable workload, and reliable simulated acceptance rate."

        return {
            "failure_risk": risk_level,
            "failure_risk_score": risk_score,
            "factors": factors,
            "explanation": explanation,
            "alternative_facility": alternative,
            "notify_worker": notify_worker,
            "transport_check": reach,
            "is_simulated": True,
        }


referral_risk_agent = ReferralRiskAgent()
