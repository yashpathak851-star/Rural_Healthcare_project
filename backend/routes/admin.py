"""Admin management routes: users, demo data reset."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models.db_models import User
from schemas.schemas import UserOut, UserUpdateAdmin
from services.seed_service import seed_database
from utils.security import require_roles

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/users")
def list_users(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [UserOut.model_validate(u) for u in users]


@router.put("/users/{user_id}")
def update_user(
    user_id: int,
    payload: UserUpdateAdmin,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.post("/reset-demo")
def reset_demo_data(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    res = seed_database(db, force=True)
    return {"message": "Demo Mode data reset successfully.", **res}
