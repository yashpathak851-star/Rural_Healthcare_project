"""Patient CRUD endpoints."""
from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from database import get_db
from models.db_models import Assessment, FollowUp, Patient, Referral, User
from schemas.schemas import PatientCreate, PatientOut, PatientUpdate
from utils.geo import get_village_coords
from utils.security import get_current_user, require_roles

router = APIRouter(prefix="/api/patients", tags=["Patients"])


@router.get("", response_model=List[PatientOut])
def list_patients(
    search: Optional[str] = Query(default=None),
    village: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Patient)
    if current_user.role == "patient":
        q = q.filter(Patient.user_id == current_user.id)
    if village:
        q = q.filter(Patient.village.ilike(f"%{village}%"))
    if search:
        q = q.filter(Patient.full_name.ilike(f"%{search}%"))
    return q.order_by(Patient.updated_at.desc()).all()


@router.post("", response_model=PatientOut, status_code=status.HTTP_201_CREATED)
def create_patient(
    payload: PatientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("worker", "admin", "patient")),
):
    lat, lon = get_village_coords(payload.village)
    patient = Patient(
        user_id=current_user.id if current_user.role == "patient" else None,
        created_by_id=current_user.id,
        full_name=payload.full_name.strip(),
        age=payload.age,
        gender=payload.gender,
        village=payload.village.strip(),
        phone=payload.phone,
        preferred_language=payload.preferred_language,
        latitude=payload.latitude if payload.latitude is not None else lat,
        longitude=payload.longitude if payload.longitude is not None else lon,
        blood_group=payload.blood_group,
        allergies=payload.allergies,
        chronic_conditions=payload.chronic_conditions,
        emergency_contact=payload.emergency_contact,
        client_draft_id=payload.client_draft_id,
        is_demo=False,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


@router.get("/{patient_id}")
def get_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")
    if current_user.role == "patient" and patient.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied to another patient's record.")

    assessments = (
        db.query(Assessment)
        .filter(Assessment.patient_id == patient_id)
        .order_by(Assessment.created_at.desc())
        .all()
    )
    referrals = (
        db.query(Referral)
        .filter(Referral.patient_id == patient_id)
        .order_by(Referral.created_at.desc())
        .all()
    )
    followups = (
        db.query(FollowUp)
        .filter(FollowUp.patient_id == patient_id)
        .order_by(FollowUp.due_date.asc())
        .all()
    )
    return {
        "patient": PatientOut.model_validate(patient),
        "assessments": [
            {
                "id": a.id,
                "urgency_level": a.urgency_level,
                "urgency_score": a.urgency_score,
                "symptoms": a.symptoms,
                "symptom_text": a.symptom_text,
                "symptom_duration": a.symptom_duration,
                "severity": a.severity,
                "temperature": a.temperature,
                "pulse": a.pulse,
                "spo2": a.spo2,
                "blood_pressure_sys": a.blood_pressure_sys,
                "blood_pressure_dia": a.blood_pressure_dia,
                "triage_explanation": a.triage_explanation,
                "recommended_next_step": a.recommended_next_step,
                "recommended_facilities": a.recommended_facilities,
                "created_at": a.created_at.isoformat(),
            }
            for a in assessments
        ],
        "referrals": [
            {
                "id": r.id,
                "referral_code": r.referral_code,
                "target_facility_id": r.target_facility_id,
                "status": r.status,
                "priority": r.priority,
                "risk_level": r.risk_level,
                "failure_risk": r.failure_risk,
                "reason": r.reason,
                "created_at": r.created_at.isoformat(),
            }
            for r in referrals
        ],
        "followups": [
            {
                "id": f.id,
                "due_date": f.due_date.isoformat(),
                "status": f.status,
                "notes": f.notes,
                "reassessment_needed": f.reassessment_needed,
                "symptoms_worsened": f.symptoms_worsened,
            }
            for f in followups
        ],
    }


@router.put("/{patient_id}", response_model=PatientOut)
def update_patient(
    patient_id: int,
    payload: PatientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")
    if current_user.role == "patient" and patient.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")

    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(patient, k, v)
    if "village" in data:
        lat, lon = get_village_coords(data["village"])
        patient.latitude, patient.longitude = lat, lon

    db.commit()
    db.refresh(patient)
    return patient
