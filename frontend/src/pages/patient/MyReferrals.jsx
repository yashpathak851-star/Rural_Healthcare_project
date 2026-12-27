import React, { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { formatDateTime } from '../../utils/formatters'
import UrgencyBadge from '../../components/UrgencyBadge'
import DisclaimerBanner from '../../components/DisclaimerBanner'

const REFERRAL_STAGES = [
  { key: 'PENDING', label: 'Referral Created' },
  { key: 'SENT', label: 'Referral Sent' },
  { key: 'ACCEPTED', label: 'Facility Accepted' },
  { key: 'IN TRANSIT', label: 'In Transit' },
  { key: 'IN TREATMENT', label: 'Treatment' },
  { key: 'COMPLETED', label: 'Follow-up' },
]

export default function MyReferrals() {
  const [referrals, setReferrals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getReferrals().then(setReferrals).catch(() => {}).finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Referrals</h1>
          <p className="page-subtitle">Visual vertical tracking timeline, failure-risk status, and suggested backup facility</p>
        </div>
      </div>

      <DisclaimerBanner showSimulated />

      {loading && <div className="card" style={{ marginTop: '1rem' }}>Loading referrals...</div>}

      <div className="stack" style={{ marginTop: '1.25rem' }}>
        {referrals.map((r) => {
          const idx = REFERRAL_STAGES.findIndex((s) => s.key === r.status)
          const isSpecial = idx === -1
          return (
            <div key={r.id} className="card">
              <div className="grid-2" style={{ alignItems: 'start' }}>
                <div>
                  <div className="flex flex-wrap" style={{ gap: '0.4rem', marginBottom: '0.4rem' }}>
                    <span className="badge badge-blue">{r.referral_code}</span>
                    <UrgencyBadge level={r.priority} label={`Priority: ${r.priority}`} />
                    <UrgencyBadge level={r.failure_risk} label={`Risk: ${r.failure_risk} (${r.failure_risk_score})`} />
                  </div>
                  <h3 style={{ margin: '0.2rem 0', color: 'var(--green-950)' }}>{r.target_facility_name}</h3>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Created {formatDateTime(r.created_at)} • {r.distance_km ?? '—'} km (~{r.estimated_travel_minutes ?? '—'} min via {r.transport_mode || 'Auto'})
                  </div>
                  <p style={{ margin: '0.65rem 0', fontSize: '0.89rem' }}><strong>Reason:</strong> {r.reason}</p>
                  {r.failure_risk_explanation && (
                    <div className={`card ${r.failure_risk === 'HIGH' ? 'card-emergency' : 'card-soft-blue'}`} style={{ padding: '0.65rem 0.85rem', fontSize: '0.84rem' }}>
                      <strong>Risk Analysis:</strong> {r.failure_risk_explanation}
                      {r.alternative_facility_name && (
                        <div style={{ marginTop: 4 }}><strong>Suggested Alternative:</strong> {r.alternative_facility_name}</div>
                      )}
                    </div>
                  )}
                </div>

                {/* Vertical Timeline */}
                <div className="card-soft-green" style={{ padding: '1rem', borderRadius: 14 }}>
                  <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
                    <strong style={{ fontSize: '0.85rem', color: 'var(--green-950)' }}>Referral Journey</strong>
                    <UrgencyBadge level={r.status} />
                  </div>
                  <div className="v-timeline">
                    {REFERRAL_STAGES.map((st, i) => {
                      const done = !isSpecial && i < idx
                      const curr = !isSpecial && i === idx
                      return (
                        <div key={st.key} className="v-timeline-step">
                          <div className="v-timeline-rail">
                            <span className={`v-timeline-circle ${done ? 'done' : curr ? 'current' : ''}`}>
                              {done ? '✓' : i + 1}
                            </span>
                            {i < REFERRAL_STAGES.length - 1 && (
                              <span className={`v-timeline-line ${done ? 'done' : ''}`} />
                            )}
                          </div>
                          <div style={{ fontSize: '0.85rem', fontWeight: curr ? 800 : 600, color: curr ? 'var(--blue-800)' : done ? 'var(--green-900)' : 'var(--text-soft)', paddingTop: 2 }}>
                            {st.label}
                          </div>
                        </div>
                      )
                    })}
                    {isSpecial && (
                      <div className="v-timeline-step">
                        <div className="v-timeline-rail"><span className="v-timeline-circle alert">!</span></div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--red-700)', paddingTop: 2 }}>{r.status}</div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
        {!loading && referrals.length === 0 && <div className="card">No referrals yet. Run an AI Health Assessment to create one.</div>}
      </div>
    </div>
  )
}
