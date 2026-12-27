"""SQLAlchemy ORM models for RuralCare AI.

Tables:
  users, patients, facilities, assessments, referrals, followups, agent_logs, health_trends

Portable across PostgreSQL (primary) and SQLite (local fallback demo).
No sensitive government IDs (no Aadhaar, OTP, PAN, banking PINs) are ever modeled or stored.
"""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(180), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(30), nullable=False, default="patient", index=True)  # patient | worker | admin
    phone = Column(String(30), nullable=True)
    village = Column(String(120), nullable=True, index=True)
    preferred_language = Column(String(20), nullable=False, default="en")
    is_active = Column(Boolean, nullable=False, default=True)
    is_demo = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    patient_profile = relationship("Patient", back_populates="user", foreign_keys="Patient.user_id", uselist=False)


class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    full_name = Column(String(120), nullable=False, index=True)
    age = Column(Integer, nullable=False)
    gender = Column(String(30), nullable=False, default="Other")
    village = Column(String(120), nullable=False, index=True)
    phone = Column(String(30), nullable=True)
    preferred_language = Column(String(20), nullable=False, default="en")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    blood_group = Column(String(10), nullable=True)
    allergies = Column(String(255), nullable=True)
    chronic_conditions = Column(String(255), nullable=True)
    emergency_contact = Column(String(120), nullable=True)
    client_draft_id = Column(String(100), unique=True, nullable=True, index=True)
    is_demo = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="patient_profile", foreign_keys=[user_id])
    assessments = relationship("Assessment", back_populates="patient", cascade="all, delete-orphan")
    referrals = relationship("Referral", back_populates="patient", cascade="all, delete-orphan")
    followups = relationship("FollowUp", back_populates="patient", cascade="all, delete-orphan")


class Facility(Base):
    __tablename__ = "facilities"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(180), nullable=False, index=True)
    facility_type = Column(String(60), nullable=False, index=True)  # Sub-Center | PHC | CHC | District Hospital | Specialty Clinic | Trauma Center
    village = Column(String(120), nullable=False, index=True)
    district = Column(String(120), nullable=False, default="Ghaziabad, Uttar Pradesh")
    address = Column(String(255), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    services = Column(JSON, nullable=False, default=list)
    specialists = Column(JSON, nullable=False, default=list)
    doctors_available = Column(Integer, nullable=False, default=1)
    total_beds = Column(Integer, nullable=False, default=10)
    occupied_beds = Column(Integer, nullable=False, default=5)
    workload_percent = Column(Float, nullable=False, default=50.0)
    emergency_available = Column(Boolean, nullable=False, default=False)
    ambulance_available = Column(Boolean, nullable=False, default=False)
    operating_status = Column(String(30), nullable=False, default="OPEN", index=True)  # OPEN | LIMITED | BUSY | CLOSED
    transport_options = Column(JSON, nullable=False, default=list)
    road_condition = Column(String(40), nullable=False, default="Paved")  # Paved | Mixed | Gravel | Flood-Prone
    avg_acceptance_minutes = Column(Integer, nullable=False, default=18)
    acceptance_rate = Column(Float, nullable=False, default=85.0)
    phone_simulated = Column(String(40), nullable=True)
    is_simulated = Column(Boolean, nullable=False, default=True)
    last_updated_simulated = Column(DateTime, nullable=False, default=utcnow)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)


class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    age = Column(Integer, nullable=False)
    gender = Column(String(30), nullable=False, default="Other")
    symptoms = Column(JSON, nullable=False, default=list)
    symptom_text = Column(Text, nullable=True)
    symptom_duration = Column(String(80), nullable=False, default="1-2 days")
    severity = Column(String(30), nullable=False, default="moderate")  # mild | moderate | severe | critical
    temperature = Column(Float, nullable=True)
    pulse = Column(Integer, nullable=True)
    spo2 = Column(Float, nullable=True)
    blood_pressure_sys = Column(Integer, nullable=True)
    blood_pressure_dia = Column(Integer, nullable=True)
    urgency_level = Column(String(20), nullable=False, index=True)  # LOW | MEDIUM | HIGH | EMERGENCY
    urgency_score = Column(Integer, nullable=False, default=0)
    triage_explanation = Column(Text, nullable=False)
    recommended_next_step = Column(Text, nullable=False)
    recommended_facilities = Column(JSON, nullable=False, default=list)
    top_facility_id = Column(Integer, ForeignKey("facilities.id", ondelete="SET NULL"), nullable=True)
    emergency_flagged = Column(Boolean, nullable=False, default=False)
    agent_trace = Column(JSON, nullable=False, default=list)
    language = Column(String(20), nullable=False, default="en")
    is_demo = Column(Boolean, nullable=False, default=False)
    client_draft_id = Column(String(100), unique=True, nullable=True, index=True)
    created_at = Column(DateTime, nullable=False, default=utcnow, index=True)

    patient = relationship("Patient", back_populates="assessments")
    referrals = relationship("Referral", back_populates="assessment")


