"""Authentication routes: register, login, current user."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from config import settings
from database import get_db
from models.db_models import Patient, User
from schemas.schemas import AuthResponse, LoginRequest, RegisterRequest, UserOut
from utils.geo import get_village_coords
from utils.security import create_access_token, get_current_user, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user = User(
        full_name=payload.full_name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        phone=payload.phone,
        village=payload.village or "Muradnagar",
        preferred_language=payload.preferred_language or "en",
        is_active=True,
        is_demo=False,
    )
    db.add(user)
    db.flush()

    patient_id = None
    if user.role == "patient":
        lat, lon = get_village_coords(user.village)
        patient = Patient(
            user_id=user.id,
            created_by_id=user.id,
            full_name=user.full_name,
            age=payload.age or 30,
            gender=payload.gender or "Other",
            village=user.village or "Muradnagar",
            phone=user.phone,
            preferred_language=user.preferred_language,
            latitude=lat,
            longitude=lon,
            is_demo=False,
        )
        db.add(patient)
        db.flush()
        patient_id = patient.id

    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.role, user.email)
    return AuthResponse(access_token=token, user=UserOut.model_validate(user), patient_id=patient_id)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated. Contact administrator.")

    patient = db.query(Patient).filter(Patient.user_id == user.id).first()
    token = create_access_token(user.id, user.role, user.email)
    return AuthResponse(
        access_token=token,
        user=UserOut.model_validate(user),
        patient_id=patient.id if patient else None,
    )


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
    return {
        "user": UserOut.model_validate(current_user),
        "patient_id": patient.id if patient else None,
    }


@router.get("/demo-accounts")
def get_demo_accounts_info():
    """Return configured demo account emails (never exposes production secrets)."""
    if not settings.DEMO_MODE:
        return {"enabled": False, "accounts": []}
    return {
        "enabled": True,
        "notice": "Demo Mode prototype accounts (configured via backend environment variables).",
        "accounts": [
            {"role": "patient", "label": "Patient Demo", "email": settings.DEMO_PATIENT_EMAIL, "password": settings.DEMO_PATIENT_PASSWORD},
            {"role": "worker", "label": "Healthcare Worker Demo", "email": settings.DEMO_WORKER_EMAIL, "password": settings.DEMO_WORKER_PASSWORD},
            {"role": "admin", "label": "Admin Demo", "email": settings.DEMO_ADMIN_EMAIL, "password": settings.DEMO_ADMIN_PASSWORD},
        ],
    }
