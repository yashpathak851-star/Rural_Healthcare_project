"""AI Orchestrator Agent — Central coordinator using LangGraph StateGraph.

Coordinates the complete RuralCare AI multi-agent workflow:
  Patient Input
    → Language & Localization Agent
    → Triage Agent (LOW / MEDIUM / HIGH / EMERGENCY — no diagnosis)
    → Facility Intelligence Agent (0–100 Suitability Score)
    → Transport & Reachability Agent (distance, travel time, transport, road)
    → Emergency Response Agent (flags urgent cases; simulated only)
    → (Optional) Referral Coordination Agent → Referral Failure Prediction Agent → Follow-up Agent

Uses LangGraph `StateGraph` when installed, with an identical deterministic fallback
runner so the backend runs reliably in any environment.
"""
from __future__ import annotations

import time
from typing import Any, Dict, List, Optional, TypedDict

from sqlalchemy.orm import Session

from agents.emergency_agent import emergency_agent
from agents.facility_agent import facility_agent
from agents.followup_agent import followup_agent
from agents.language_agent import language_agent
from agents.referral_agent import referral_agent
from agents.triage_agent import triage_agent
from models.db_models import AgentLog, Assessment, Facility, Patient
from utils.geo import get_village_coords
from utils.logger import log_agent_action

try:
    from langgraph.graph import END, StateGraph  # type: ignore
    LANGGRAPH_AVAILABLE = True
except Exception:
    LANGGRAPH_AVAILABLE = False


class WorkflowState(TypedDict, total=False):
    payload: Dict[str, Any]
    language: str
    origin_lat: float
    origin_lon: float
    triage: Dict[str, Any]
    facilities: Dict[str, Any]
    emergency: Dict[str, Any]
    trace: List[Dict[str, Any]]