class Referral(Base):
    __tablename__ = "referrals"

    id = Column(Integer, primary_key=True, index=True)
    referral_code = Column(String(40), unique=True, nullable=False, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    assessment_id = Column(Integer, ForeignKey("assessments.id", ondelete="SET NULL"), nullable=True, index=True)
    source_facility_id = Column(Integer, ForeignKey("facilities.id", ondelete="SET NULL"), nullable=True)
    target_facility_id = Column(Integer, ForeignKey("facilities.id", ondelete="RESTRICT"), nullable=False, index=True)
    alternative_facility_id = Column(Integer, ForeignKey("facilities.id", ondelete="SET NULL"), nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    assigned_worker_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reason = Column(Text, nullable=False)
    priority = Column(String(20), nullable=False, default="NORMAL", index=True)  # ROUTINE | NORMAL | URGENT | EMERGENCY
    risk_level = Column(String(20), nullable=False, default="MEDIUM", index=True)  # LOW | MEDIUM | HIGH | EMERGENCY
    failure_risk = Column(String(20), nullable=False, default="LOW", index=True)  # LOW | MEDIUM | HIGH
    failure_risk_score = Column(Integer, nullable=False, default=20)
    failure_risk_factors = Column(JSON, nullable=False, default=list)
    failure_risk_explanation = Column(Text, nullable=True)
    status = Column(String(30), nullable=False, default="PENDING", index=True)
    status_history = Column(JSON, nullable=False, default=list)
    transport_mode = Column(String(60), nullable=True)
    estimated_travel_minutes = Column(Integer, nullable=True)
    distance_km = Column(Float, nullable=True)
    emergency_alert = Column(Boolean, nullable=False, default=False)
    notes = Column(Text, nullable=True)
    is_demo = Column(Boolean, nullable=False, default=False)
    client_draft_id = Column(String(100), unique=True, nullable=True, index=True)
    created_at = Column(DateTime, nullable=False, default=utcnow, index=True)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    patient = relationship("Patient", back_populates="referrals")
    assessment = relationship("Assessment", back_populates="referrals")
    source_facility = relationship("Facility", foreign_keys=[source_facility_id])
    target_facility = relationship("Facility", foreign_keys=[target_facility_id])
    alternative_facility = relationship("Facility", foreign_keys=[alternative_facility_id])
    followups = relationship("FollowUp", back_populates="referral")


class FollowUp(Base):
    __tablename__ = "followups"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    referral_id = Column(Integer, ForeignKey("referrals.id", ondelete="SET NULL"), nullable=True, index=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    due_date = Column(DateTime, nullable=False, index=True)
    reminder_sent = Column(Boolean, nullable=False, default=False)
    status = Column(String(30), nullable=False, default="SCHEDULED", index=True)  # SCHEDULED | COMPLETED | MISSED | ESCALATED | CANCELLED
    notes = Column(Text, nullable=True)
    previous_notes = Column(JSON, nullable=False, default=list)
    reassessment_needed = Column(Boolean, nullable=False, default=False)
    symptoms_worsened = Column(Boolean, nullable=False, default=False)
    outcome = Column(Text, nullable=True)
    is_demo = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    patient = relationship("Patient", back_populates="followups")
    referral = relationship("Referral", back_populates="followups")


class AgentLog(Base):
    __tablename__ = "agent_logs"

    id = Column(Integer, primary_key=True, index=True)
    agent_name = Column(String(80), nullable=False, index=True)
    action = Column(String(120), nullable=False)
    status = Column(String(30), nullable=False, default="COMPLETED", index=True)  # ACTIVE | COMPLETED | WARNING | SIMULATED | ERROR
    task_summary = Column(String(300), nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id", ondelete="SET NULL"), nullable=True, index=True)
    referral_id = Column(Integer, ForeignKey("referrals.id", ondelete="SET NULL"), nullable=True, index=True)
    details = Column(JSON, nullable=False, default=dict)
    duration_ms = Column(Integer, nullable=False, default=0)
    is_simulated = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utcnow, index=True)


class HealthTrend(Base):
    __tablename__ = "health_trends"

    id = Column(Integer, primary_key=True, index=True)
    village = Column(String(120), nullable=False, index=True)
    period_label = Column(String(40), nullable=False, index=True)
    recorded_date = Column(DateTime, nullable=False, default=utcnow, index=True)
    total_cases = Column(Integer, nullable=False, default=0)
    high_risk_cases = Column(Integer, nullable=False, default=0)
    emergency_cases = Column(Integer, nullable=False, default=0)
    referrals_created = Column(Integer, nullable=False, default=0)
    referrals_accepted = Column(Integer, nullable=False, default=0)
    referrals_failed = Column(Integer, nullable=False, default=0)
    followups_completed = Column(Integer, nullable=False, default=0)
    top_symptom = Column(String(80), nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)


Index("ix_referrals_status_priority", Referral.status, Referral.priority)
Index("ix_assessments_patient_created", Assessment.patient_id, Assessment.created_at)
Index("ix_agent_logs_name_created", AgentLog.agent_name, AgentLog.created_at)
