"""Analytics endpoints powered by Health Analytics Agent."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from agents.analytics_agent import analytics_agent
from database import get_db

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/dashboard")
def dashboard_analytics(db: Session = Depends(get_db)):
    return analytics_agent.get_dashboard_summary(db)


@router.get("/referrals")
def referral_analytics(db: Session = Depends(get_db)):
    return analytics_agent.get_referral_analytics(db)


@router.get("/facilities")
def facility_analytics(db: Session = Depends(get_db)):
    return analytics_agent.get_facility_analytics(db)


@router.get("/risk")
def risk_analytics(db: Session = Depends(get_db)):
    return analytics_agent.get_risk_analytics(db)
