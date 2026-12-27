"""Health Analytics Agent.

Computes real database-backed analytics & Demo Mode insights:
  - village-wise cases
  - referral trends over time
  - high-risk & emergency cases
  - facility workload comparison
  - referral acceptance rate & failure rate
  - average referral travel/acceptance time
  - follow-up completion rate
"""
from __future__ import annotations

from collections import Counter, defaultdict

from sqlalchemy.orm import Session

from models.db_models import AgentLog, Assessment, Facility, FollowUp, HealthTrend, Patient, Referral


class HealthAnalyticsAgent:
    AGENT_NAME = "Health Analytics Agent"

    def get_dashboard_summary(self, db: Session) -> dict:
        total_patients = db.query(Patient).count()
        total_facilities = db.query(Facility).count()
        total_assessments = db.query(Assessment).count()
        referrals = db.query(Referral).all()
        followups = db.query(FollowUp).all()
        high_risk_assessments = db.query(Assessment).filter(Assessment.urgency_level.in_(["HIGH", "EMERGENCY"])).count()
        emergency_assessments = db.query(Assessment).filter(Assessment.urgency_level == "EMERGENCY").count()

        total_refs = len(referrals)
        accepted_statuses = {"ACCEPTED", "IN TRANSIT", "IN TREATMENT", "COMPLETED"}
        accepted_count = sum(1 for r in referrals if r.status in accepted_statuses)
        rejected_or_high_risk = sum(1 for r in referrals if r.status == "REJECTED" or r.failure_risk == "HIGH")
        completed_followups = sum(1 for f in followups if f.status == "COMPLETED")
        avg_travel = round(
            sum(r.estimated_travel_minutes or 0 for r in referrals) / max(total_refs, 1), 1
        ) if total_refs else 0.0

        acceptance_rate = round((accepted_count / total_refs) * 100.0, 1) if total_refs else 0.0
        failure_rate = round((rejected_or_high_risk / total_refs) * 100.0, 1) if total_refs else 0.0
        followup_rate = round((completed_followups / len(followups)) * 100.0, 1) if followups else 0.0

        # Village-wise case distribution from HealthTrend + real Patients
        trends = db.query(HealthTrend).all()
        village_cases = defaultdict(int)
        village_high_risk = defaultdict(int)
        for t in trends:
            village_cases[t.village] += t.total_cases
            village_high_risk[t.village] += t.high_risk_cases

        return {
            "totals": {
                "patients": total_patients,
                "facilities": total_facilities,
                "assessments": total_assessments,
                "referrals": total_refs,
                "high_risk_cases": high_risk_assessments,
                "emergency_cases": emergency_assessments,
                "followups": len(followups),
                "agent_logs": db.query(AgentLog).count(),
            },
            "kpis": {
                "referral_acceptance_rate": acceptance_rate,
                "referral_failure_risk_rate": failure_rate,
                "avg_referral_time_minutes": avg_travel,
                "followup_completion_rate": followup_rate,
            },
            "village_cases": [
                {"village": v, "total_cases": c, "high_risk_cases": village_high_risk[v]}
                for v, c in sorted(village_cases.items(), key=lambda x: x[1], reverse=True)
            ],
            "is_simulated": True,
        }

    def get_referral_analytics(self, db: Session) -> dict:
        referrals = db.query(Referral).all()
        status_counts = Counter(r.status for r in referrals)
        priority_counts = Counter(r.priority for r in referrals)
        risk_counts = Counter(r.failure_risk for r in referrals)

        # Period trend from HealthTrend
        trends = db.query(HealthTrend).order_by(HealthTrend.recorded_date.asc()).all()
        by_period = defaultdict(lambda: {"created": 0, "accepted": 0, "failed": 0, "followups": 0})
        for t in trends:
            by_period[t.period_label]["created"] += t.referrals_created
            by_period[t.period_label]["accepted"] += t.referrals_accepted
            by_period[t.period_label]["failed"] += t.referrals_failed
            by_period[t.period_label]["followups"] += t.followups_completed

        return {
            "by_status": dict(status_counts),
            "by_priority": dict(priority_counts),
            "by_failure_risk": dict(risk_counts),
            "timeline": [
                {"period": k, **v} for k, v in by_period.items()
            ],
            "is_simulated": True,
        }

    def get_facility_analytics(self, db: Session) -> dict:
        facilities = db.query(Facility).order_by(Facility.workload_percent.desc()).all()
        referrals = db.query(Referral).all()
        incoming = Counter(r.target_facility_id for r in referrals)

        return {
            "facilities": [
                {
                    "id": f.id,
                    "name": f.name,
                    "facility_type": f.facility_type,
                    "workload_percent": f.workload_percent,
                    "operating_status": f.operating_status,
                    "emergency_available": f.emergency_available,
                    "acceptance_rate": f.acceptance_rate,
                    "avg_acceptance_minutes": f.avg_acceptance_minutes,
                    "incoming_referrals": incoming.get(f.id, 0),
                }
                for f in facilities
            ],
            "is_simulated": True,
        }

    def get_risk_analytics(self, db: Session) -> dict:
        assessments = db.query(Assessment).all()
        urgency_counts = Counter(a.urgency_level for a in assessments)
        trends = db.query(HealthTrend).all()
        symptom_counts = Counter()
        for t in trends:
            if t.top_symptom:
                symptom_counts[t.top_symptom] += t.total_cases

        return {
            "urgency_distribution": dict(urgency_counts),
            "top_symptoms": [
                {"symptom": s, "cases": c} for s, c in symptom_counts.most_common(6)
            ],
            "is_simulated": True,
        }


analytics_agent = HealthAnalyticsAgent()
