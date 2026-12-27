"""Transport & Reachability Agent.

Computes real Haversine distance, realistic rural road travel time (factoring road
condition and available transport modes), ambulance readiness, and reachability score.
All transport and road conditions in Demo Mode are clearly marked as SIMULATED.
"""
from __future__ import annotations

from typing import List, Optional, Tuple

from utils.geo import estimate_rural_travel_minutes, get_village_coords, haversine_km


class TransportAgent:
    AGENT_NAME = "Transport & Reachability Agent"

    def evaluate_reachability(
        self,
        facility,
        origin_lat: Optional[float] = None,
        origin_lon: Optional[float] = None,
        village: Optional[str] = None,
        urgency_level: str = "MEDIUM",
    ) -> dict:
        if origin_lat is None or origin_lon is None:
            origin_lat, origin_lon = get_village_coords(village)

        dist_km = haversine_km(origin_lat, origin_lon, facility.latitude, facility.longitude)
        options: List[str] = list(facility.transport_options or ["Auto"])
        road = facility.road_condition or "Paved"

        # Choose best transport option based on urgency and availability
        if urgency_level in ("HIGH", "EMERGENCY") and facility.ambulance_available and "Ambulance" in options:
            best_mode = "Ambulance"
        elif "Ambulance" in options and urgency_level == "EMERGENCY":
            best_mode = "Ambulance"
        elif "Private Car" in options:
            best_mode = "Private Car"
        elif "Shared Van" in options:
            best_mode = "Shared Van"
        elif "Auto" in options:
            best_mode = "Auto"
        else:
            best_mode = options[0] if options else "Auto"

        travel_min = estimate_rural_travel_minutes(dist_km, road, best_mode)

        # Realistic rural accessibility scoring (0-100)
        score = 100.0
        notes = []

        if dist_km > 25:
            score -= 35
            notes.append("Long distance for rural transit (>25 km).")
        elif dist_km > 18:
            score -= 22
            notes.append("Moderate-to-long distance (18–25 km).")
        elif dist_km > 10:
            score -= 10
            notes.append(f"Manageable regional distance ({dist_km:.1f} km).")
        else:
            score -= max(0, dist_km * 0.7)
            notes.append(f"Nearby location ({dist_km:.1f} km).")

        road_penalty = {"Paved": 0, "Mixed": 12, "Gravel": 24, "Flood-Prone": 34}.get(road, 12)
        score -= road_penalty
        if road != "Paved":
            notes.append(f"Road condition is {road} (simulated) — travel may take longer in rain or at night.")
        else:
            notes.append("Paved road access (simulated).")

        if facility.ambulance_available:
            score += 8
            notes.append("Simulated ambulance dispatch available.")
        elif urgency_level in ("HIGH", "EMERGENCY"):
            score -= 18
            notes.append("No dedicated ambulance listed for urgent case.")

        if facility.operating_status == "CLOSED":
            score = 0.0
            notes = ["Facility currently marked CLOSED / under maintenance (simulated)."]

        score = round(max(0.0, min(100.0, score)), 1)

        if score >= 78:
            status = "HIGHLY REACHABLE"
        elif score >= 55:
            status = "REACHABLE"
        elif score > 0:
            status = "DIFFICULT ACCESS"
        else:
            status = "UNAVAILABLE"

        return {
            "distance_km": dist_km,
            "estimated_travel_minutes": travel_min,
            "recommended_transport": best_mode,
            "transport_options": options,
            "ambulance_available": bool(facility.ambulance_available),
            "road_condition": road,
            "reachability_score": score,
            "reachability_status": status,
            "reachability_notes": notes,
            "is_simulated": True,
        }


transport_agent = TransportAgent()
