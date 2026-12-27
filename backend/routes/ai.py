"""AI Multi-Agent REST API endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from agents.chat_voice_agent import chat_voice_agent
from agents.facility_agent import facility_agent
from agents.followup_agent import followup_agent
from agents.orchestrator import orchestrator_agent
from agents.referral_agent import referral_agent
from agents.referral_risk_agent import referral_risk_agent
from agents.triage_agent import triage_agent
from database import get_db
from models.db_models import Facility, Patient, User
from schemas.schemas import (
    AssessmentInput,
    ChatRequest,
    FacilityRecommendRequest,
    FollowUpCreate,
    ReferralCreate,
    ReferralRiskRequest,
)
from utils.logger import log_agent_action
from utils.security import get_optional_user

router = APIRouter(prefix="/api/ai", tags=["AI Multi-Agent System"])


@router.post("/assess")
def ai_assess(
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
    return orchestrator_agent.run_assessment_pipeline(
        db=db,
        payload=data,
        user_id=current_user.id if current_user else None,
    )


@router.post("/chat")
async def ai_chat(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    patient_id = payload.patient_id
    if not patient_id and current_user and current_user.role == "patient":
        p = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if p:
            patient_id = p.id
    res = await chat_voice_agent.reply(
        db=db,
        message=payload.message,
        language=payload.language,
        current_page=payload.current_page or "/",
        patient_id=patient_id,
        context=payload.context,
    )
    db.commit()
    return res


@router.post("/triage")
def ai_triage(payload: AssessmentInput, db: Session = Depends(get_db)):
    res = triage_agent.assess(
        age=payload.age,
        symptoms=payload.symptoms,
        symptom_text=payload.symptom_text or "",
        symptom_duration=payload.symptom_duration,
        severity=payload.severity,
        temperature=payload.temperature,
        pulse=payload.pulse,
        spo2=payload.spo2,
        blood_pressure_sys=payload.blood_pressure_sys,
        blood_pressure_dia=payload.blood_pressure_dia,
        language=payload.language,
    )
    log_agent_action(
        db=db,
        agent_name=triage_agent.AGENT_NAME,
        action="standalone_triage",
        status="WARNING" if res["urgency_level"] in ("HIGH", "EMERGENCY") else "COMPLETED",
        task_summary=f"Triage → {res['urgency_level']} (score {res['urgency_score']}/100)",
        duration_ms=19,
        commit=True,
    )
    return res


@router.post("/facilities")
def ai_facilities(payload: FacilityRecommendRequest, db: Session = Depends(get_db)):
    triage_hint = triage_agent.assess(age=35, symptoms=payload.symptoms, severity="moderate")
    res = facility_agent.rank_facilities(
        db=db,
        required_services=triage_hint["required_services"],
        required_specialists=triage_hint["required_specialists"],
        urgency_level=payload.urgency_level,
        village=payload.village,
        origin_lat=payload.latitude,
        origin_lon=payload.longitude,
        limit=payload.limit,
    )
    log_agent_action(
        db=db,
        agent_name=facility_agent.AGENT_NAME,
        action="recommend_facilities",
        status="COMPLETED",
        task_summary=f"Recommended top {len(res['top_facilities'])} facilities from {payload.village}",
        duration_ms=34,
        commit=True,
    )
    return res


@router.post("/referral")
def ai_referral(
    payload: ReferralCreate,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    patient = db.query(Patient).filter(Patient.id == payload.patient_id).first()
    target = db.query(Facility).filter(Facility.id == payload.target_facility_id).first()
    if not patient or not target:
        raise HTTPException(status_code=404, detail="Patient or target facility not found.")
    ref, risk = referral_agent.create_referral(
        db=db,
        patient=patient,
        target_facility=target,
        reason=payload.reason,
        priority=payload.priority,
        risk_level=payload.risk_level,
        assessment_id=payload.assessment_id,
        source_facility_id=payload.source_facility_id,
        created_by_id=current_user.id if current_user else None,
        transport_mode=payload.transport_mode,
        notes=payload.notes,
    )
    db.commit()
    db.refresh(ref)
    return {
        "referral_id": ref.id,
        "referral_code": ref.referral_code,
        "status": ref.status,
        "failure_risk": risk,
    }


@router.post("/referral-risk")
def ai_referral_risk(payload: ReferralRiskRequest, db: Session = Depends(get_db)):
    target = db.query(Facility).filter(Facility.id == payload.target_facility_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Target facility not found.")
    res = referral_risk_agent.predict(
        db=db,
        target_facility=target,
        urgency_level=payload.urgency_level,
        village=payload.village,
        origin_lat=payload.latitude,
        origin_lon=payload.longitude,
        acceptance_status=payload.acceptance_status,
        transport_mode=payload.transport_mode,
    )
    log_agent_action(
        db=db,
        agent_name=referral_risk_agent.AGENT_NAME,
        action="predict_risk",
        status="WARNING" if res["failure_risk"] == "HIGH" else "COMPLETED",
        task_summary=f"Predicted {res['failure_risk']} risk ({res['failure_risk_score']}/100) for {target.name}",
        duration_ms=27,
        commit=True,
    )
    return res


@router.post("/followup")
def ai_followup(
    payload: FollowUpCreate,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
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
        created_by_id=current_user.id if current_user else None,
        reassessment_needed=payload.reassessment_needed,
    )
    db.commit()
    db.refresh(fu)
    return {
        "followup_id": fu.id,
        "patient_id": fu.patient_id,
        "due_date": fu.due_date.isoformat(),
        "status": fu.status,
        "notes": fu.notes,
    }


@router.post("/demo-workflow")
def run_demo_workflow(
    language: str = Query(default="en"),
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    return orchestrator_agent.run_one_click_demo_workflow(
        db=db,
        user_id=current_user.id if current_user else None,
        language=language,
    )


@router.get("/agents")
def get_agents_status(db: Session = Depends(get_db)):
    return orchestrator_agent.get_agent_command_center_status(db)
