import React from 'react'
import { Ambulance, CheckCircle2, Clock, MapPin, Stethoscope, Users } from 'lucide-react'
import UrgencyBadge from './UrgencyBadge'

export default function FacilityCard({ facility, rank, onSelect, actionLabel = 'Select for Referral' }) {
  const score = facility.suitability_score
  const wl = Math.round(facility.workload_percent || 0)
  const wlClass = wl >= 80 ? 'danger' : wl >= 65 ? 'warn' : ''

  return (
    <div className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div className="flex-between" style={{ alignItems: 'flex-start' }}>
        <div>
          <div className="flex-center flex-wrap" style={{ gap: '0.4rem', marginBottom: '0.2rem' }}>
            {rank && <span className="badge badge-blue">#{rank} Recommended</span>}
            <UrgencyBadge level={facility.operating_status} />
            {facility.emergency_available && <span className="badge badge-low">Emergency 24x7</span>}
            <span className="sim-badge">SIMULATED</span>
          </div>
          <h3 style={{ margin: '0.25rem 0 0', fontSize: '1.08rem', color: 'var(--green-900)' }}>{facility.name}</h3>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <MapPin size={13} /> {facility.facility_type} • {facility.village}
            {facility.distance_km != null && ` • ${facility.distance_km} km`}
          </div>
        </div>
        {score != null && (
          <div
            style={{
              textAlign: 'center',
              background: score >= 75 ? 'var(--green-50)' : score >= 50 ? 'var(--amber-50)' : 'var(--red-50)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '0.4rem 0.7rem',
              minWidth: 74,
            }}
          >
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: score >= 75 ? 'var(--green-800)' : score >= 50 ? 'var(--amber-700)' : 'var(--red-700)', lineHeight: 1 }}>
              {score}
            </div>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)' }}>SUITABILITY</div>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.45rem', fontSize: '0.8rem' }}>
        <div className="flex-center">
          <Clock size={14} color="var(--blue-700)" />
          <span>~{facility.travel_minutes || facility.transport?.estimated_travel_minutes || '—'} min</span>
        </div>
        <div className="flex-center">
          <Ambulance size={14} color={facility.ambulance_available ? 'var(--green-700)' : 'var(--text-soft)'} />
          <span>{facility.ambulance_available ? 'Ambulance Yes' : 'No Ambulance'}</span>
        </div>
        <div className="flex-center">
          <Users size={14} color="var(--green-800)" />
          <span>{facility.doctors_available} Dr(s)</span>
        </div>
      </div>

      <div>
        <div className="flex-between" style={{ fontSize: '0.78rem', marginBottom: 4 }}>
          <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Workload ({wl}% beds occupied)</span>
          <span style={{ fontWeight: 700 }}>{facility.occupied_beds}/{facility.total_beds}</span>
        </div>
        <div className="progress-track">
          <div className={`progress-fill ${wlClass}`} style={{ width: `${Math.min(100, wl)}%` }} />
        </div>
      </div>

      {facility.specialists?.length > 0 && (
        <div style={{ fontSize: '0.8rem', display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <Stethoscope size={14} color="var(--green-800)" />
          {facility.specialists.slice(0, 4).map((sp) => (
            <span key={sp} className="badge badge-neutral">{sp}</span>
          ))}
        </div>
      )}

      {facility.reasons?.length > 0 && (
        <div className="card-soft-green" style={{ padding: '0.55rem 0.7rem', borderRadius: 10, fontSize: '0.79rem' }}>
          {facility.reasons.slice(0, 3).map((r, i) => (
            <div key={i} className="flex-center" style={{ gap: '0.35rem', alignItems: 'flex-start', marginBottom: 2 }}>
              <CheckCircle2 size={13} color="var(--green-700)" style={{ flexShrink: 0, marginTop: 3 }} />
              <span>{r}</span>
            </div>
          ))}
        </div>
      )}

      {onSelect && (
        <button className="btn btn-sm btn-primary" style={{ marginTop: 'auto' }} onClick={() => onSelect(facility)}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
