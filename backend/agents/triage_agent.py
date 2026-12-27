"""Triage Agent — assigns LOW, MEDIUM, HIGH, or EMERGENCY urgency WITHOUT diagnosing.

Uses deterministic, explainable clinical red-flag rules combining symptoms, free-text
input, symptom duration, self-reported severity, age risk, and optional vitals
(temperature, pulse, SpO2, blood pressure).
"""
from __future__ import annotations

from typing import Dict, List, Optional

from agents.language_agent import language_agent

EMERGENCY_KEYWORDS = {
    "chest pain", "heart attack", "stroke", "unconscious", "not breathing",
    "severe bleeding", "seizure", "convulsion", "poison", "snake bite",
    "blue lips", "cannot breathe", "severe breathing", "choking", "paralysis",
    "heavy bleeding", "pregnancy bleeding", "head injury", "fainting",
}

HIGH_KEYWORDS = {
    "breathing difficulty", "shortness of breath", "breathless", "difficulty breathing",
    "high fever", "persistent vomiting", "confusion", "chest tightness", "wheezing",
    "blood in cough", "blood in stool", "pregnancy", "swelling", "dehydration",
    "severe abdominal pain", "severe headache", "blurry vision", "asthma attack",
    "allergic reaction", "burn", "fracture",
}

MEDIUM_KEYWORDS = {
    "fever", "cough", "dizziness", "diarrhea", "vomiting", "ear pain",
    "urinary pain", "body pain", "rash", "joint pain", "weakness", "migraine",
    "throat pain", "infection", "back pain", "stomach pain",
}

# Maps detected symptoms to required facility services / specialists
CARE_NEED_RULES = [
    ({"breathing difficulty", "shortness of breath", "breathless", "difficulty breathing", "wheezing", "cough", "asthma attack"}, ["Pulmonology", "Oxygen Support", "Emergency"], ["Pulmonologist", "General Physician"]),
    ({"chest pain", "chest tightness", "palpitation", "heart", "high bp", "sweating"}, ["Cardiology", "Emergency", "ICU"], ["Cardiologist", "Emergency Physician"]),
    ({"pregnancy", "pregnancy checkup", "pregnancy bleeding", "maternal", "labor", "delivery", "swelling"}, ["Maternity", "Emergency", "Lab"], ["Gynecologist", "Pediatrician"]),
    ({"fracture", "injury", "accident", "trauma", "burn", "bleeding", "snake bite"}, ["Emergency", "Trauma", "Orthopedics", "X-Ray"], ["Orthopedic Surgeon", "Emergency Physician", "General Surgeon"]),
    ({"eye", "vision", "ear pain"}, ["Ophthalmology", "ENT"], ["Ophthalmologist", "ENT Specialist"]),
    ({"anxiety", "depression", "stress", "mental"}, ["Mental Health", "Telemedicine"], ["Psychiatrist", "General Physician"]),
    ({"child", "pediatric"}, ["Pediatrics"], ["Pediatrician"]),
]


