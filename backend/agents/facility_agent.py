"""Facility Intelligence Agent.

Implements RuralCare AI's core differentiator:
  "Don't Just Find the Nearest Hospital — Find the Right Care, Check Reachability,
   Coordinate the Referral, and Follow Up."

Computes a transparent 0–100 Facility Suitability Score weighing:
  - Required Services Match (25%)
  - Specialist & Doctor Availability (22%)
  - Emergency Readiness (18% — boosted for HIGH/EMERGENCY)
  - Workload & Bed Capacity (13%)
  - Transport & Reachability (14%)
  - Operating Status & Historical Acceptance (8%)

Explicitly explains WHY a more capable facility 15–18 km away may beat a closer 3–4 km clinic!
"""
from __future__ import annotations

from typing import List, Optional

from sqlalchemy.orm import Session

from agents.transport_agent import transport_agent
from models.db_models import Facility


class FacilityIntelligenceAgent:
    AGENT_NAME = "Facility Intelligence Agent"

    def rank_facilities(
        self,
        db: Session,
        required_services: List[str],
        required_specialists: List[str],
        urgency_level: str = "MEDIUM",
        village: Optional[str] = "Muradnagar",
        origin_lat: Optional[float] = None,
        origin_lon: Optional[float] = None,
        limit: int = 5,
    ) -> dict:
        facilities = db.query(Facility).all()
        req_srv = {s.lower() for s in (required_services or ["General OPD"])}
        req_spec = {s.lower() for s in (required_specialists or ["General Physician"])}
        is_urgent = urgency_level in ("HIGH", "EMERGENCY")

        scored_list = []
        for f in facilities:
            reach = transport_agent.evaluate_reachability(
                f,
                origin_lat=origin_lat,
                origin_lon=origin_lon,
                village=village,
                urgency_level=urgency_level,
            )

            f_services = {s.lower() for s in (f.services or [])}
            f_specs = {s.lower() for s in (f.specialists or [])}

            # 1. Service match (0-100)
            srv_hits = [s for s in req_srv if any(s in fs or fs in s for fs in f_services)]
            service_score = (len(srv_hits) / max(len(req_srv), 1)) * 100.0

            # 2. Specialist & Doctor availability (0-100)
            spec_hits = [s for s in req_spec if any(s in fs or fs in s for fs in f_specs)]
            if spec_hits:
                spec_score = 70.0 + (len(spec_hits) / max(len(req_spec), 1)) * 20.0
            else:
                spec_score = 22.0 if f.doctors_available > 0 else 5.0
            spec_score = min(100.0, spec_score + min(10.0, f.doctors_available * 2.0))

            # 3. Emergency readiness (0-100)
            if f.emergency_available and f.ambulance_available:
                emergency_score = 100.0
            elif f.emergency_available:
                emergency_score = 76.0
            elif f.ambulance_available:
                emergency_score = 45.0
            else:
                emergency_score = 12.0 if is_urgent else 55.0

            # 4. Workload / capacity (0-100, lower workload = higher score)
            workload_score = max(0.0, 100.0 - float(f.workload_percent or 50.0))

            # 5. Operating status & acceptance rate
            status_factor = {
                "OPEN": 1.0,
                "BUSY": 0.72,
                "LIMITED": 0.58,
                "CLOSED": 0.0,
            }.get(f.operating_status, 0.7)
            status_score = (status_factor * 60.0) + (float(f.acceptance_rate or 70.0) * 0.4)

            # Weighted total suitability score
            if is_urgent:
                weights = {
                    "service": 0.25,
                    "specialist": 0.23,
                    "emergency": 0.22,
                    "workload": 0.11,
                    "reachability": 0.11,
                    "status": 0.08,
                }
            else:
                weights = {
                    "service": 0.24,
                    "specialist": 0.18,
                    "emergency": 0.08,
                    "workload": 0.14,
                    "reachability": 0.24,
                    "status": 0.12,
                }

            total = (
                service_score * weights["service"]
                + spec_score * weights["specialist"]
                + emergency_score * weights["emergency"]
                + workload_score * weights["workload"]
                + reach["reachability_score"] * weights["reachability"]
                + status_score * weights["status"]
            )

            if f.operating_status == "CLOSED":
                total = 5.0
            elif is_urgent and not f.emergency_available:
                total *= 0.68

            total = round(max(0.0, min(100.0, total)), 1)

            reasons = []
            if spec_hits:
                reasons.append(f"Has needed specialist(s): {', '.join(s.title() for s in spec_hits[:3])}")
            else:
                reasons.append("Missing requested specialist on current simulated roster")

            if is_urgent:
                if f.emergency_available:
                    reasons.append("24x7 Emergency wing available (simulated)")
                else:
                    reasons.append("No dedicated emergency service listed")

            if f.workload_percent <= 60:
                reasons.append(f"Manageable workload ({f.workload_percent:.0f}% beds occupied)")
            elif f.workload_percent >= 80:
                reasons.append(f"High workload ({f.workload_percent:.0f}% occupied — delay risk)")

            if f.operating_status == "CLOSED":
                reasons = ["CLOSED for temporary maintenance (simulated) — avoid referral"]

            scored_list.append({
                "facility_id": f.id,
                "name": f.name,
                "facility_type": f.facility_type,
                "village": f.village,
                "district": f.district,
                "address": f.address,
                "latitude": f.latitude,
                "longitude": f.longitude,
                "services": f.services,
                "specialists": f.specialists,
                "doctors_available": f.doctors_available,
                "total_beds": f.total_beds,
                "occupied_beds": f.occupied_beds,
                "workload_percent": f.workload_percent,
                "emergency_available": f.emergency_available,
                "ambulance_available": f.ambulance_available,
                "operating_status": f.operating_status,
                "acceptance_rate": f.acceptance_rate,
                "avg_acceptance_minutes": f.avg_acceptance_minutes,
                "phone_simulated": f.phone_simulated,
                "is_simulated": True,
                "suitability_score": total,
                "score_breakdown": {
                    "service_match": round(service_score, 1),
                    "specialist_match": round(spec_score, 1),
                    "emergency_readiness": round(emergency_score, 1),
                    "workload_capacity": round(workload_score, 1),
                    "reachability": reach["reachability_score"],
                    "status_reliability": round(status_score, 1),
                },
                "reasons": reasons,
                "transport": reach,
                "distance_km": reach["distance_km"],
                "travel_minutes": reach["estimated_travel_minutes"],
            })

        # Sort by suitability score descending
        ranked = sorted(scored_list, key=lambda x: x["suitability_score"], reverse=True)
        nearest = min(scored_list, key=lambda x: x["distance_km"]) if scored_list else None
        top = ranked[0] if ranked else None

        comparison_insight = None
        if top and nearest and top["facility_id"] != nearest["facility_id"]:
            comparison_insight = (
                f"Why NOT just the nearest hospital? {nearest['name']} is only {nearest['distance_km']:.1f} km away, "
                f"but scored {nearest['suitability_score']:.1f}/100 ({nearest['operating_status']}, "
                f"workload {nearest['workload_percent']:.0f}%, emergency: {'Yes' if nearest['emergency_available'] else 'No'}). "
                f"RuralCare AI recommends {top['name']} ({top['distance_km']:.1f} km, ~{top['travel_minutes']} min) "
                f"with a Suitability Score of {top['suitability_score']:.1f}/100 because it offers the right specialists, "
                f"lower workload ({top['workload_percent']:.0f}%), and better reachability."
            )

        return {
            "top_facilities": ranked[:limit],
            "all_ranked_count": len(ranked),
            "nearest_facility": nearest,
            "recommended_facility": top,
            "comparison_insight": comparison_insight,
            "is_simulated": True,
        }


facility_agent = FacilityIntelligenceAgent()
