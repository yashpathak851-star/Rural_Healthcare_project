"""Offline & Sync Agent (Prototype Functionality).

Synchronizes queued offline patients, assessments, and referral drafts submitted
from browser localStorage once rural network connectivity is restored.
Uses client_draft_id for idempotent deduplication.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from agents.referral_agent import referral_agent
from agents.triage_agent import triage_agent
from models.db_models import Assessment, Facility, Patient, Referral
from utils.geo import get_village_coords
from utils.logger import log_agent_action


class OfflineSyncAgent:
    AGENT_NAME = "Offline & Sync Agent"

    def process_batch(
        self,
        db: Session,
        patients_data: list,
        assessments_data: list,
        referrals_data: list,
        user_id: int | None = None,
        device_label: str = "Browser LocalStorage Queue",
    ) -> dict:
        synced = {"patients": 0, "assessments": 0, "referrals": 0}
        skipped = {"patients": 0, "assessments": 0, "referrals": 0}
        errors = []
        draft_patient_map: dict[str, int] = {}

        # 1. Patients
        for item in patients_data or []:
            draft_id = item.get("client_draft_id")
            if draft_id:
                existing = db.query(Patient).filter(Patient.client_draft_id == draft_id).first()
                if existing:
                    draft_patient_map[draft_id] = existing.id
                    skipped["patients"] += 1
                    continue
            try:
                lat, lon = get_village_coords(item.get("village"))
                p = Patient(
                    full_name=str(item.get("full_name") or "Offline Draft Patient").strip(),
                    age=int(item.get("age") or 30),
                    gender=str(item.get("gender") or "Other"),
                    village=str(item.get("village") or "Muradnagar"),
                    phone=item.get("phone"),
                    preferred_language=item.get("preferred_language") or "en",
                    latitude=item.get("latitude") or lat,
                    longitude=item.get("longitude") or lon,
                    chronic_conditions=item.get("chronic_conditions"),
                    created_by_id=user_id,
                    client_draft_id=draft_id,
                    is_demo=False,
                )
                db.add(p)
                db.flush()
                if draft_id:
                    draft_patient_map[draft_id] = p.id
                synced["patients"] += 1
            except Exception as exc:
                errors.append(f"Patient draft failed: {exc}")

        # 2. Assessments
        for item in assessments_data or []:
            draft_id = item.get("client_draft_id")
            if draft_id and db.query(Assessment).filter(Assessment.client_draft_id == draft_id).first():
                skipped["assessments"] += 1
                continue
            try:
                pid = item.get("patient_id") or draft_patient_map.get(item.get("patient_draft_id"))
                if not pid:
                    first_p = db.query(Patient).first()
                    pid = first_p.id if first_p else None
                if not pid:
                    errors.append("Assessment draft skipped: no patient linked.")
                    continue
                triage = triage_agent.assess(
                    age=int(item.get("age") or 30),
                    symptoms=item.get("symptoms") or [],
                    symptom_text=item.get("symptom_text") or "",
                    symptom_duration=item.get("symptom_duration") or "1-2 days",
                    severity=item.get("severity") or "moderate",
                    temperature=item.get("temperature"),
                    pulse=item.get("pulse"),
                    spo2=item.get("spo2"),
                    blood_pressure_sys=item.get("blood_pressure_sys"),
                    blood_pressure_dia=item.get("blood_pressure_dia"),
                )
                a = Assessment(
                    patient_id=int(pid),
                    created_by_id=user_id,
                    age=int(item.get("age") or 30),
                    gender=str(item.get("gender") or "Other"),
                    symptoms=item.get("symptoms") or [],
                    symptom_text=item.get("symptom_text") or "",
                    symptom_duration=item.get("symptom_duration") or "1-2 days",
                    severity=item.get("severity") or "moderate",
                    temperature=item.get("temperature"),
                    pulse=item.get("pulse"),
                    spo2=item.get("spo2"),
                    blood_pressure_sys=item.get("blood_pressure_sys"),
                    blood_pressure_dia=item.get("blood_pressure_dia"),
                    urgency_level=triage["urgency_level"],
                    urgency_score=triage["urgency_score"],
                    triage_explanation=triage["triage_explanation"],
                    recommended_next_step=triage["recommended_next_step"],
                    emergency_flagged=triage["emergency_flagged"],
                    client_draft_id=draft_id,
                )
                db.add(a)
                db.flush()
                synced["assessments"] += 1
            except Exception as exc:
                errors.append(f"Assessment draft failed: {exc}")

        # 3. Referrals
        for item in referrals_data or []:
            draft_id = item.get("client_draft_id")
            if draft_id and db.query(Referral).filter(Referral.client_draft_id == draft_id).first():
                skipped["referrals"] += 1
                continue
            try:
                pid = item.get("patient_id") or draft_patient_map.get(item.get("patient_draft_id"))
                patient = db.query(Patient).filter(Patient.id == int(pid)).first() if pid else db.query(Patient).first()
                fac_id = item.get("target_facility_id")
                facility = db.query(Facility).filter(Facility.id == int(fac_id)).first() if fac_id else db.query(Facility).filter(Facility.operating_status != "CLOSED").first()
                if not patient or not facility:
                    errors.append("Referral draft skipped: missing patient or facility.")
                    continue
                referral_agent.create_referral(
                    db=db,
                    patient=patient,
                    target_facility=facility,
                    reason=item.get("reason") or "Synced offline referral draft",
                    priority=item.get("priority") or "NORMAL",
                    risk_level=item.get("risk_level") or "MEDIUM",
                    created_by_id=user_id,
                    notes="Synced from prototype Offline Mode localStorage queue.",
                    client_draft_id=draft_id,
                )
                synced["referrals"] += 1
            except Exception as exc:
                errors.append(f"Referral draft failed: {exc}")

        total_synced = sum(synced.values())
        log_agent_action(
            db=db,
            agent_name=self.AGENT_NAME,
            action="batch_sync",
            status="WARNING" if errors else "COMPLETED",
            task_summary=f"Synced {total_synced} offline record(s) from {device_label} (skipped {sum(skipped.values())} duplicates)",
            details={"synced": synced, "skipped": skipped, "errors": errors},
            duration_ms=62,
            is_simulated=True,
        )
        return {
            "synced": synced,
            "skipped": skipped,
            "errors": errors,
            "total_synced": total_synced,
            "prototype_notice": "Offline Sync is a prototype browser localStorage synchronization feature.",
        }


offline_sync_agent = OfflineSyncAgent()
