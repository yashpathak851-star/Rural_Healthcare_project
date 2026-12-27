"""Follow-up endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from agents.followup_agent import followup_agent
from database import get_db
from models.db_models import FollowUp, Patient, User
from schemas.schemas import FollowUpCreate, FollowUpUpdate
from utils.security import get_current_user

router = APIRouter(prefix="/api/followups", tags=["Follow-ups"])


def _serialize(f: FollowUp, db: Session) -> dict:
    p = db.query(Patient).filter(Patient.id == f.patient_id).first()
    return {
        "id": f.id,
        "patient_id": f.patient_id,
        "patient_name": p.full_name if p else "Unknown",
        "patient_village": p.village if p else None,
        "referral_id": f.referral_id,
        "due_date": f.due_date.isoformat(),
        "reminder_sent": f.reminder_sent,
        "status": f.status,
        "notes": f.notes,
        "previous_notes": f.previous_notes or [],
        "reassessment_needed": f.reassessment_needed,
        "symptoms_worsened": f.symptoms_worsened,
        "outcome": f.outcome,
        "is_demo": f.is_demo,
        "created_at": f.created_at.isoformat(),
        "updated_at": f.updated_at.isoformat(),
    }


@router.get("")
def list_followups(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(FollowUp)
    if current_user.role == "patient":
        p = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if not p:
            return []
        q = q.filter(FollowUp.patient_id == p.id)
    rows = q.order_by(FollowUp.due_date.asc()).all()
    return [_serialize(f, db) for f in rows]


@router.get("/{patient_id}")
def get_patient_followups(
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
        db.query(FollowUp)
        .filter(FollowUp.patient_id == patient_id)
        .order_by(FollowUp.due_date.asc())
        .all()
    )
    return [_serialize(f, db) for f in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_followup(
    payload: FollowUpCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    patient = db.query(Patient).filter(Patient.id == payload.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")
    fu = followup_agent.create_followup(
        db=db,
        patient_id=payload.patient_id,
        referral_id=payload.referral_id,
        days_from_now=payload.days_from_now,
        due_date=payload.due_date,
        notes=payload.notes,
        created_by_id=current_user.id,
        reassessment_needed=payload.reassessment_needed,
    )
    db.commit()
    db.refresh(fu)
    return _serialize(fu, db)


@router.put("/{followup_id}")
def update_followup(
    followup_id: int,
    payload: FollowUpUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    fu = db.query(FollowUp).filter(FollowUp.id == followup_id).first()
    if not fu:
        raise HTTPException(status_code=404, detail="Follow-up not found.")
    followup_agent.update_followup(db, fu, payload.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(fu)
    return _serialize(fu, db)
