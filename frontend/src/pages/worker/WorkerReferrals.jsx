import React, { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { ALL_REFERRAL_STATUSES } from '../../utils/formatters'
import StatusTimeline from '../../components/StatusTimeline'
import UrgencyBadge from '../../components/UrgencyBadge'

export default function WorkerReferrals() {
  const [referrals, setReferrals] = useState([])
  const [msg, setMsg] = useState('')

  const load = () => api.getReferrals().then(setReferrals).catch(() => {})
  useEffect(() => { load() }, [])

  const updateStatus = async (ref, newStatus, targetFacilityId = null) => {
    try {
      await api.updateReferralStatus(ref.id, {
        status: newStatus,
        notes: targetFacilityId ? 'Rerouted to recommended alternative facility due to risk.' : `Updated to ${newStatus} by healthcare worker.`,
        target_facility_id: targetFacilityId || undefined,
      })
      setMsg(`Referral ${ref.referral_code} updated to ${newStatus}.`)
      load()
    } catch (err) {
      setMsg(err.message)
    }
  }

  return (
    <div className="portal-inner">
      <div className="page-header">
        <div>
          <h1 className="page-title">Referral Coordination Center</h1>
          <p className="page-subtitle">Update statuses, review failure-risk predictions, and reroute high-risk cases to safer backups</p>
        </div>
      </div>

      {msg && <div className="card card-soft-green" style={{ marginBottom: '1rem', fontWeight: 600 }}>{msg}</div>}

      <div className="stack">
        {referrals.map((r) => (
          <div key={r.id} className="card">
            <div className="flex-between" style={{ marginBottom: '0.55rem' }}>
              <div>
                <h3 style={{ margin: 0 }}>{r.referral_code} — {r.patient_name} (Age {r.patient_age})</h3>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Target: <strong>{r.target_facility_name}</strong> • {r.distance_km ?? '—'} km (~{r.estimated_travel_minutes ?? '—'} min)
                </div>
              </div>
              <div className="flex flex-wrap" style={{ gap: '0.4rem' }}>
                <UrgencyBadge level={r.priority} />
                <UrgencyBadge level={r.failure_risk} label={`Failure Risk: ${r.failure_risk} (${r.failure_risk_score})`} />
              </div>
            </div>

            <StatusTimeline status={r.status} />
            <p style={{ margin: '0.6rem 0', fontSize: '0.88rem' }}>{r.reason}</p>

            {r.failure_risk === 'HIGH' && r.alternative_facility_id && (
              <div className="card-emergency" style={{ padding: '0.7rem', borderRadius: 10, marginBottom: '0.7rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.85rem' }}>
                  <strong>HIGH delay risk!</strong> Suggested backup: <strong>{r.alternative_facility_name}</strong>
                </span>
                <button className="btn btn-sm btn-primary" onClick={() => updateStatus(r, 'SENT', r.alternative_facility_id)}>
                  Reroute to Alternative →
                </button>
              </div>
            )}

            <div className="flex flex-wrap" style={{ gap: '0.4rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Update Status:</span>
              {ALL_REFERRAL_STATUSES.map((st) => (
                <button
                  key={st}
                  className={`btn btn-sm ${r.status === st ? 'btn-blue' : 'btn-outline'}`}
                  onClick={() => updateStatus(r, st)}
                  disabled={r.status === st}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
