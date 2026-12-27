"""Referral coordination endpoints."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from agents.referral_agent import referral_agent
from database import get_db
from models.db_models import Facility, Patient, Referral, User
from schemas.schemas import ReferralCreate, ReferralStatusUpdate
from utils.security import get_current_user, require_roles

router = APIRouter(prefix="/api/referrals", tags=["Referrals"])


def _serialize(r: Referral, db: Session) -> dict:
    patient = db.query(Patient).filter(Patient.id == r.patient_id).first()
    target = db.query(Facility).filter(Facility.id == r.target_facility_id).first()
    source = db.query(Facility).filter(Facility.id == r.source_facility_id).first() if r.source_facility_id else None
    alt = db.query(Facility).filter(Facility.id == r.alternative_facility_id).first() if r.alternative_facility_id else None
    return {
        "id": r.id,
        "referral_code": r.referral_code,
        "patient_id": r.patient_id,
        "patient_name": patient.full_name if patient else "Unknown",
        "patient_age": patient.age if patient else None,
        "patient_village": patient.village if patient else None,
        "assessment_id": r.assessment_id,
        "source_facility_id": r.source_facility_id,
        "source_facility_name": source.name if source else None,
        "target_facility_id": r.target_facility_id,
        "target_facility_name": target.name if target else "Unknown",
        "alternative_facility_id": r.alternative_facility_id,
        "alternative_facility_name": alt.name if alt else None,
        "reason": r.reason,
        "priority": r.priority,
        "risk_level": r.risk_level,
        "failure_risk": r.failure_risk,
        "failure_risk_score": r.failure_risk_score,
        "failure_risk_factors": r.failure_risk_factors or [],
        "failure_risk_explanation": r.failure_risk_explanation,
        "status": r.status,
        "status_history": r.status_history or [],
        "transport_mode": r.transport_mode,
        "estimated_travel_minutes": r.estimated_travel_minutes,
        "distance_km": r.distance_km,
        "emergency_alert": r.emergency_alert,
        "notes": r.notes,
        "is_demo": r.is_demo,
        "created_at": r.created_at.isoformat(),
        "updated_at": r.updated_at.isoformat(),
    }


@router.get("")
def list_referrals(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    priority: Optional[str] = Query(default=None),
    failure_risk: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Referral)
    if current_user.role == "patient":
        p = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if not p:
            return []
        q = q.filter(Referral.patient_id == p.id)
    if status_filter:
        q = q.filter(Referral.status == status_filter.upper())
    if priority:
        q = q.filter(Referral.priority == priority.upper())
    if failure_risk:
        q = q.filter(Referral.failure_risk == failure_risk.upper())
    rows = q.order_by(Referral.created_at.desc()).all()
    return [_serialize(r, db) for r in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_referral(
    payload: ReferralCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    patient = db.query(Patient).filter(Patient.id == payload.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")
    if current_user.role == "patient" and patient.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Patients can only create referrals for themselves.")

    target = db.query(Facility).filter(Facility.id == payload.target_facility_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Target facility not found.")

    ref, risk = referral_agent.create_referral(
        db=db,
        patient=patient,
        target_facility=target,
        reason=payload.reason,
        priority=payload.priority,
        risk_level=payload.risk_level,
        assessment_id=payload.assessment_id,
        source_facility_id=payload.source_facility_id,
        created_by_id=current_user.id,
        assigned_worker_id=payload.assigned_worker_id,
        transport_mode=payload.transport_mode,
        notes=payload.notes,
        client_draft_id=payload.client_draft_id,
    )
    db.commit()
    db.refresh(ref)
    out = _serialize(ref, db)
    out["risk_prediction"] = risk
    return out


@router.get("/{referral_id}")
def get_referral(
    referral_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ref = db.query(Referral).filter(Referral.id == referral_id).first()
    if not ref:
        raise HTTPException(status_code=404, detail="Referral not found.")
    if current_user.role == "patient":
        p = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if not p or ref.patient_id != p.id:
            raise HTTPException(status_code=403, detail="Access denied.")
    return _serialize(ref, db)


@router.put("/{referral_id}/status")
def update_referral_status(
    referral_id: int,
    payload: ReferralStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("worker", "admin")),
):
    ref = db.query(Referral).filter(Referral.id == referral_id).first()
    if not ref:
        raise HTTPException(status_code=404, detail="Referral not found.")
    try:
        referral_agent.update_status(
            db=db,
            referral=ref,
            new_status=payload.status,
            note=payload.notes,
            new_target_facility_id=payload.target_facility_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    db.commit()
    db.refresh(ref)
    return _serialize(ref, db)