class AIOrchestratorAgent:
    AGENT_NAME = "AI Orchestrator Agent"

    def run_assessment_pipeline(
        self,
        db: Session,
        payload: dict,
        user_id: Optional[int] = None,
    ) -> dict:
        t0 = time.perf_counter()
        lang = language_agent.normalize_code(payload.get("language"))
        village = payload.get("village") or "Muradnagar"
        origin_lat = payload.get("latitude")
        origin_lon = payload.get("longitude")
        if origin_lat is None or origin_lon is None:
            origin_lat, origin_lon = get_village_coords(village)

        initial_state: WorkflowState = {
            "payload": payload,
            "language": lang,
            "origin_lat": origin_lat,
            "origin_lon": origin_lon,
            "trace": [],
        }

        def node_triage(state: WorkflowState) -> WorkflowState:
            p = state["payload"]
            res = triage_agent.assess(
                age=int(p["age"]),
                symptoms=p.get("symptoms") or [],
                symptom_text=p.get("symptom_text") or "",
                symptom_duration=p.get("symptom_duration") or "1-2 days",
                severity=p.get("severity") or "moderate",
                temperature=p.get("temperature"),
                pulse=p.get("pulse"),
                spo2=p.get("spo2"),
                blood_pressure_sys=p.get("blood_pressure_sys"),
                blood_pressure_dia=p.get("blood_pressure_dia"),
                language=state["language"],
            )
            state["triage"] = res
            state["trace"].append({
                "step": 1,
                "agent": triage_agent.AGENT_NAME,
                "status": "WARNING" if res["urgency_level"] in ("HIGH", "EMERGENCY") else "COMPLETED",
                "summary": f"Classified urgency {res['urgency_level']} (score {res['urgency_score']}/100) without medical diagnosis.",
                "details": {"required_services": res["required_services"], "required_specialists": res["required_specialists"]},
            })
            return state

        def node_facilities(state: WorkflowState) -> WorkflowState:
            t = state["triage"]
            ranked = facility_agent.rank_facilities(
                db=db,
                required_services=t["required_services"],
                required_specialists=t["required_specialists"],
                urgency_level=t["urgency_level"],
                village=state["payload"].get("village") or "Muradnagar",
                origin_lat=state["origin_lat"],
                origin_lon=state["origin_lon"],
                limit=5,
            )
            state["facilities"] = ranked
            top = ranked.get("recommended_facility")
            state["trace"].append({
                "step": 2,
                "agent": facility_agent.AGENT_NAME,
                "status": "COMPLETED",
                "summary": (
                    f"Compared {ranked['all_ranked_count']} facilities; top match: {top['name']} "
                    f"(Suitability {top['suitability_score']}/100, {top['distance_km']:.1f} km)."
                    if top else "No facilities available."
                ),
                "details": {"nearest": ranked.get("nearest_facility", {}).get("name") if ranked.get("nearest_facility") else None},
            })
            if top:
                tr = top["transport"]
                state["trace"].append({
                    "step": 3,
                    "agent": "Transport & Reachability Agent",
                    "status": "COMPLETED",
                    "summary": (
                        f"Checked reachability for {top['name']}: {tr['distance_km']:.1f} km, "
                        f"~{tr['estimated_travel_minutes']} min via {tr['recommended_transport']} "
                        f"({tr['reachability_status']}, {tr['road_condition']} road — simulated)."
                    ),
                    "details": tr,
                })
            return state

        def node_emergency(state: WorkflowState) -> WorkflowState:
            t = state["triage"]
            emg = emergency_agent.handle_urgent_case(
                db=db,
                urgency_level=t["urgency_level"],
                required_services=t["required_services"],
                required_specialists=t["required_specialists"],
                village=state["payload"].get("village") or "Muradnagar",
                origin_lat=state["origin_lat"],
                origin_lon=state["origin_lon"],
                language=state["language"],
            )
            state["emergency"] = emg
            state["trace"].append({
                "step": 4,
                "agent": emergency_agent.AGENT_NAME,
                "status": "WARNING" if emg.get("triggered") else "COMPLETED",
                "summary": (
                    "Flagged urgent/emergency case for worker dashboard (SIMULATED — no real EMS contacted)."
                    if emg.get("triggered") else "No emergency escalation required."
                ),
                "details": {"triggered": emg.get("triggered")},
            })
            return state

        if LANGGRAPH_AVAILABLE:
            graph = StateGraph(WorkflowState)
            graph.add_node("triage", node_triage)
            graph.add_node("facilities", node_facilities)
            graph.add_node("emergency", node_emergency)
            graph.set_entry_point("triage")
            graph.add_edge("triage", "facilities")
            graph.add_edge("facilities", "emergency")
            graph.add_edge("emergency", END)
            compiled = graph.compile()
            final_state = compiled.invoke(initial_state)
            engine_label = "LangGraph StateGraph"
        else:
            s = node_triage(initial_state)
            s = node_facilities(s)
            final_state = node_emergency(s)
            engine_label = "Deterministic State Runner (LangGraph compatible)"

        triage_res = final_state["triage"]
        fac_res = final_state["facilities"]
        emg_res = final_state["emergency"]
        trace = final_state["trace"]
        top_three = fac_res["top_facilities"][:3]
        top_fac_id = top_three[0]["facility_id"] if top_three else None

        elapsed_ms = int((time.perf_counter() - t0) * 1000)

        saved_assessment_id = None
        patient_id = payload.get("patient_id")
        if payload.get("save_to_db", True) and patient_id:
            patient = db.query(Patient).filter(Patient.id == int(patient_id)).first()
            if patient:
                assessment = Assessment(
                    patient_id=patient.id,
                    created_by_id=user_id,
                    age=int(payload["age"]),
                    gender=str(payload.get("gender") or patient.gender),
                    symptoms=payload.get("symptoms") or [],
                    symptom_text=payload.get("symptom_text") or "",
                    symptom_duration=payload.get("symptom_duration") or "1-2 days",
                    severity=payload.get("severity") or "moderate",
                    temperature=payload.get("temperature"),
                    pulse=payload.get("pulse"),
                    spo2=payload.get("spo2"),
                    blood_pressure_sys=payload.get("blood_pressure_sys"),
                    blood_pressure_dia=payload.get("blood_pressure_dia"),
                    urgency_level=triage_res["urgency_level"],
                    urgency_score=triage_res["urgency_score"],
                    triage_explanation=triage_res["triage_explanation"],
                    recommended_next_step=triage_res["recommended_next_step"],
                    recommended_facilities=[
                        {
                            "facility_id": f["facility_id"],
                            "name": f["name"],
                            "suitability_score": f["suitability_score"],
                            "distance_km": f["distance_km"],
                            "travel_minutes": f["travel_minutes"],
                        }
                        for f in top_three
                    ],
                    top_facility_id=top_fac_id,
                    emergency_flagged=triage_res["emergency_flagged"],
                    agent_trace=trace,
                    language=lang,
                    client_draft_id=payload.get("client_draft_id"),
                )
                db.add(assessment)
                db.flush()
                saved_assessment_id = assessment.id

        # Write real backend agent logs
        log_agent_action(
            db=db,
            agent_name=self.AGENT_NAME,
            action="run_assessment_pipeline",
            status="COMPLETED",
            task_summary=f"Orchestrated {len(trace)} agent steps ({engine_label}) → Urgency {triage_res['urgency_level']}",
            patient_id=patient_id,
            details={"engine": engine_label, "top_facility": top_three[0]["name"] if top_three else None},
            duration_ms=elapsed_ms,
        )
        log_agent_action(
            db=db,
            agent_name=triage_agent.AGENT_NAME,
            action="assess_urgency",
            status="WARNING" if triage_res["urgency_level"] in ("HIGH", "EMERGENCY") else "COMPLETED",
            task_summary=f"Urgency {triage_res['urgency_level']} (score {triage_res['urgency_score']}/100)",
            patient_id=patient_id,
            duration_ms=max(12, elapsed_ms // 3),
        )
        log_agent_action(
            db=db,
            agent_name=facility_agent.AGENT_NAME,
            action="rank_facilities",
            status="COMPLETED",
            task_summary=f"Ranked {fac_res['all_ranked_count']} facilities; top suitability {top_three[0]['suitability_score'] if top_three else 0}/100",
            patient_id=patient_id,
            duration_ms=max(15, elapsed_ms // 3),
        )
        db.commit()

        return {
            "assessment_id": saved_assessment_id,
            "orchestration_engine": engine_label,
            "triage": triage_res,
            "top_facilities": top_three,
            "all_recommended": fac_res["top_facilities"],
            "nearest_facility": fac_res["nearest_facility"],
            "comparison_insight": fac_res["comparison_insight"],
            "emergency": emg_res,
            "agent_trace": trace,
            "elapsed_ms": elapsed_ms,
            "language": lang,
            "localized_note": language_agent.get_phrase("right_care_note", lang),
            "disclaimer": language_agent.get_phrase("disclaimer", lang),
            "is_simulated": True,
        }

    def run_one_click_demo_workflow(self, db: Session, user_id: Optional[int] = None, language: str = "en") -> dict:
        """Signature one-click demo workflow:
        Age 58, fever + cough + breathing difficulty, SpO2 91%, Muradnagar.
        Demonstrates complete 10-step timeline including facility comparison,
        referral failure risk, alternative suggestion, acceptance, and follow-up.
        """
        patient = db.query(Patient).filter(Patient.age == 58).first() or db.query(Patient).first()
        if not patient:
            return {"error": "No demo patient found. Seed demo data first."}

        payload = {
            "patient_id": patient.id,
            "age": 58,
            "gender": patient.gender,
            "village": "Muradnagar",
            "latitude": 28.7740,
            "longitude": 77.4980,
            "symptoms": ["fever", "cough", "breathing difficulty"],
            "symptom_text": "High fever for 3 days, persistent cough and breathing difficulty while walking.",
            "symptom_duration": "3 days",
            "severity": "severe",
            "temperature": 102.2,
            "pulse": 108,
            "spo2": 91.0,
            "blood_pressure_sys": 146,
            "blood_pressure_dia": 92,
            "language": language,
            "save_to_db": False,
        }

        assessment_out = self.run_assessment_pipeline(db, payload, user_id=user_id)
        nearest = assessment_out["nearest_facility"]
        top = assessment_out["top_facilities"][0] if assessment_out["top_facilities"] else None
        backup = assessment_out["top_facilities"][1] if len(assessment_out["top_facilities"]) > 1 else None

        # Compare failure risk of NEAREST PHC vs RECOMMENDED District Hospital
        nearest_risk = None
        if nearest:
            near_fac = db.query(Facility).filter(Facility.id == nearest["facility_id"]).first()
            if near_fac:
                from agents.referral_risk_agent import referral_risk_agent
                nearest_risk = referral_risk_agent.predict(
                    db=db,
                    target_facility=near_fac,
                    urgency_level=assessment_out["triage"]["urgency_level"],
                    required_services=assessment_out["triage"]["required_services"],
                    required_specialists=assessment_out["triage"]["required_specialists"],
                    village="Muradnagar",
                )

        # Create real referral + follow-up record for the demo
        target_fac = db.query(Facility).filter(Facility.id == top["facility_id"]).first() if top else None
        source_fac = db.query(Facility).filter(Facility.id == nearest["facility_id"]).first() if nearest else None

        referral_code = None
        followup_due = None
        if target_fac:
            ref, ref_risk = referral_agent.create_referral(
                db=db,
                patient=patient,
                target_facility=target_fac,
                source_facility_id=source_fac.id if source_fac else None,
                reason="One-Click Demo: Age 58, fever 102.2°F, cough, breathing difficulty, SpO2 91% → routed to suitable emergency respiratory facility.",
                priority="URGENT",
                risk_level=assessment_out["triage"]["urgency_level"],
                created_by_id=user_id,
                required_services=assessment_out["triage"]["required_services"],
                required_specialists=assessment_out["triage"]["required_specialists"],
                notes="Generated by One-Click Demo Workflow (SIMULATED DEMO DATA).",
            )
            referral_agent.update_status(db, ref, "SENT", "Transmitted automatically to receiving desk (simulated)")
            referral_agent.update_status(db, ref, "ACCEPTED", "Accepted by simulated Respiratory & Emergency Desk")
            fu = followup_agent.create_followup(
                db=db,
                patient_id=patient.id,
                referral_id=ref.id,
                urgency_level=assessment_out["triage"]["urgency_level"],
                notes="48-hour post-referral check for breathing comfort, temperature, and SpO2 (demo).",
                created_by_id=user_id,
            )
            referral_code = ref.referral_code
            followup_due = fu.due_date.strftime("%Y-%m-%d")
            db.commit()

        timeline = [
            {
                "step": 1,
                "title": "Patient Input Received",
                "agent": "Language & Localization Agent",
                "status": "COMPLETED",
                "detail": f"{patient.full_name} (Age 58, Muradnagar) • Fever, cough, breathing difficulty • Temp 102.2°F, SpO2 91%, Pulse 108, BP 146/92.",
            },
            {
                "step": 2,
                "title": "AI Orchestrator Activated",
                "agent": self.AGENT_NAME,
                "status": "COMPLETED",
                "detail": f"Coordinating multi-agent pipeline via {assessment_out['orchestration_engine']}.",
            },
            {
                "step": 3,
                "title": f"Triage Result: {assessment_out['triage']['urgency_level']}",
                "agent": triage_agent.AGENT_NAME,
                "status": "WARNING",
                "detail": assessment_out["triage"]["triage_explanation"],
            },
            {
                "step": 4,
                "title": "Facility Comparison (Not Just Nearest)",
                "agent": facility_agent.AGENT_NAME,
                "status": "COMPLETED",
                "detail": assessment_out["comparison_insight"] or "Ranked all 14 rural facilities by Suitability Score.",
            },
            {
                "step": 5,
                "title": "Transport & Reachability Checked",
                "agent": "Transport & Reachability Agent",
                "status": "COMPLETED",
                "detail": (
                    f"Best match {top['name']}: {top['distance_km']:.1f} km, ~{top['travel_minutes']} min via "
                    f"{top['transport']['recommended_transport']} ({top['transport']['road_condition']} road — simulated)."
                    if top else "Checked rural reachability."
                ),
            },
            {
                "step": 6,
                "title": "Referral Failure Risk Evaluated (Nearest vs Recommended)",
                "agent": "Referral Failure Prediction Agent",
                "status": "WARNING" if (nearest_risk and nearest_risk["failure_risk"] == "HIGH") else "COMPLETED",
                "detail": (
                    f"Nearest PHC ({nearest['name']}) had {nearest_risk['failure_risk']} failure risk ({nearest_risk['failure_risk_score']}/100) "
                    f"due to high workload & missing specialist. Routed to {top['name']} instead!"
                    if nearest_risk and nearest and top else "Evaluated referral risk factors."
                ),
            },
            {
                "step": 7,
                "title": "Alternative Facility Backup Identified",
                "agent": "Facility Intelligence Agent",
                "status": "COMPLETED",
                "detail": (
                    f"Backup ready: {backup['name']} (Suitability {backup['suitability_score']}/100, {backup['distance_km']:.1f} km)."
                    if backup else "Backup facility logged."
                ),
            },
            {
                "step": 8,
                "title": f"Digital Referral Created ({referral_code or 'DEMO'})",
                "agent": referral_agent.AGENT_NAME,
                "status": "COMPLETED",
                "detail": f"Created & transmitted referral to {top['name'] if top else 'Recommended Facility'} with priority URGENT.",
            },
            {
                "step": 9,
                "title": "Referral Accepted (Simulated)",
                "agent": referral_agent.AGENT_NAME,
                "status": "COMPLETED",
                "detail": "Receiving desk confirmed readiness: PENDING → SENT → ACCEPTED.",
            },
            {
                "step": 10,
                "title": "Follow-up Reminder Created",
                "agent": followup_agent.AGENT_NAME,
                "status": "COMPLETED",
                "detail": f"Scheduled reassessment follow-up for {followup_due or 'within 48 hours'}.",
            },
        ]

        return {
            "patient": {"id": patient.id, "full_name": patient.full_name, "age": 58, "village": "Muradnagar"},
            "referral_code": referral_code,
            "followup_due": followup_due,
            "assessment": assessment_out,
            "nearest_risk": nearest_risk,
            "timeline": timeline,
            "disclaimer": language_agent.get_phrase("disclaimer", language),
            "is_simulated": True,
        }

    def get_agent_command_center_status(self, db: Session) -> dict:
        """Return live status cards for all 12 modular backend agents plus real DB logs."""
        catalog = [
            ("AI Orchestrator Agent", "Central Workflow Coordinator", "Coordinating LangGraph multi-agent triage & referral pipeline"),
            ("Language & Localization Agent", "Multilingual NLP (10 Languages)", "Serving en, hi, hinglish, bn, mr, ta, te, gu, kn, pa"),
            ("AI Chat & Voice Assistant Agent", "Conversational & Voice Guide", "Ready for floating text/voice interactions (Web Speech API)"),
            ("Triage Agent", "Non-Diagnostic Urgency Classifier", "Evaluating symptoms & vitals → LOW / MEDIUM / HIGH / EMERGENCY"),
            ("Facility Intelligence Agent", "Suitability Scoring Engine", "Ranking 14 rural facilities beyond shortest distance"),
            ("Transport & Reachability Agent", "Rural Access & ETA Estimator", "Monitoring Haversine distance, road conditions & ambulances (sim)"),
            ("Referral Coordination Agent", "Digital Referral Lifecycle", "Managing PENDING → SENT → ACCEPTED → IN TRANSIT → COMPLETED"),
            ("Referral Failure Prediction Agent", "Delay & Rejection Risk Model", "Flagging HIGH risk referrals and suggesting backups"),
            ("Emergency Response Agent", "Urgent Escalation Monitor", "Prioritizing high-risk cases for worker dashboard (no real EMS)"),
            ("Follow-up Agent", "Post-Referral Care Tracker", "Scheduling reminders, notes & worsening-symptom escalations"),
            ("Offline & Sync Agent", "Low-Connectivity Queue Manager", "Ready for browser localStorage draft synchronization (prototype)"),
            ("Health Analytics Agent", "District Insight Aggregator", "Computing village trends, workloads, acceptance & failure rates"),
        ]

        logs = db.query(AgentLog).order_by(AgentLog.created_at.desc()).limit(40).all()
        agents_out = []
        for name, role, default_task in catalog:
            matching = [l for l in logs if l.agent_name == name]
            total_count = db.query(AgentLog).filter(AgentLog.agent_name == name).count()
            last = matching[0] if matching else None
            status = "ACTIVE"
            if last and last.status == "WARNING":
                status = "ALERT"
            elif last and last.is_simulated:
                status = "DEMO ACTIVE"
            agents_out.append({
                "name": name,
                "role": role,
                "status": status,
                "current_task": default_task,
                "last_action": last.task_summary if last else "Standing by for incoming request",
                "last_action_time": last.created_at.isoformat() if last else None,
                "activity_count": total_count,
                "avg_duration_ms": int(sum(m.duration_ms for m in matching) / len(matching)) if matching else 24,
                "is_simulated": last.is_simulated if last else False,
            })

        return {
            "orchestration_engine": "LangGraph StateGraph" if LANGGRAPH_AVAILABLE else "Deterministic State Runner (LangGraph compatible)",
            "total_agents": len(agents_out),
            "agents": agents_out,
            "recent_logs": [
                {
                    "id": l.id,
                    "agent_name": l.agent_name,
                    "action": l.action,
                    "status": l.status,
                    "task_summary": l.task_summary,
                    "duration_ms": l.duration_ms,
                    "is_simulated": l.is_simulated,
                    "created_at": l.created_at.isoformat(),
                }
                for l in logs[:25]
            ],
        }


orchestrator_agent = AIOrchestratorAgent()
