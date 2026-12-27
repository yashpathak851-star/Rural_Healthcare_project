"""Geographic distance and rural travel time utilities for Ghaziabad District, Uttar Pradesh."""
from __future__ import annotations

import math
from typing import Tuple

# Ghaziabad District HQ map center (Uttar Pradesh, India)
GHAZIABAD_CENTER: Tuple[float, float] = (28.6692, 77.4538)

# Simulated rural & semi-urban area coordinates across Ghaziabad District, UP
DEFAULT_VILLAGE_COORDS: dict[str, Tuple[float, float]] = {
    "Muradnagar": (28.7740, 77.4980),
    "Modinagar": (28.8318, 77.5782),
    "Loni": (28.7515, 77.2910),
    "Dasna": (28.6780, 77.5230),
    "Bhojpur": (28.8185, 77.6150),
    "Masuri": (28.6845, 77.5890),
    "Duhai": (28.7320, 77.4820),
    "Niwari": (28.8680, 77.5390),
    "Ghaziabad": (28.6692, 77.4538),
}

DEFAULT_ORIGIN: Tuple[float, float] = (28.7740, 77.4980)  # Muradnagar rural cluster (demo origin)


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance in kilometers between two GPS coordinates."""
    r = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    a = math.sin(d_phi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(r * c, 2)


def get_village_coords(village: str | None) -> Tuple[float, float]:
    if not village:
        return DEFAULT_ORIGIN
    v_lower = village.strip().lower()
    for name, coords in DEFAULT_VILLAGE_COORDS.items():
        if name.lower() == v_lower or v_lower in name.lower():
            return coords
    return DEFAULT_ORIGIN


def estimate_rural_travel_minutes(distance_km: float, road_condition: str = "Paved", transport_mode: str = "Auto") -> int:
    """Estimate realistic rural road travel time (winding factor + road/mode speeds)."""
    winding_factor = 1.22
    effective_km = max(distance_km * winding_factor, 0.5)

    road_multiplier = {
        "Paved": 1.0,
        "Mixed": 1.25,
        "Gravel": 1.55,
        "Flood-Prone": 1.8,
    }.get(road_condition, 1.2)

    base_speed_kmh = {
        "Ambulance": 48.0,
        "Private Car": 42.0,
        "Shared Van": 32.0,
        "Auto": 26.0,
        "Motorbike": 34.0,
        "Tractor/Cart": 16.0,
        "On Foot": 4.5,
    }.get(transport_mode, 30.0)

    minutes = (effective_km / base_speed_kmh) * 60.0 * road_multiplier
    buffer_min = 6 if transport_mode in ("Ambulance", "Shared Van") else 3
    return max(3, int(round(minutes + buffer_min)))
