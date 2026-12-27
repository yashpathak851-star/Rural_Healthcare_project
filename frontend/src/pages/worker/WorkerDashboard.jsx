import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CalendarCheck2, GitBranch, Users, WifiOff } from 'lucide-react'
import { api } from '../../services/api'
import { useOffline } from '../../context/OfflineContext'
import UrgencyBadge from '../../components/UrgencyBadge'
import DisclaimerBanner from '../../components/DisclaimerBanner'

export default function WorkerDashboard() {
  const [patients, setPatients] = useState([])
  const [referrals, setReferrals] = useState([])
  const [followups, setFollowups] = useState([])
  const { pendingCount, isOffline } = useOffline()

  useEffect(() => {
    api.getPatients().then(setPatients).catch(() => {})
    api.getReferrals().then(setReferrals).catch(() => {})
    api.getFollowups().then(setFollowups).catch(() => {})
  }, [])

  const urgentRefs = referrals.filter(
    (r) => r.emergency_alert || r.priority === 'EMERGENCY' || r.failure_risk === 'HIGH'
  )

  return (
    <div className="portal-inner">
      <div className="page-header">
        <div>
          <h1 className="page-title">Healthcare Worker Dashboard</h1>
          <p className="page-subtitle">Manage rural patients, vitals, high-risk referrals, follow-ups & offline queue</p>
        </div>
        <div className="flex flex-wrap" style={{ gap: '0.5rem' }}>
          <Link to="/worker/offline-sync" className="btn btn-outline">
            <WifiOff size={16} /> Offline Sync {pendingCount > 0 ? `(${pendingCount})` : ''}
          </Link>
          <Link to="/worker/patients" className="btn btn-primary"><Users size={16} /> Manage Patients</Link>
        </div>
      </div>

      {urgentRefs.length > 0 && <DisclaimerBanner emergency />}

      <div className="grid-4" style={{ marginTop: '1.25rem' }}>
        <div className="stat-card">
          <div className="stat-label">Registered Patients</div>
          <div className="stat-value">{patients.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">High-Risk / Emergency Alerts</div>
          <div className="stat-value" style={{ color: urgentRefs.length ? 'var(--red-600)' : 'var(--green-800)' }}>
            {urgentRefs.length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Referrals</div>
          <div className="stat-value">{referrals.filter((r) => r.status !== 'COMPLETED').length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Offline Drafts</div>
          <div className="stat-value">{pendingCount}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isOffline ? 'Offline Mode Active' : 'Online'}</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: '1.25rem' }}>
        <div className="card">
          <div className="flex-between" style={{ marginBottom: '0.75rem' }}>
            <h3 className="flex-center" style={{ margin: 0, color: 'var(--red-700)' }}>
              <AlertTriangle size={19} /> Emergency & High-Risk Alerts (Simulated)
            </h3>
            <Link to="/worker/referrals" style={{ fontSize: '0.84rem', fontWeight: 700 }}>Manage →</Link>
          </div>
          {urgentRefs.map((r) => (
            <div key={r.id} className="card-emergency" style={{ padding: '0.75rem', borderRadius: 10, marginBottom: '0.55rem' }}>
              <div className="flex-between">
                <strong>{r.referral_code} • {r.patient_name}</strong>
                <UrgencyBadge level={r.failure_risk === 'HIGH' ? 'HIGH' : r.priority} />
              </div>
              <div style={{ fontSize: '0.82rem', marginTop: 3 }}>
                → {r.target_facility_name} • Status: <b>{r.status}</b> • Failure Risk: <b>{r.failure_risk}</b>
              </div>
              {r.alternative_facility_name && (
                <div style={{ fontSize: '0.8rem', color: 'var(--green-900)', marginTop: 2 }}>
                  Suggested Backup: <strong>{r.alternative_facility_name}</strong>
                </div>
              )}
            </div>
          ))}
          {urgentRefs.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No urgent alerts right now.</p>}
        </div>

        <div className="card">
          <div className="flex-between" style={{ marginBottom: '0.75rem' }}>
            <h3 className="flex-center" style={{ margin: 0 }}>
              <CalendarCheck2 size={19} color="var(--green-800)" /> Due Follow-ups
            </h3>
            <Link to="/worker/followups" style={{ fontSize: '0.84rem', fontWeight: 700 }}>View all →</Link>
          </div>
          {followups.slice(0, 5).map((f) => (
            <div key={f.id} className="card-soft-green" style={{ padding: '0.68rem', borderRadius: 10, marginBottom: '0.5rem' }}>
              <div className="flex-between">
                <strong>{f.patient_name} ({f.patient_village})</strong>
                <UrgencyBadge level={f.status} />
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{f.notes}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.25rem' }}>
        <h3>Worker Quick Actions</h3>
        <div className="flex flex-wrap" style={{ gap: '0.6rem', marginTop: '0.5rem' }}>
          <Link to="/worker/patients" className="btn btn-primary"><Users size={16} /> Add / View Patients</Link>
          <Link to="/worker/referrals" className="btn btn-blue"><GitBranch size={16} /> Coordinate Referrals</Link>
          <Link to="/worker/followups" className="btn btn-outline"><CalendarCheck2 size={16} /> Manage Follow-ups</Link>
          <Link to="/worker/offline-sync" className="btn btn-outline"><WifiOff size={16} /> Offline Sync Queue</Link>
        </div>
      </div>
    </div>
  )
}
