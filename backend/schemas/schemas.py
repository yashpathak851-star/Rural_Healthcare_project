"""Pydantic request/response schemas for RuralCare AI."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


# ─── Auth ──────────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=72)
    role: str = Field(default="patient")
    phone: Optional[str] = Field(default=None, max_length=30)
    village: Optional[str] = Field(default="Muradnagar", max_length=120)
    preferred_language: str = Field(default="en", max_length=20)
    age: Optional[int] = Field(default=30, ge=0, le=120)
    gender: Optional[str] = Field(default="Other", max_length=30)

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        val = v.lower().strip()
        if val not in ("patient", "worker", "admin"):
            raise ValueError("Role must be patient, worker, or admin.")
        return val


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=72)


class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    phone: Optional[str] = None
    village: Optional[str] = None
    preferred_language: str
    is_active: bool
    is_demo: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
    patient_id: Optional[int] = None


class UserUpdateAdmin(BaseModel):
    role: Optional[str] = None
    is_active: Optional[bool] = None
    preferred_language: Optional[str] = None
    village: Optional[str] = None


# ─── Patients ──────────────────────────────────────────────────────────────────

class PatientCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    age: int = Field(..., ge=0, le=120)
    gender: str = Field(default="Other", max_length=30)
    village: str = Field(..., min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)
    preferred_language: str = Field(default="en", max_length=20)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    blood_group: Optional[str] = Field(default=None, max_length=10)
    allergies: Optional[str] = Field(default=None, max_length=255)
    chronic_conditions: Optional[str] = Field(default=None, max_length=255)
    emergency_contact: Optional[str] = Field(default=None, max_length=120)
    client_draft_id: Optional[str] = None


class PatientUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    age: Optional[int] = Field(default=None, ge=0, le=120)
    gender: Optional[str] = Field(default=None, max_length=30)
    village: Optional[str] = Field(default=None, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)
    preferred_language: Optional[str] = Field(default=None, max_length=20)
    blood_group: Optional[str] = Field(default=None, max_length=10)
    allergies: Optional[str] = Field(default=None, max_length=255)
    chronic_conditions: Optional[str] = Field(default=None, max_length=255)
    emergency_contact: Optional[str] = Field(default=None, max_length=120)


class PatientOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    full_name: str
    age: int
    gender: str
    village: str
    phone: Optional[str] = None
    preferred_language: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    blood_group: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    emergency_contact: Optional[str] = None
    is_demo: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ─── Facilities ────────────────────────────────────────────────────────────────

class FacilityCreate(BaseModel):
    name: str = Field(..., min_length=3, max_length=180)
    facility_type: str = Field(..., max_length=60)
    village: str = Field(..., max_length=120)
    district: str = Field(default="Ghaziabad, Uttar Pradesh", max_length=120)
    address: str = Field(..., max_length=255)
    latitude: float
    longitude: float
    services: List[str] = Field(default_factory=list)
    specialists: List[str] = Field(default_factory=list)
    doctors_available: int = Field(default=1, ge=0)
    total_beds: int = Field(default=10, ge=1)
    occupied_beds: int = Field(default=5, ge=0)
    workload_percent: float = Field(default=50.0, ge=0, le=100)
    emergency_available: bool = False
    ambulance_available: bool = False
    operating_status: str = Field(default="OPEN")
    transport_options: List[str] = Field(default_factory=list)
    road_condition: str = Field(default="Paved")
    avg_acceptance_minutes: int = Field(default=18, ge=1)
    acceptance_rate: float = Field(default=85.0, ge=0, le=100)
    phone_simulated: Optional[str] = None


class FacilityUpdate(BaseModel):
    name: Optional[str] = None
    facility_type: Optional[str] = None
    village: Optional[str] = None
    address: Optional[str] = None
    services: Optional[List[str]] = None
    specialists: Optional[List[str]] = None
    doctors_available: Optional[int] = Field(default=None, ge=0)
    total_beds: Optional[int] = Field(default=None, ge=1)
    occupied_beds: Optional[int] = Field(default=None, ge=0)
    workload_percent: Optional[float] = Field(default=None, ge=0, le=100)
    emergency_available: Optional[bool] = None
    ambulance_available: Optional[bool] = None
    operating_status: Optional[str] = None
    transport_options: Optional[List[str]] = None
    road_condition: Optional[str] = None
    avg_acceptance_minutes: Optional[int] = None
    acceptance_rate: Optional[float] = None


class FacilityOut(BaseModel):
    id: int
    name: str
    facility_type: str
    village: str
    district: str
    address: str
    latitude: float
    longitude: float
    services: List[str]
    specialists: List[str]
    doctors_available: int
    total_beds: int
    occupied_beds: int
    workload_percent: float
    emergency_available: bool
    ambulance_available: bool
    operating_status: str
    transport_options: List[str]
    road_condition: str
    avg_acceptance_minutes: int
    acceptance_rate: float
    phone_simulated: Optional[str] = None
    is_simulated: bool
    last_updated_simulated: datetime

    model_config = {"from_attributes": True}


# ─── Assessments & AI ─────────────────────────────────────────────────────────

class VitalsInput(BaseModel):
    temperature: Optional[float] = Field(default=None, ge=90.0, le=112.0)
    pulse: Optional[int] = Field(default=None, ge=25, le=240)
    spo2: Optional[float] = Field(default=None, ge=50.0, le=100.0)
    blood_pressure_sys: Optional[int] = Field(default=None, ge=50, le=280)
    blood_pressure_dia: Optional[int] = Field(default=None, ge=30, le=180)


class AssessmentInput(BaseModel):
    patient_id: Optional[int] = None
    age: int = Field(..., ge=0, le=120)
    gender: str = Field(default="Other")
    village: Optional[str] = Field(default="Muradnagar")
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    symptoms: List[str] = Field(default_factory=list)
    symptom_text: Optional[str] = Field(default="", max_length=1200)
    symptom_duration: str = Field(default="1-2 days", max_length=80)
    severity: str = Field(default="moderate")
    temperature: Optional[float] = Field(default=None, ge=90.0, le=112.0)
    pulse: Optional[int] = Field(default=None, ge=25, le=240)
    spo2: Optional[float] = Field(default=None, ge=50.0, le=100.0)
    blood_pressure_sys: Optional[int] = Field(default=None, ge=50, le=280)
    blood_pressure_dia: Optional[int] = Field(default=None, ge=30, le=180)
    language: str = Field(default="en", max_length=20)
    save_to_db: bool = Field(default=True)
    client_draft_id: Optional[str] = None


class FacilityRecommendRequest(BaseModel):
    symptoms: List[str] = Field(default_factory=list)
    urgency_level: str = Field(default="MEDIUM")
    village: Optional[str] = Field(default="Muradnagar")
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    limit: int = Field(default=5, ge=1, le=15)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1500)
    language: str = Field(default="en", max_length=20)
    current_page: Optional[str] = Field(default="/")
    patient_id: Optional[int] = None
    context: Optional[Dict[str, Any]] = None


class TranslateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=3000)
    target_language: str = Field(..., max_length=20)
    source_language: str = Field(default="en", max_length=20)


# ─── Referrals ─────────────────────────────────────────────────────────────────

class ReferralCreate(BaseModel):
    patient_id: int
    assessment_id: Optional[int] = None
    source_facility_id: Optional[int] = None
    target_facility_id: int
    reason: str = Field(..., min_length=3, max_length=1000)
    priority: str = Field(default="NORMAL")
    risk_level: str = Field(default="MEDIUM")
    transport_mode: Optional[str] = Field(default="Auto")
    notes: Optional[str] = None
    assigned_worker_id: Optional[int] = None
    client_draft_id: Optional[str] = None


class ReferralStatusUpdate(BaseModel):
    status: str
    notes: Optional[str] = None
    target_facility_id: Optional[int] = None


class ReferralRiskRequest(BaseModel):
    target_facility_id: int
    patient_id: Optional[int] = None
    urgency_level: str = Field(default="MEDIUM")
    village: Optional[str] = Field(default="Muradnagar")
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    acceptance_status: str = Field(default="PENDING")
    transport_mode: Optional[str] = None


# ─── Follow-ups ────────────────────────────────────────────────────────────────

class FollowUpCreate(BaseModel):
    patient_id: int
    referral_id: Optional[int] = None
    due_date: Optional[datetime] = None
    days_from_now: int = Field(default=3, ge=0, le=90)
    notes: Optional[str] = None
    reassessment_needed: bool = False


class FollowUpUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None
    due_date: Optional[datetime] = None
    reminder_sent: Optional[bool] = None
    reassessment_needed: Optional[bool] = None
    symptoms_worsened: Optional[bool] = None
    outcome: Optional[str] = None


# ─── Offline Sync ──────────────────────────────────────────────────────────────

class OfflineSyncBatch(BaseModel):
    patients: List[Dict[str, Any]] = Field(default_factory=list)
    assessments: List[Dict[str, Any]] = Field(default_factory=list)
    referrals: List[Dict[str, Any]] = Field(default_factory=list)
    device_label: Optional[str] = Field(default="Browser LocalStorage Queue")
