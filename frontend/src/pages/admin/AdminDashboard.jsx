import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
import { Bot, RefreshCw } from 'lucide-react'
import { api } from '../../services/api'
import AgentNetwork from '../../components/AgentNetwork'
import DisclaimerBanner from '../../components/DisclaimerBanner'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend)

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null)
  const [refStats, setRefStats] = useState(null)
  const [facStats, setFacStats] = useState(null)
  const [msg, setMsg] = useState('')

  const load = () => {
    api.analyticsDashboard().then(setSummary).catch(() => {})
    api.analyticsReferrals().then(setRefStats).catch(() => {})
    api.analyticsFacilities().then(setFacStats).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const resetDemo = async () => {
    if (!window.confirm('Reset Demo Mode database back to default realistic sample data?')) return
    try {
      await api.adminResetDemo()
      setMsg('Demo Mode data reset successfully!')
      load()
    } catch (err) {
      setMsg(err.message)
    }
  }

  const trendData = refStats?.timeline
    ? {
        labels: refStats.timeline.map((t) => t.period),
        datasets: [
          { label: 'Created', data: refStats.timeline.map((t) => t.created), borderColor: '#1d4ed8', backgroundColor: '#1d4ed8' },
          { label: 'Accepted', data: refStats.timeline.map((t) => t.accepted), borderColor: '#15803d', backgroundColor: '#15803d' },
          { label: 'Failed / Delay', data: refStats.timeline.map((t) => t.failed), borderColor: '#dc2626', backgroundColor: '#dc2626' },
        ],
      }
    : null

  const villageData = summary?.village_cases
    ? {
        labels: summary.village_cases.map((v) => v.village),
        datasets: [
          { label: 'Total Cases', data: summary.village_cases.map((v) => v.total_cases), backgroundColor: '#166534', borderRadius: 6 },
          { label: 'High-Risk', data: summary.village_cases.map((v) => v.high_risk_cases), backgroundColor: '#dc2626', borderRadius: 6 },
        ],
      }
    : null

  const workloadData = facStats?.facilities
    ? {
        labels: facStats.facilities.slice(0, 8).map((f) => f.name.split(' ').slice(0, 2).join(' ')),
        datasets: [
          {
            label: 'Workload (%)',
            data: facStats.facilities.slice(0, 8).map((f) => f.workload_percent),
            backgroundColor: facStats.facilities.slice(0, 8).map((f) =>
              f.workload_percent >= 80 ? '#dc2626' : f.workload_percent >= 65 ? '#f59e0b' : '#166534'
            ),
            borderRadius: 6,
          },
        ],
      }
    : null

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Analytics Dashboard</h1>
          <p className="page-subtitle">Real-time district KPIs, referral trends, village cases, workload & 12-agent network</p>
        </div>
        <div className="flex flex-wrap" style={{ gap: '0.5rem' }}>
          <Link to="/admin/agents" className="btn btn-blue"><Bot size={16} /> Full Command Center</Link>
          <button className="btn btn-outline" onClick={resetDemo}><RefreshCw size={15} /> Reset Demo Data</button>
        </div>
      </div>

      <DisclaimerBanner showSimulated />
      {msg && <div className="card card-soft-green" style={{ marginTop: '0.9rem', fontWeight: 600 }}>{msg}</div>}

      <div className="grid-4" style={{ marginTop: '1.25rem' }}>
        <div className="stat-card" style={{ borderTop: '4px solid var(--green-700)' }}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{summary?.totals?.patients ?? '—'}</div>
        </div>
        <div className="stat-card" style={{ borderTop: '4px solid var(--blue-700)' }}>
          <div className="stat-label">Active Referrals</div>
          <div className="stat-value">{summary?.totals?.referrals ?? '—'}</div>
        </div>
        <div className="stat-card" style={{ borderTop: '4px solid #0f766e' }}>
          <div className="stat-label">Acceptance Rate</div>
          <div className="stat-value">{summary?.kpis?.referral_acceptance_rate ?? '—'}%</div>
        </div>
        <div className="stat-card" style={{ borderTop: '4px solid var(--red-600)' }}>
          <div className="stat-label">Failure / Delay Rate</div>
          <div className="stat-value" style={{ color: 'var(--red-600)' }}>{summary?.kpis?.referral_failure_risk_rate ?? '—'}%</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: '1.25rem' }}>
        <div className="card">
          <h3>Referral Trends (Weekly)</h3>
          {trendData ? <Line data={trendData} options={{ responsive: true }} /> : <div>Loading chart...</div>}
        </div>
        <div className="card">
          <h3>Village-wise Cases & High-Risk Cases</h3>
          {villageData ? <Bar data={villageData} options={{ responsive: true }} /> : <div>Loading chart...</div>}
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.25rem' }}>
        <h3>Facility Workload (%)</h3>
        {workloadData ? <Bar data={workloadData} options={{ responsive: true }} /> : <div>Loading chart...</div>}
      </div>

      <div style={{ marginTop: '1.5rem' }}>
        <AgentNetwork compact />
      </div>
    </div>
  )
}