class TriageAgent:
    AGENT_NAME = "Triage Agent"

    def assess(
        self,
        age: int,
        symptoms: List[str],
        symptom_text: str = "",
        symptom_duration: str = "1-2 days",
        severity: str = "moderate",
        temperature: Optional[float] = None,
        pulse: Optional[int] = None,
        spo2: Optional[float] = None,
        blood_pressure_sys: Optional[int] = None,
        blood_pressure_dia: Optional[int] = None,
        language: str = "en",
    ) -> dict:
        combined_items = [s.strip().lower() for s in (symptoms or []) if s.strip()]
        text_lower = (symptom_text or "").lower()
        all_text = " | ".join(combined_items) + " | " + text_lower

        score = 15
        reasons: List[str] = []
        missing_info: List[str] = []

        # 1. Symptom red-flag scoring
        matched_emergency = [kw for kw in EMERGENCY_KEYWORDS if kw in all_text]
        matched_high = [kw for kw in HIGH_KEYWORDS if kw in all_text]
        matched_medium = [kw for kw in MEDIUM_KEYWORDS if kw in all_text]

        if matched_emergency:
            score += 65
            reasons.append(f"Urgent warning symptoms reported: {', '.join(matched_emergency[:4])}.")
        elif matched_high:
            score += 36
            reasons.append(f"Priority symptoms reported: {', '.join(matched_high[:4])}.")
        elif matched_medium:
            score += 18
            reasons.append(f"Moderate symptoms reported: {', '.join(matched_medium[:4])}.")
        else:
            reasons.append("No high-risk red-flag symptom keywords were detected from the provided input.")

        # Combo rule: age >= 50 + fever + cough/breathing difficulty → HIGH priority
        has_fever = "fever" in all_text
        has_resp = any(k in all_text for k in ("breathing", "breathless", "cough", "wheezing"))
        if age >= 50 and has_fever and has_resp:
            score = max(score + 12, 74)
            reasons.append("Combined respiratory symptoms with fever in an older adult (age 50+) increase triage urgency.")

        # 2. Severity
        sev = (severity or "moderate").strip().lower()
        sev_bonus = {"mild": 0, "moderate": 10, "severe": 24, "critical": 40}.get(sev, 10)
        score += sev_bonus
        if sev in ("severe", "critical"):
            reasons.append(f"Self-reported symptom severity is '{sev}'.")

        # 3. Duration
        dur = (symptom_duration or "").lower()
        if any(k in dur for k in ("week", "7", "10", "month")) and sev != "mild":
            score += 8
            reasons.append(f"Prolonged symptom duration ({symptom_duration}) warrants timely evaluation.")

        # 4. Age vulnerability
        if age <= 5:
            score += 10
            reasons.append("Young child (under 5) requires cautious prioritization.")
        elif age >= 65:
            score += 10
            reasons.append("Senior patient (65+) requires cautious prioritization.")
        elif age >= 55:
            score += 5

        # 5. Optional Vitals
        if spo2 is None:
            missing_info.append("SpO2 (oxygen level)")
        else:
            if spo2 < 90:
                score = max(score + 35, 92)
                reasons.append(f"Very low SpO2 reading ({spo2}%) — critical oxygen warning.")
            elif spo2 < 94:
                score = max(score + 20, 74)
                reasons.append(f"Reduced SpO2 reading ({spo2}%) indicates need for oxygen-capable facility.")

        if temperature is None:
            missing_info.append("Body temperature")
        else:
            if temperature >= 103.0:
                score += 18
                reasons.append(f"High fever reading ({temperature}°F).")
            elif temperature >= 100.8:
                score += 9
                reasons.append(f"Elevated temperature ({temperature}°F).")

        if pulse is None:
            missing_info.append("Pulse rate")
        else:
            if pulse >= 120 or pulse < 50:
                score += 20
                reasons.append(f"Abnormal pulse reading ({pulse} bpm).")
            elif pulse >= 105:
                score += 10
                reasons.append(f"Elevated pulse rate ({pulse} bpm).")

        if blood_pressure_sys is None or blood_pressure_dia is None:
            missing_info.append("Blood pressure")
        else:
            if blood_pressure_sys >= 165 or blood_pressure_dia >= 105 or blood_pressure_sys < 85:
                score += 24
                reasons.append(f"High-risk blood pressure reading ({blood_pressure_sys}/{blood_pressure_dia} mmHg).")
            elif blood_pressure_sys >= 140 or blood_pressure_dia >= 90:
                score += 10
                reasons.append(f"Elevated blood pressure reading ({blood_pressure_sys}/{blood_pressure_dia} mmHg).")

        score = min(100, max(5, int(round(score))))

        if score >= 88 or matched_emergency:
            urgency = "EMERGENCY"
            next_step = "Immediately seek emergency-ready care with ambulance/transport coordination. Do not delay at a clinic without emergency readiness."
        elif score >= 65:
            urgency = "HIGH"
            next_step = "Arrange same-day priority referral to a suitable facility with required specialist and emergency backup."
        elif score >= 38:
            urgency = "MEDIUM"
            next_step = "Schedule a prompt visit at a suitable PHC/CHC with a doctor and basic diagnostic lab."
        else:
            urgency = "LOW"
            next_step = "Routine OPD checkup recommended if symptoms persist or worsen. Keep monitoring and follow up."

        # Required services & specialists
        req_services = set(["General OPD"])
        req_specialists = set()
        for triggers, srvs, specs in CARE_NEED_RULES:
            if any(t in all_text for t in triggers):
                req_services.update(srvs)
                req_specialists.update(specs)
        if age <= 12:
            req_services.add("Pediatrics")
            req_specialists.add("Pediatrician")
        if urgency in ("HIGH", "EMERGENCY"):
            req_services.add("Emergency")
        if not req_specialists:
            req_specialists.add("General Physician")

        explanation = " ".join(reasons) + " This is a non-diagnostic triage urgency assessment to help coordinate suitable care."
        emergency_flagged = urgency in ("EMERGENCY", "HIGH")

        result = {
            "urgency_level": urgency,
            "urgency_score": score,
            "triage_explanation": explanation,
            "recommended_next_step": next_step,
            "required_services": sorted(req_services),
            "required_specialists": sorted(req_specialists),
            "missing_vitals": missing_info,
            "emergency_flagged": emergency_flagged,
            "disclaimer": language_agent.get_phrase("disclaimer", language),
            "emergency_warning": language_agent.get_phrase("emergency_warning", language) if emergency_flagged else None,
            "diagnosis_provided": False,
        }
        return result


triage_agent = TriageAgent()
