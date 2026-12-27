import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  Building2,
  CalendarCheck2,
  GitBranch,
  HeartPulse,
  Sparkles,
} from 'lucide-react'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { formatDate } from '../../utils/formatters'
import UrgencyBadge from '../../components/UrgencyBadge'
import DemoWorkflowModal from '../../components/DemoWorkflowModal'
import DisclaimerBanner from '../../components/DisclaimerBanner'

const VERTICAL_STAGES = [
  { key: 'PENDING', label: 'Referral Created' },
  { key: 'SENT', label: 'Referral Sent' },
  { key: 'ACCEPTED', label: 'Facility Accepted' },
  { key: 'IN TRANSIT', label: 'In Transit' },
  { key: 'IN TREATMENT', label: 'Treatment' },
  { key: 'COMPLETED', label: 'Follow-up' },
]

export default function PatientDashboard() {
  const { user, patientId } = useAuth()
  const [assessments, setAssessments] = useState([])
  const [referrals, setReferrals] = useState([])
  const [followups, setFollowups] = useState([])
  const [demoOpen, setDemoOpen] = useState(false)

  useEffect(() => {
    api.getAssessments().then(setAssessments).catch(() => {})
    api.getReferrals().then(setReferrals).catch(() => {})
    api.getFollowups().then(setFollowups).catch(() => {})
  }, [patientId])

  const latest = assessments[0]
  const activeRef = referrals[0]
  const nextFu = followups.find((f) => f.status !== 'COMPLETED') || followups[0]
  const topRecName = latest?.recommended_facilities?.[0]?.name || activeRef?.target_facility_name || 'Run AI Assessment'
  const stageIdx = activeRef ? VERTICAL_STAGES.findIndex((s) => s.key === activeRef.status) : -1

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Patient Health Dashboard</h1>
          <p className="page-subtitle">Welcome back, {user?.full_name} • Village: {user?.village || 'Muradnagar'}</p>
        </div>
        <div className="flex flex-wrap" style={{ gap: '0.5rem' }}>
          <button className="btn btn-soft" onClick={() => setDemoOpen(true)}>
            <Sparkles size={16} /> Run One-Click Demo
          </button>
          <Link to="/patient/assessment" className="btn btn-primary">
            <Activity size={16} /> New AI Assessment
          </Link>
        </div>
      </div>

      <DisclaimerBanner showSimulated />

      {/* Top 3 Core Status Cards */}
      <div className="grid-3" style={{ marginTop: '1.25rem' }}>
        <div className="card" style={{ borderTop: '4px solid var(--green-700)' }}>
          <div className="flex-between">
            <span className="stat-label">Risk Status (Triage)</span>
            <HeartPulse size={18} color="var(--green-800)" />
          </div>
          <div style={{ marginTop: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {latest ? <UrgencyBadge level={latest.urgency_level} /> : <span className="badge badge-neutral">Not assessed</span>}
            {latest && <strong style={{ fontSize: '1.2rem', color: 'var(--green-950)' }}>{latest.urgency_score}/100</strong>}
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.45rem 0 0' }}>
            Non-diagnostic urgency assessment
          </p>
        </div>

        <div className="card" style={{ borderTop: '4px solid var(--blue-700)' }}>
          <div className="flex-between">
            <span className="stat-label">Recommended Facility</span>
            <Building2 size={18} color="var(--blue-700)" />
          </div>
          <div style={{ fontWeight: 800, fontSize: '1.06rem', color: 'var(--green-950)', marginTop: '0.5rem' }}>
            {topRecName}
          </div>
          <Link to="/patient/recommended" style={{ fontSize: '0.8rem', fontWeight: 700, display: 'inline-block', marginTop: 4 }}>
            Compare Top 3 Facilities →
          </Link>
        </div>

        <div className="card" style={{ borderTop: '4px solid #0f766e' }}>
          <div className="flex-between">
            <span className="stat-label">Active Referral</span>
            <GitBranch size={18} color="#0f766e" />
          </div>
          {activeRef ? (
            <>
              <div style={{ fontWeight: 800, fontSize: '1.06rem', marginTop: '0.45rem' }}>{activeRef.referral_code}</div>
              <div className="flex flex-wrap" style={{ gap: '0.35rem', marginTop: 4 }}>
                <UrgencyBadge level={activeRef.status} />
                <UrgencyBadge level={activeRef.failure_risk} label={`Risk: ${activeRef.failure_risk}`} />
              </div>
            </>
          ) : (
            <div style={{ marginTop: '0.5rem', color: 'var(--text-muted)', fontSize: '0.88rem' }}>No active referral yet</div>
          )}
        </div>
      </div>

      {/* Main 3-Panel Overview */}
      <div className="grid-3" style={{ marginTop: '1.25rem' }}>
        <div className="card">
          <h3>Health Overview</h3>
          <div className="stack" style={{ gap: '0.5rem', marginTop: '0.6rem', fontSize: '0.88rem' }}>
            <div className="compare-metric"><span>Total Assessments</span><strong>{assessments.length}</strong></div>
            <div className="compare-metric"><span>Active Referrals</span><strong>{referrals.length}</strong></div>
            <div className="compare-metric"><span>Follow-up Records</span><strong>{followups.length}</strong></div>
            <div className="compare-metric"><span>Latest SpO2</span><strong>{latest?.spo2 != null ? `${latest.spo2}%` : '—'}</strong></div>
            <div className="compare-metric"><span>Latest Temp</span><strong>{latest?.temperature != null ? `${latest.temperature}°F` : '—'}</strong></div>
          </div>
        </div>

        <div className="card">
          <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
            <h3 style={{ margin: 0 }}>Referral Timeline</h3>
            <Link to="/patient/referrals" style={{ fontSize: '0.8rem', fontWeight: 700 }}>Details →</Link>
          </div>
          <div className="v-timeline">
            {VERTICAL_STAGES.map((st, idx) => {
              const isDone = stageIdx > idx
              const isCurr = stageIdx === idx
              return (
                <div key={st.key} className="v-timeline-step">
                  <div className="v-timeline-rail">
                    <span className={`v-timeline-circle ${isDone ? 'done' : isCurr ? 'current' : ''}`}>
                      {isDone ? '✓' : idx + 1}
                    </span>
                    {idx < VERTICAL_STAGES.length - 1 && (
                      <span className={`v-timeline-line ${isDone ? 'done' : ''}`} />
                    )}
                  </div>
                  <div style={{ fontSize: '0.84rem', fontWeight: isCurr ? 800 : 600, color: isCurr ? 'var(--blue-800)' : isDone ? 'var(--green-900)' : 'var(--text-soft)', paddingTop: 2 }}>
                    {st.label}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="card card-soft-green">
          <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
            <h3 className="flex-center" style={{ margin: 0 }}><CalendarCheck2 size={18} color="var(--green-800)" /> Upcoming Follow-up</h3>
          </div>
          {nextFu ? (
            <div className="card" style={{ background: '#fff', marginTop: '0.5rem' }}>
              <div className="flex-between">
                <strong>Due: {formatDate(nextFu.due_date)}</strong>
                <UrgencyBadge level={nextFu.status} />
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.45rem 0' }}>{nextFu.notes}</p>
              <Link to="/patient/followups" className="btn btn-sm btn-primary" style={{ width: '100%' }}>
                View / Reassess Follow-up
              </Link>
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No follow-up scheduled yet.</p>
          )}
        </div>
      </div>

      <DemoWorkflowModal open={demoOpen} onClose={() => setDemoOpen(false)} />
    </div>
  )
}
