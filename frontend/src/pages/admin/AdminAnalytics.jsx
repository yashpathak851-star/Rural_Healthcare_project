import React, { useEffect, useState } from 'react'
import { Bar, Line } from 'react-chartjs-2'
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js'
import { api } from '../../services/api'
import DisclaimerBanner from '../../components/DisclaimerBanner'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend)

export default function AdminAnalytics() {
  const [dash, setDash] = useState(null)
  const [refA, setRefA] = useState(null)
  const [facA, setFacA] = useState(null)
  const [riskA, setRiskA] = useState(null)

  useEffect(() => {
    api.analyticsDashboard().then(setDash).catch(() => {})
    api.analyticsReferrals().then(setRefA).catch(() => {})
    api.analyticsFacilities().then(setFacA).catch(() => {})
    api.analyticsRisk().then(setRiskA).catch(() => {})
  }, [])

  const trendData = refA?.timeline
    ? {
        labels: refA.timeline.map((t) => t.period),
        datasets: [
          { label: 'Referrals Created', data: refA.timeline.map((t) => t.created), borderColor: '#1d4ed8', backgroundColor: '#1d4ed8' },
          { label: 'Accepted', data: refA.timeline.map((t) => t.accepted), borderColor: '#15803d', backgroundColor: '#15803d' },
          { label: 'Failed / Delayed', data: refA.timeline.map((t) => t.failed), borderColor: '#dc2626', backgroundColor: '#dc2626' },
        ],
      }
    : null

  const workloadData = facA?.facilities
    ? {
        labels: facA.facilities.slice(0, 10).map((f) => f.name.split(' ').slice(0, 2).join(' ')),
        datasets: [
          {
            label: 'Bed Workload (%)',
            data: facA.facilities.slice(0, 10).map((f) => f.workload_percent),
            backgroundColor: facA.facilities.slice(0, 10).map((f) =>
              f.workload_percent >= 80 ? '#dc2626' : f.workload_percent >= 65 ? '#f59e0b' : '#166534'
            ),
            borderRadius: 6,
          },
        ],
      }
    : null

  return (
    <div className="portal-inner">
      <div className="page-header">
        <div>
          <h1 className="page-title">Health Analytics & Trends</h1>
          <p className="page-subtitle">Powered by the Health Analytics Agent using PostgreSQL/Demo records</p>
        </div>
        <span className="sim-badge">SIMULATED DEMO INSIGHTS</span>
      </div>

      <DisclaimerBanner showSimulated />

      <div className="grid-4" style={{ marginTop: '1.25rem' }}>
        <div className="stat-card"><div className="stat-label">Acceptance Rate</div><div className="stat-value">{dash?.kpis?.referral_acceptance_rate ?? '—'}%</div></div>
        <div className="stat-card"><div className="stat-label">Failure Risk Rate</div><div className="stat-value" style={{ color: 'var(--red-600)' }}>{dash?.kpis?.referral_failure_risk_rate ?? '—'}%</div></div>
        <div className="stat-card"><div className="stat-label">Avg Referral Travel Time</div><div className="stat-value">{dash?.kpis?.avg_referral_time_minutes ?? '—'}m</div></div>
        <div className="stat-card"><div className="stat-label">Follow-up Completion</div><div className="stat-value">{dash?.kpis?.followup_completion_rate ?? '—'}%</div></div>
      </div>

      <div className="grid-2" style={{ marginTop: '1.25rem' }}>
        <div className="card">
          <h3>Weekly Referral Trends</h3>
          {trendData ? <Line data={trendData} options={{ responsive: true }} /> : <div>Loading...</div>}
        </div>
        <div className="card">
          <h3>Facility Workload (%)</h3>
          {workloadData ? <Bar data={workloadData} options={{ responsive: true }} /> : <div>Loading...</div>}
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.25rem' }}>
        <h3>Top Reported Symptoms (Village Demo Data)</h3>
        <div className="flex flex-wrap" style={{ gap: '0.5rem', marginTop: '0.5rem' }}>
          {riskA?.top_symptoms?.map((s) => (
            <span key={s.symptom} className="badge badge-blue" style={{ padding: '0.4rem 0.8rem', fontSize: '0.84rem' }}>
              {s.symptom}: {s.cases} cases
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
