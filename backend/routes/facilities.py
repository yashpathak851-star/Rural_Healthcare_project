"""Facility endpoints (public read + admin create/update)."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from agents.facility_agent import facility_agent
from agents.transport_agent import transport_agent
from database import get_db
from models.db_models import Facility, User
from schemas.schemas import FacilityCreate, FacilityUpdate
from utils.security import require_roles

router = APIRouter(prefix="/api/facilities", tags=["Facilities"])


@router.get("")
def list_facilities(
    facility_type: Optional[str] = Query(default=None),
    operating_status: Optional[str] = Query(default=None),
    emergency_only: bool = Query(default=False),
    village: Optional[str] = Query(default="Muradnagar"),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    ranked = facility_agent.rank_facilities(
        db=db,
        required_services=["General OPD"],
        required_specialists=[],
        urgency_level="HIGH" if emergency_only else "MEDIUM",
        village=village,
        limit=50,
    )["top_facilities"]

    if facility_type:
        ranked = [f for f in ranked if f["facility_type"].lower() == facility_type.lower()]
    if operating_status:
        ranked = [f for f in ranked if f["operating_status"].upper() == operating_status.upper()]
    if emergency_only:
        ranked = [f for f in ranked if f["emergency_available"]]
    if search:
        s = search.lower()
        ranked = [
            f for f in ranked
            if s in f["name"].lower()
            or s in f["village"].lower()
            or any(s in srv.lower() for srv in f["services"])
            or any(s in sp.lower() for sp in f["specialists"])
        ]
    return ranked


@router.get("/{facility_id}")
def get_facility(
    facility_id: int,
    village: Optional[str] = Query(default="Muradnagar"),
    db: Session = Depends(get_db),
):
    fac = db.query(Facility).filter(Facility.id == facility_id).first()
    if not fac:
        raise HTTPException(status_code=404, detail="Facility not found.")
    reach = transport_agent.evaluate_reachability(fac, village=village)
    return {
        "id": fac.id,
        "name": fac.name,
        "facility_type": fac.facility_type,
        "village": fac.village,
        "district": fac.district,
        "address": fac.address,
        "latitude": fac.latitude,
        "longitude": fac.longitude,
        "services": fac.services,
        "specialists": fac.specialists,
        "doctors_available": fac.doctors_available,
        "total_beds": fac.total_beds,
        "occupied_beds": fac.occupied_beds,
        "workload_percent": fac.workload_percent,
        "emergency_available": fac.emergency_available,
        "ambulance_available": fac.ambulance_available,
        "operating_status": fac.operating_status,
        "transport_options": fac.transport_options,
        "road_condition": fac.road_condition,
        "avg_acceptance_minutes": fac.avg_acceptance_minutes,
        "acceptance_rate": fac.acceptance_rate,
        "phone_simulated": fac.phone_simulated,
        "is_simulated": True,
        "transport": reach,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_facility(
    payload: FacilityCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    fac = Facility(**payload.model_dump(), is_simulated=True)
    db.add(fac)
    db.commit()
    db.refresh(fac)
    return fac


@router.put("/{facility_id}")
def update_facility(
    facility_id: int,
    payload: FacilityUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin", "worker")),
):
    fac = db.query(Facility).filter(Facility.id == facility_id).first()
    if not fac:
        raise HTTPException(status_code=404, detail="Facility not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(fac, k, v)
    db.commit()
    db.refresh(fac)
    return fac
