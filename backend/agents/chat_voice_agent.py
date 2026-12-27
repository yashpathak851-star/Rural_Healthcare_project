"""AI Chat & Voice Assistant Agent.

Unified assistant accessible from a floating microphone/chat button on every page.
Supports:
  - Website navigation help
  - Referral status explanations
  - Assessment guidance
  - Simple healthcare process explanations
  - Multilingual responses (10 Indian languages)
  - Optional external LLM API when LLM_API_KEY is configured; deterministic Demo Mode otherwise
Never provides a definitive diagnosis or prescribes medicines.
"""
from __future__ import annotations

from typing import Any, Dict, Optional

import httpx
from sqlalchemy.orm import Session

from agents.language_agent import language_agent
from config import settings
from models.db_models import Referral
from utils.logger import log_agent_action


class ChatVoiceAgent:
    AGENT_NAME = "AI Chat & Voice Assistant Agent"

    async def reply(
        self,
        db: Session,
        message: str,
        language: str = "en",
        current_page: str = "/",
        patient_id: Optional[int] = None,
        context: Optional[Dict[str, Any]] = None,
    ) -> dict:
        lang = language_agent.normalize_code(language)
        msg_lower = message.strip().lower()

        # Optional LLM path (only if user supplies a valid LLM_API_KEY in .env)
        if settings.has_llm_key:
            try:
                system_prompt = (
                    "You are RuralCare AI Assistant, a helpful, compassionate rural healthcare coordination helper. "
                    "You MUST NOT diagnose medical conditions or prescribe medicines. "
                    "Help with website navigation, triage urgency process, facility suitability, referral statuses, and follow-ups. "
                    f"Reply simply and kindly in language code: {lang}."
                )
                async with httpx.AsyncClient(timeout=12.0) as client:
                    resp = await client.post(
                        f"{settings.LLM_API_BASE.rstrip('/')}/chat/completions",
                        headers={"Authorization": f"Bearer {settings.LLM_API_KEY}"},
                        json={
                            "model": settings.LLM_MODEL,
                            "messages": [
                                {"role": "system", "content": system_prompt},
                                {"role": "user", "content": message},
                            ],
                            "max_tokens": 280,
                        },
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        answer = data["choices"][0]["message"]["content"]
                        log_agent_action(
                            db=db,
                            agent_name=self.AGENT_NAME,
                            action="llm_chat",
                            status="COMPLETED",
                            task_summary=f"Responded via LLM in '{lang}'",
                            patient_id=patient_id,
                            duration_ms=320,
                            is_simulated=False,
                        )
                        return {
                            "reply": answer,
                            "language": lang,
                            "suggested_route": None,
                            "quick_actions": self._default_actions(),
                            "mode": "llm",
                            "is_simulated": False,
                            "disclaimer": language_agent.get_phrase("disclaimer", lang),
                        }
            except Exception:
                pass  # Seamlessly fall back to Demo Mode

        # Deterministic intelligent Demo Mode
        suggested_route = None
        emergency_alert = False

        # Emergency keyword check first
        if any(k in msg_lower for k in ("chest pain", "unconscious", "not breathing", "heavy bleeding", "snake bite", "emergency")):
            emergency_alert = True
            reply_en = (
                "If this is a real medical emergency, contact local emergency services or a qualified healthcare professional immediately. "
                "You can also open AI Health Assessment to check urgency and find emergency-ready simulated facilities nearby."
            )
            suggested_route = "/patient/assessment"
        elif any(k in msg_lower for k in ("referral", "status", "track", "accepted", "pending", "rc-")):
            ref_info = ""
            if patient_id:
                latest_ref = (
                    db.query(Referral)
                    .filter(Referral.patient_id == patient_id)
                    .order_by(Referral.created_at.desc())
                    .first()
                )
                if latest_ref:
                    ref_info = f" Your latest referral {latest_ref.referral_code} is currently '{latest_ref.status}' with {latest_ref.failure_risk} delay risk."
            reply_en = (
                "Referrals follow this journey: PENDING → SENT → ACCEPTED → IN TRANSIT → IN TREATMENT → COMPLETED "
                "(or REJECTED / ESCALATED / CANCELLED if changes are needed)." + ref_info +
                " Open 'My Referrals' to view timelines, failure risk, and backup facility suggestions."
            )
            suggested_route = "/patient/referrals"
        elif any(k in msg_lower for k in ("symptom", "fever", "cough", "breathing", "assess", "triage", "check")):
            reply_en = (
                "I cannot diagnose medical conditions or prescribe medicines, but I can guide you through our AI Health Assessment. "
                "Enter your age, symptoms, duration, severity, and optional vitals (SpO2, temperature, pulse, BP). "
                "Our Orchestrator coordinates Triage, Facility Intelligence, and Transport agents to find the most suitable care."
            )
            suggested_route = "/patient/assessment"
        elif any(k in msg_lower for k in ("facility", "hospital", "phc", "chc", "nearest", "score", "map", "distance")):
            reply_en = (
                "RuralCare AI doesn't just pick the nearest clinic — it checks specialists, emergency readiness, workload, road condition, "
                "and ambulance availability to give every facility a Suitability Score (0–100). Visit 'Facilities' to explore the interactive map."
            )
            suggested_route = "/facilities"
        elif any(k in msg_lower for k in ("follow", "reminder", "reassess", "next visit")):
            reply_en = (
                "Our Follow-up Agent schedules reminders after assessments and referrals, keeps notes, and lets you or a healthcare worker "
                "escalate immediately if symptoms worsen. Visit 'Follow-ups' to view or update reminders."
            )
            suggested_route = "/patient/followups"
        elif any(k in msg_lower for k in ("offline", "internet", "network", "sync")):
            reply_en = (
                "Healthcare workers can record patient drafts, assessments, and referrals even without internet using browser localStorage. "
                "When connection returns, open 'Offline Sync' to push pending records safely to the backend."
            )
            suggested_route = "/worker/offline-sync"
        elif any(k in msg_lower for k in ("agent", "command", "how it works", "workflow", "orchestrator")):
            reply_en = (
                "RuralCare AI runs 12 coordinated agents managed by a central AI Orchestrator (LangGraph workflow): "
                "Language, Chat & Voice, Triage, Facility Intelligence, Transport & Reachability, Referral Coordination, "
                "Referral Failure Prediction, Emergency Response, Follow-up, Offline & Sync, and Health Analytics."
            )
            suggested_route = "/how-it-works"
        elif any(k in msg_lower for k in ("login", "sign in", "register", "account", "demo")):
            reply_en = (
                "You can sign in as Patient, Healthcare Worker, or Admin using the Demo Mode quick-fill accounts on the Login page, "
                "or create a new account on Register. We never ask for Aadhaar, OTP, PAN, or banking PINs."
            )
            suggested_route = "/login"
        else:
            reply_en = (
                "Namaste! I am the RuralCare AI Assistant. I can help you check symptoms (non-diagnostic triage), "
                "find the right suitable facility (not just the nearest), explain referral statuses, guide follow-ups, "
                "or help navigate this website. Try asking: 'How do I check my symptoms?' or 'Explain referral status'."
            )

        if lang != "en":
            translated_resp = language_agent.translate_text(reply_en, lang)
            final_reply = translated_resp["translated_text"]
        else:
            final_reply = reply_en

        log_agent_action(
            db=db,
            agent_name=self.AGENT_NAME,
            action="demo_chat_reply",
            status="SIMULATED",
            task_summary=f"Assisted user on {current_page} in language '{lang}'",
            patient_id=patient_id,
            details={"suggested_route": suggested_route, "emergency_alert": emergency_alert},
            duration_ms=29,
            is_simulated=True,
        )

        return {
            "reply": final_reply,
            "language": lang,
            "suggested_route": suggested_route,
            "emergency_alert": emergency_alert,
            "quick_actions": self._default_actions(),
            "mode": "demo_rule_based",
            "is_simulated": True,
            "disclaimer": language_agent.get_phrase("disclaimer", lang),
        }

    def _default_actions(self):
        return [
            {"label": "Check Symptoms", "route": "/patient/assessment"},
            {"label": "Find Facilities", "route": "/facilities"},
            {"label": "Track Referrals", "route": "/patient/referrals"},
            {"label": "How It Works", "route": "/how-it-works"},
        ]


chat_voice_agent = ChatVoiceAgent()
