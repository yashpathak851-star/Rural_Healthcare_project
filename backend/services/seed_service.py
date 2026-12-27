"""Database seeding service for RuralCare AI Demo Mode — Ghaziabad District, Uttar Pradesh."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from config import settings
from models.db_models import (
    AgentLog,
    Assessment,
    Facility,
    FollowUp,
    HealthTrend,
    Patient,
    Referral,
    User,
)
from seed_data.demo_data import DEMO_FACILITIES, DEMO_PATIENTS, build_demo_health_trends
from utils.security import hash_password


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def seed_database(db: Session, force: bool = False) -> dict:
    """Populate realistic Ghaziabad District Demo Mode accounts, facilities, patients, referrals, follow-ups, logs, and trends."""
    if not force and db.query(Facility).count() > 0 and db.query(User).count() > 0:
        return {"seeded": False, "message": "Database already populated."}

    if force:
        db.query(AgentLog).delete()
        db.query(FollowUp).delete()
        db.query(Referral).delete()
        db.query(Assessment).delete()
        db.query(HealthTrend).delete()
        db.query(Patient).delete()
        db.query(Facility).delete()
        db.query(User).filter(User.is_demo.is_(True)).delete()
        db.commit()

    # 1. Users (configurable demo credentials from .env)
    demo_users = [
        ("Ramesh Kumar Sharma", settings.DEMO_PATIENT_EMAIL, settings.DEMO_PATIENT_PASSWORD, "patient", "Muradnagar", "en"),
        ("ANM Sunita Verma", settings.DEMO_WORKER_EMAIL, settings.DEMO_WORKER_PASSWORD, "worker", "Muradnagar", "hi"),
        ("Dr. Arvind Mehta (Admin)", settings.DEMO_ADMIN_EMAIL, settings.DEMO_ADMIN_PASSWORD, "admin", "Ghaziabad", "en"),
    ]
    user_map = {}
    for full_name, email, pw, role, village, lang in demo_users:
        existing = db.query(User).filter(User.email == email).first()
        if not existing:
            existing = User(
                full_name=full_name,
                email=email,
                password_hash=hash_password(pw),
                role=role,
                phone="+91-90000-DEMO",
                village=village,
                preferred_language=lang,
                is_active=True,
                is_demo=True,
            )
            db.add(existing)
            db.flush()
        user_map[role] = existing

    # 2. Facilities (14 realistic simulated Ghaziabad facilities)
    facilities = []
    for fdata in DEMO_FACILITIES:
        f = Facility(**fdata, is_simulated=True, last_updated_simulated=_now())
        db.add(f)
        facilities.append(f)
    db.flush()

    phc_muradnagar = facilities[0]
    district_hosp = facilities[1]
    modinagar_chc = facilities[2]
    govindpuram_trauma = facilities[4]
    niwari_mch = facilities[6]
    bhojpur_post = facilities[7]
    loni_chc = facilities[8]

    # 3. Patients
    patients = []
    for idx, pdata in enumerate(DEMO_PATIENTS):
        p = Patient(
            **pdata,
            user_id=user_map["patient"].id if idx == 0 else None,
            created_by_id=user_map["worker"].id,
            is_demo=True,
        )
        db.add(p)
        patients.append(p)
    db.flush()

    # 4. Assessments
    sample_assessments = [
        {
            "patient_id": patients[0].id,
            "age": 58,
            "gender": "Male",
            "symptoms": ["fever", "cough", "breathing difficulty"],
            "symptom_text": "High fever for 3 days, persistent cough and shortness of breath when walking.",
            "symptom_duration": "3 days",
            "severity": "severe",
            "temperature": 102.2,
            "pulse": 108,
            "spo2": 91.0,
            "blood_pressure_sys": 146,
            "blood_pressure_dia": 92,
            "urgency_level": "HIGH",
            "urgency_score": 78,
            "triage_explanation": "Elevated risk indicators: age 58 with fever (102.2°F), breathing difficulty, and reduced oxygen saturation (SpO2 91%). This is a triage prioritization, NOT a medical diagnosis.",
            "recommended_next_step": "Arrange prompt evaluation at a Ghaziabad facility with Pulmonologist, Oxygen Support, and Emergency readiness. Do not wait at a clinic lacking respiratory support.",
            "top_facility_id": district_hosp.id,
            "emergency_flagged": True,
            "recommended_facilities": [
                {"facility_id": district_hosp.id, "name": district_hosp.name, "suitability_score": 94.5, "distance_km": 12.4, "travel_minutes": 25},
                {"facility_id": modinagar_chc.id, "name": modinagar_chc.name, "suitability_score": 89.2, "distance_km": 10.4, "travel_minutes": 22},
                {"facility_id": facilities[11].id, "name": facilities[11].name, "suitability_score": 86.4, "distance_km": 13.3, "travel_minutes": 26},
            ],
            "agent_trace": [
                {"agent": "AI Orchestrator", "status": "COMPLETED", "summary": "Coordinated 4-stage assessment pipeline"},
                {"agent": "Triage Agent", "status": "COMPLETED", "summary": "Classified urgency HIGH (score 78)"},
                {"agent": "Facility Intelligence Agent", "status": "COMPLETED", "summary": "Ranked 14 Ghaziabad facilities; selected Ghaziabad District General Hospital (Demo) over closer Muradnagar PHC"},
                {"agent": "Transport & Reachability Agent", "status": "COMPLETED", "summary": "Verified ambulance & paved road reachability (~12.4 km, ~25 min simulated)"},
            ],
        },
        {
            "patient_id": patients[1].id,
            "age": 27,
            "gender": "Female",
            "symptoms": ["pregnancy checkup", "swelling", "headache"],
            "symptom_text": "32 weeks pregnant with mild ankle swelling and afternoon headache.",
            "symptom_duration": "2 days",
            "severity": "moderate",
            "temperature": 98.8,
            "pulse": 88,
            "spo2": 98.0,
            "blood_pressure_sys": 142,
            "blood_pressure_dia": 90,
            "urgency_level": "HIGH",
            "urgency_score": 71,
            "triage_explanation": "Pregnancy combined with elevated blood pressure reading (142/90 mmHg) and headache warrants timely maternal specialist review. Not a diagnosis.",
            "recommended_next_step": "Coordinate referral to a maternity-ready facility with Gynecologist and emergency backup.",
            "top_facility_id": niwari_mch.id,
            "emergency_flagged": False,
            "recommended_facilities": [],
            "agent_trace": [],
        },
        {
            "patient_id": patients[2].id,
            "age": 6,
            "gender": "Male",
            "symptoms": ["fever", "runny nose"],
            "symptom_text": "Mild fever since yesterday evening, eating well and active.",
            "symptom_duration": "1 day",
            "severity": "mild",
            "temperature": 100.1,
            "pulse": 96,
            "spo2": 99.0,
            "urgency_level": "LOW",
            "urgency_score": 28,
            "triage_explanation": "Mild pediatric fever without danger signs or low oxygen saturation. Monitor closely and seek care if symptoms worsen.",
            "recommended_next_step": "Routine pediatric/general OPD evaluation if fever persists beyond 48 hours.",
            "top_facility_id": niwari_mch.id,
            "emergency_flagged": False,
            "recommended_facilities": [],
            "agent_trace": [],
        },
        {
            "patient_id": patients[3].id,
            "age": 64,
            "gender": "Female",
            "symptoms": ["chest pain", "sweating", "dizziness"],
            "symptom_text": "Sudden chest tightness radiating to left shoulder with sweating.",
            "symptom_duration": "2 hours",
            "severity": "critical",
            "temperature": 98.2,
            "pulse": 118,
            "spo2": 90.0,
            "blood_pressure_sys": 168,
            "blood_pressure_dia": 102,
            "urgency_level": "EMERGENCY",
            "urgency_score": 95,
            "triage_explanation": "Critical warning signs: chest pain with sweating, dizziness, elevated pulse (118), BP (168/102), and SpO2 90%. Immediate emergency care required.",
            "recommended_next_step": "Immediately seek local emergency services and prepare simulated ambulance transfer to cardiac/emergency-ready facility.",
            "top_facility_id": govindpuram_trauma.id,
            "emergency_flagged": True,
            "recommended_facilities": [],
            "agent_trace": [],
        },
    ]
    assessments = []
    for adata in sample_assessments:
        a = Assessment(**adata, created_by_id=user_map["worker"].id, is_demo=True)
        db.add(a)
        assessments.append(a)
    db.flush()

    # 5. Referrals
    now = _now()
    sample_referrals = [
        {
            "referral_code": "RC-2026-1001",
            "patient_id": patients[0].id,
            "assessment_id": assessments[0].id,
            "source_facility_id": phc_muradnagar.id,
            "target_facility_id": district_hosp.id,
            "alternative_facility_id": modinagar_chc.id,
            "created_by_id": user_map["worker"].id,
            "assigned_worker_id": user_map["worker"].id,
            "reason": "Age 58, fever 102.2°F, cough, breathing difficulty, SpO2 91%. Muradnagar PHC lacks pulmonologist & oxygen ICU; routed to Ghaziabad District General Hospital (Demo).",
            "priority": "URGENT",
            "risk_level": "HIGH",
            "failure_risk": "LOW",
            "failure_risk_score": 21,
            "failure_risk_factors": [
                {"factor": "Specialist Match", "impact": "low", "note": "Pulmonologist on duty (simulated)"},
                {"factor": "Facility Workload", "impact": "low", "note": "47% occupied — healthy capacity"},
                {"factor": "Transport & Road", "impact": "low", "note": "Ambulance available on paved road (simulated)"},
            ],
            "failure_risk_explanation": "Low delay risk due to active emergency wing, paved NH-34 access, ambulance readiness, and 94% simulated acceptance rate.",
            "status": "ACCEPTED",
            "status_history": [
                {"status": "PENDING", "timestamp": (now - timedelta(hours=5)).isoformat(), "note": "Referral drafted by AI Orchestrator"},
                {"status": "SENT", "timestamp": (now - timedelta(hours=4, minutes=40)).isoformat(), "note": "Transmitted to Ghaziabad District General Hospital (Demo)"},
                {"status": "ACCEPTED", "timestamp": (now - timedelta(hours=4, minutes=20)).isoformat(), "note": "Accepted by simulated Respiratory Desk"},
            ],
            "transport_mode": "Ambulance",
            "estimated_travel_minutes": 25,
            "distance_km": 12.4,
            "emergency_alert": True,
            "notes": "Monitor SpO2 during transit (demo instruction).",
        },
        {
            "referral_code": "RC-2026-1002",
            "patient_id": patients[1].id,
            "assessment_id": assessments[1].id,
            "source_facility_id": phc_muradnagar.id,
            "target_facility_id": niwari_mch.id,
            "created_by_id": user_map["worker"].id,
            "assigned_worker_id": user_map["worker"].id,
            "reason": "32-week pregnancy with BP 142/90 and headache — maternal specialist review recommended.",
            "priority": "URGENT",
            "risk_level": "HIGH",
            "failure_risk": "LOW",
            "failure_risk_score": 24,
            "failure_risk_factors": [
                {"factor": "Specialist Match", "impact": "low", "note": "Gynecologist & Pediatrician available (simulated)"},
                {"factor": "Facility Workload", "impact": "low", "note": "54% workload"},
            ],
            "failure_risk_explanation": "Smooth referral expected with paved access and dedicated maternal unit.",
            "status": "IN TRANSIT",
            "status_history": [
                {"status": "PENDING", "timestamp": (now - timedelta(hours=3)).isoformat(), "note": "Created by ANM Sunita Verma"},
                {"status": "SENT", "timestamp": (now - timedelta(hours=2, minutes=45)).isoformat(), "note": "Sent to Niwari Maternal & Child Hospital (Demo)"},
                {"status": "ACCEPTED", "timestamp": (now - timedelta(hours=2, minutes=30)).isoformat(), "note": "Bed reserved (simulated)"},
                {"status": "IN TRANSIT", "timestamp": (now - timedelta(hours=1)).isoformat(), "note": "Ambulance departed Modinagar (simulated)"},
            ],
            "transport_mode": "Ambulance",
            "estimated_travel_minutes": 18,
            "distance_km": 5.6,
            "emergency_alert": False,
            "notes": "Family accompanying patient.",
        },
        {
            "referral_code": "RC-2026-1003",
            "patient_id": patients[3].id,
            "assessment_id": assessments[3].id,
            "source_facility_id": None,
            "target_facility_id": govindpuram_trauma.id,
            "alternative_facility_id": district_hosp.id,
            "created_by_id": user_map["worker"].id,
            "assigned_worker_id": user_map["worker"].id,
            "reason": "Emergency chest pain, sweating, SpO2 90%, BP 168/102. Urgent cardiac evaluation.",
            "priority": "EMERGENCY",
            "risk_level": "EMERGENCY",
            "failure_risk": "MEDIUM",
            "failure_risk_score": 40,
            "failure_risk_factors": [
                {"factor": "Distance", "impact": "low", "note": "Short corridor from Dasna to Govindpuram"},
                {"factor": "Workload", "impact": "low", "note": "55% occupancy"},
            ],
            "failure_risk_explanation": "Moderate coordination monitoring advised for emergency cardiac transfer (simulated).",
            "status": "ESCALATED",
            "status_history": [
                {"status": "PENDING", "timestamp": (now - timedelta(hours=1)).isoformat(), "note": "Emergency alert triggered"},
                {"status": "ESCALATED", "timestamp": (now - timedelta(minutes=45)).isoformat(), "note": "Emergency Response Agent escalated to worker dashboard"},
            ],
            "transport_mode": "Ambulance",
            "estimated_travel_minutes": 12,
            "distance_km": 2.6,
            "emergency_alert": True,
            "notes": "SIMULATED EMERGENCY CASE — not contacting real emergency services.",
        },
        {
            "referral_code": "RC-2026-1004",
            "patient_id": patients[6].id,
            "source_facility_id": bhojpur_post.id,
            "target_facility_id": phc_muradnagar.id,
            "alternative_facility_id": loni_chc.id,
            "created_by_id": user_map["worker"].id,
            "assigned_worker_id": user_map["worker"].id,
            "reason": "Uncontrolled joint pain and blood pressure follow-up from flood-prone Bhojpur sub-center.",
            "priority": "NORMAL",
            "risk_level": "MEDIUM",
            "failure_risk": "HIGH",
            "failure_risk_score": 76,
            "failure_risk_factors": [
                {"factor": "Facility Workload", "impact": "high", "note": "Target Muradnagar PHC at 88% capacity (BUSY)"},
                {"factor": "Specialist Availability", "impact": "high", "note": "No orthopedic/cardiac specialist"},
                {"factor": "Road Condition", "impact": "medium", "note": "Flood-prone departure road (simulated)"},
            ],
            "failure_risk_explanation": "HIGH failure/delay risk! Muradnagar PHC is heavily loaded and lacks needed specialists. Alternative suggested: Loni Community Health Centre (Demo).",
            "status": "SENT",
            "status_history": [
                {"status": "PENDING", "timestamp": (now - timedelta(days=1)).isoformat(), "note": "Draft created"},
                {"status": "SENT", "timestamp": (now - timedelta(hours=18)).isoformat(), "note": "Awaiting response — risk flagged HIGH"},
            ],
            "transport_mode": "Auto",
            "estimated_travel_minutes": 34,
            "distance_km": 9.4,
            "emergency_alert": False,
            "notes": "Consider switching to Modinagar CHC or Loni CHC (Demo).",
        },
        {
            "referral_code": "RC-2026-1005",
            "patient_id": patients[4].id,
            "source_facility_id": None,
            "target_facility_id": modinagar_chc.id,
            "created_by_id": user_map["worker"].id,
            "assigned_worker_id": user_map["worker"].id,
            "reason": "Recurring wheezing episode in known asthma patient.",
            "priority": "NORMAL",
            "risk_level": "MEDIUM",
            "failure_risk": "LOW",
            "failure_risk_score": 19,
            "failure_risk_factors": [],
            "failure_risk_explanation": "Good pulmonology access and ambulance backup (simulated).",
            "status": "COMPLETED",
            "status_history": [
                {"status": "PENDING", "timestamp": (now - timedelta(days=5)).isoformat(), "note": "Created"},
                {"status": "ACCEPTED", "timestamp": (now - timedelta(days=5)).isoformat(), "note": "Accepted"},
                {"status": "IN TREATMENT", "timestamp": (now - timedelta(days=4)).isoformat(), "note": "Reviewed by specialist"},
                {"status": "COMPLETED", "timestamp": (now - timedelta(days=3)).isoformat(), "note": "Stabilized and discharged for follow-up"},
            ],
            "transport_mode": "Shared Van",
            "estimated_travel_minutes": 29,
            "distance_km": 29.3,
            "emergency_alert": False,
            "notes": "Completed cleanly.",
        },
        {
            "referral_code": "RC-2026-1006",
            "patient_id": patients[5].id,
            "source_facility_id": None,
            "target_facility_id": facilities[13].id,
            "created_by_id": user_map["worker"].id,
            "assigned_worker_id": user_map["worker"].id,
            "reason": "Chronic migraine evaluation and teleconsultation scheduling.",
            "priority": "ROUTINE",
            "risk_level": "LOW",
            "failure_risk": "LOW",
            "failure_risk_score": 14,
            "failure_risk_factors": [],
            "failure_risk_explanation": "Low workload facility with 95% simulated acceptance rate.",
            "status": "IN TREATMENT",
            "status_history": [
                {"status": "PENDING", "timestamp": (now - timedelta(days=2)).isoformat(), "note": "Created"},
                {"status": "ACCEPTED", "timestamp": (now - timedelta(days=1)).isoformat(), "note": "Accepted"},
                {"status": "IN TREATMENT", "timestamp": (now - timedelta(hours=6)).isoformat(), "note": "Teleconsult active"},
            ],
            "transport_mode": "Auto",
            "estimated_travel_minutes": 24,
            "distance_km": 11.9,
            "emergency_alert": False,
            "notes": "Routine follow-up scheduled.",
        },
    ]
    referrals = []
    for rdata in sample_referrals:
        r = Referral(**rdata, is_demo=True)
        db.add(r)
        referrals.append(r)
    db.flush()

    # 6. Follow-ups
    followups = [
        FollowUp(
            patient_id=patients[0].id,
            referral_id=referrals[0].id,
            created_by_id=user_map["worker"].id,
            due_date=now + timedelta(days=2),
            reminder_sent=True,
            status="SCHEDULED",
            notes="Recheck temperature, breathing comfort, and SpO2 after hospital review.",
            previous_notes=[{"date": (now - timedelta(days=1)).strftime("%Y-%m-%d"), "note": "Initial referral created and accepted."}],
            reassessment_needed=True,
            is_demo=True,
        ),
        FollowUp(
            patient_id=patients[1].id,
            referral_id=referrals[1].id,
            created_by_id=user_map["worker"].id,
            due_date=now + timedelta(days=1),
            reminder_sent=False,
            status="SCHEDULED",
            notes="Maternal BP check and swelling monitoring.",
            previous_notes=[],
            reassessment_needed=True,
            is_demo=True,
        ),
        FollowUp(
            patient_id=patients[4].id,
            referral_id=referrals[4].id,
            created_by_id=user_map["worker"].id,
            due_date=now - timedelta(days=1),
            reminder_sent=True,
            status="COMPLETED",
            notes="Follow-up visit completed; breathing stable.",
            previous_notes=[{"date": (now - timedelta(days=3)).strftime("%Y-%m-%d"), "note": "Discharged from Modinagar CHC (Demo)."}],
            outcome="Patient recovered well; continue regular checkups.",
            is_demo=True,
        ),
        FollowUp(
            patient_id=patients[6].id,
            referral_id=referrals[3].id,
            created_by_id=user_map["worker"].id,
            due_date=now,
            reminder_sent=True,
            status="ESCALATED",
            notes="High referral delay risk detected; healthcare worker asked to confirm alternate Ghaziabad facility.",
            previous_notes=[],
            reassessment_needed=True,
            symptoms_worsened=False,
            is_demo=True,
        ),
    ]
    db.add_all(followups)

    # 7. Health Trends
    for t in build_demo_health_trends():
        db.add(HealthTrend(**t))

    # 8. Seed initial Agent Logs for Ghaziabad Demo Mode
    seed_logs = [
        ("AI Orchestrator Agent", "pipeline_run", "COMPLETED", "Coordinated 4-agent workflow for Ramesh Kumar Sharma (Age 58, Muradnagar, Ghaziabad)", patients[0].id, referrals[0].id, 142, False),
        ("Language & Localization Agent", "translate_ui", "COMPLETED", "Loaded 10 Indian language packs (en, hi, hinglish, bn, mr, ta, te, gu, kn, pa)", None, None, 28, False),
        ("AI Chat & Voice Assistant Agent", "assistant_ready", "SIMULATED", "Demo Mode conversational assistant initialized with Web Speech API support", None, None, 19, True),
        ("Triage Agent", "assess_urgency", "COMPLETED", "Evaluated fever + cough + breathing difficulty → HIGH urgency (no diagnosis)", patients[0].id, None, 64, False),
        ("Facility Intelligence Agent", "rank_facilities", "COMPLETED", "Ranked Ghaziabad District General Hospital (12.4 km) above Muradnagar Rural PHC (3.4 km, busy)", patients[0].id, None, 81, False),
        ("Transport & Reachability Agent", "check_reachability", "COMPLETED", "Verified NH-34 paved corridor & simulated ambulance (~25 min) for RC-2026-1001", patients[0].id, referrals[0].id, 47, True),
        ("Referral Coordination Agent", "update_status", "COMPLETED", "Referral RC-2026-1001 transitioned PENDING → SENT → ACCEPTED", patients[0].id, referrals[0].id, 39, False),
        ("Referral Failure Prediction Agent", "predict_risk", "WARNING", "Flagged HIGH delay risk (76/100) for RC-2026-1004; suggested Loni CHC (Demo)", patients[6].id, referrals[3].id, 55, False),
        ("Emergency Response Agent", "emergency_alert", "WARNING", "Escalated simulated emergency RC-2026-1003 to worker dashboard (no real EMS call)", patients[3].id, referrals[2].id, 44, True),
        ("Follow-up Agent", "schedule_followup", "COMPLETED", "Scheduled 48-hour respiratory reassessment follow-up for Ramesh Kumar Sharma", patients[0].id, referrals[0].id, 31, False),
        ("Offline & Sync Agent", "monitor_queue", "SIMULATED", "Prototype localStorage offline queue ready for Ghaziabad rural areas", None, None, 22, True),
        ("Health Analytics Agent", "compute_trends", "COMPLETED", "Computed village-wise case volumes across Muradnagar, Modinagar, Loni, Dasna & Bhojpur", None, None, 96, False),
    ]
    for idx, (agent_name, action, status, summary, pid, rid, dur, is_sim) in enumerate(seed_logs):
        db.add(AgentLog(
            agent_name=agent_name,
            action=action,
            status=status,
            task_summary=summary,
            patient_id=pid,
            referral_id=rid,
            duration_ms=dur,
            is_simulated=is_sim,
            details={"source": "seed_demo_ghaziabad", "index": idx + 1},
            created_at=now - timedelta(minutes=(len(seed_logs) - idx) * 8),
        ))

    db.commit()
    return {
        "seeded": True,
        "region": "Ghaziabad, Uttar Pradesh",
        "users": len(demo_users),
        "facilities": len(facilities),
        "patients": len(patients),
        "assessments": len(assessments),
        "referrals": len(referrals),
        "followups": len(followups),
    }
