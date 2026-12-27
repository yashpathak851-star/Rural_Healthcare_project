"""Assessment endpoints connected to the real Orchestrator multi-agent pipeline."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from agents.orchestrator import orchestrator_agent
from database import get_db
from models.db_models import Assessment, Patient, User
from schemas.schemas import AssessmentInput
from utils.security import get_current_user, get_optional_user

router = APIRouter(prefix="/api/assessments", tags=["Assessments"])


@router.post("")
def create_assessment(
    payload: AssessmentInput,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    data = payload.model_dump()
    if not data.get("patient_id") and current_user and current_user.role == "patient":
        p = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if p:
            data["patient_id"] = p.id
            data["village"] = data.get("village") or p.village
    result = orchestrator_agent.run_assessment_pipeline(
        db=db,
        payload=data,
        user_id=current_user.id if current_user else None,
    )
    return result


@router.get("")
def list_assessments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Assessment)
    if current_user.role == "patient":
        p = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if not p:
            return []
        q = q.filter(Assessment.patient_id == p.id)
    rows = q.order_by(Assessment.created_at.desc()).limit(50).all()
    return [
        {
            "id": a.id,
            "patient_id": a.patient_id,
            "urgency_level": a.urgency_level,
            "urgency_score": a.urgency_score,
            "symptoms": a.symptoms,
            "severity": a.severity,
            "temperature": a.temperature,
            "pulse": a.pulse,
            "spo2": a.spo2,
            "blood_pressure_sys": a.blood_pressure_sys,
            "blood_pressure_dia": a.blood_pressure_dia,
            "triage_explanation": a.triage_explanation,
            "recommended_next_step": a.recommended_next_step,
            "recommended_facilities": a.recommended_facilities,
            "emergency_flagged": a.emergency_flagged,
            "created_at": a.created_at.isoformat(),
        }
        for a in rows
    ]


@router.get("/{patient_id}")
def get_patient_assessments(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")
    if current_user.role == "patient" and patient.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")

    rows = (
        db.query(Assessment)
        .filter(Assessment.patient_id == patient_id)
        .order_by(Assessment.created_at.desc())
        .all()
    )
    return [
        {
            "id": a.id,
            "patient_id": a.patient_id,
            "age": a.age,
            "gender": a.gender,
            "symptoms": a.symptoms,
            "symptom_text": a.symptom_text,
            "symptom_duration": a.symptom_duration,
            "severity": a.severity,
            "temperature": a.temperature,
            "pulse": a.pulse,
            "spo2": a.spo2,
            "blood_pressure_sys": a.blood_pressure_sys,
            "blood_pressure_dia": a.blood_pressure_dia,
            "urgency_level": a.urgency_level,
            "urgency_score": a.urgency_score,
            "triage_explanation": a.triage_explanation,
            "recommended_next_step": a.recommended_next_step,
            "recommended_facilities": a.recommended_facilities,
            "emergency_flagged": a.emergency_flagged,
            "agent_trace": a.agent_trace,
            "created_at": a.created_at.isoformat(),
        }
        for a in rows
    ]
