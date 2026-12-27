import React, { useEffect, useState } from 'react'
import { CalendarCheck2, CheckCircle2, Loader2, ShieldAlert, Sparkles, X } from 'lucide-react'
import { api } from '../services/api'
import { useLanguage } from '../context/LanguageContext'
import DisclaimerBanner from './DisclaimerBanner'
import UrgencyBadge from './UrgencyBadge'

export default function DemoWorkflowModal({ open, onClose }) {
  const { language } = useLanguage()
  const [data, setData] = useState(null)
  const [visibleSteps, setVisibleSteps] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) {
      setVisibleSteps(0)
      return
    }
    setLoading(true)
    setError('')
    setData(null)
    setVisibleSteps(0)
    api
      .runDemoWorkflow(language)
      .then((res) => {
        setData(res)
        setVisibleSteps(1)
      })
      .catch((err) => setError(err.message || 'Could not execute demo workflow.'))
      .finally(() => setLoading(false))
  }, [open, language])

  // Animate step-by-step live progression once backend returns the real timeline
  useEffect(() => {
    if (!data || !open) return
    const total = data.timeline?.length || 0
    if (visibleSteps >= total) return
    const timer = setTimeout(() => setVisibleSteps((v) => v + 1), 650)
    return () => clearTimeout(timer)
  }, [data, visibleSteps, open])

  if (!open) return null

  const totalSteps = data?.timeline?.length || 10
  const complete = Boolean(data) && visibleSteps >= totalSteps
  const topFac = data?.assessment?.top_facilities?.[0]
  const nearestFac = data?.assessment?.nearest_facility
  const nearestRisk = data?.nearest_risk

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 840 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="One-Click Multi-Agent Demo Workflow">
        <div className="flex-between" style={{ marginBottom: '0.85rem' }}>
          <h2 className="flex-center" style={{ margin: 0, fontSize: '1.3rem', color: 'var(--green-900)' }}>
            <Sparkles size={22} color="var(--blue-700)" /> Live One-Click Multi-Agent Demo
          </h2>
          <button className="btn btn-sm btn-outline" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <DisclaimerBanner showSimulated />

        {loading && (
          <div style={{ padding: '2.5rem', textAlign: 'center' }}>
            <Loader2 size={28} color="var(--green-700)" style={{ animation: 'spin 1s linear infinite' }} />
            <p style={{ marginTop: 10, fontWeight: 600 }}>Executing real LangGraph multi-agent workflow on FastAPI backend...</p>
          </div>
        )}

        {error && <div className="card-emergency" style={{ padding: '1rem', borderRadius: 12, marginTop: '1rem' }}>{error}</div>}

        {data && !loading && (
          <div style={{ marginTop: '1rem' }}>
            {/* Progress Header */}
            <div className="card-soft-blue" style={{ padding: '0.85rem 1rem', borderRadius: 12, border: '1px solid var(--blue-100)', marginBottom: '1rem' }}>
              <div className="flex-between" style={{ marginBottom: 6 }}>
                <span>
                  <strong>Demo Patient:</strong> {data.patient?.full_name} (Age {data.patient?.age}, {data.patient?.village}) • Fever, Cough, Breathing Difficulty (SpO2 91%)
                </span>
                <span className="badge badge-blue">
                  Step {Math.min(visibleSteps, totalSteps)} / {totalSteps}
                </span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${(Math.min(visibleSteps, totalSteps) / totalSteps) * 100}%` }} />
              </div>
            </div>

            {/* Animated Timeline */}
            <div className="timeline">
              {data.timeline?.slice(0, visibleSteps).map((step, idx) => {
                const isWorkingNow = !complete && idx === visibleSteps - 1
                return (
                  <div key={step.step} className="timeline-item">
                    <span className={`timeline-dot ${isWorkingNow ? 'blue' : step.status === 'WARNING' ? 'warn' : ''}`} />
                    <div className={`card ${isWorkingNow ? 'step-active-glow' : ''}`} style={{ padding: '0.75rem 0.95rem' }}>
                      <div className="flex-between">
                        <strong>
                          Step {step.step}: {step.title}
                        </strong>
                        <span className="badge badge-neutral">
                          {isWorkingNow ? 'Working...' : step.agent}
                        </span>
                      </div>
                      <p style={{ margin: '0.3rem 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>{step.detail}</p>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Final Summary Card after animation finishes */}
            {complete && (
              <div className="card card-soft-green" style={{ marginTop: '1.2rem', border: '2px solid var(--green-600)' }}>
                <div className="flex-between" style={{ marginBottom: '0.65rem' }}>
                  <h3 className="flex-center" style={{ margin: 0, color: 'var(--green-950)' }}>
                    <CheckCircle2 size={20} color="var(--green-700)" /> Workflow Complete — Final Outcome
                  </h3>
                  <span className="sim-badge">SIMULATED DEMO DATA</span>
                </div>

                <div className="grid-2" style={{ gap: '0.75rem' }}>
                  <div className="card" style={{ padding: '0.8rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>RECOMMENDED FACILITY (NOT JUST NEAREST)</div>
                    <div style={{ fontWeight: 800, color: 'var(--green-900)', marginTop: 2 }}>{topFac?.name}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {topFac?.distance_km} km • Score <b>{topFac?.suitability_score}/100</b> (beat {nearestFac?.name} at {nearestFac?.distance_km} km, score {nearestFac?.suitability_score})
                    </div>
                  </div>
                  <div className="card" style={{ padding: '0.8rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>REFERRAL STATUS & RISK</div>
                    <div className="flex flex-wrap" style={{ gap: '0.4rem', marginTop: 4 }}>
                      <span className="badge badge-blue">{data.referral_code}</span>
                      <UrgencyBadge level="ACCEPTED" />
                      {nearestRisk && (
                        <span className="badge badge-high">
                          <ShieldAlert size={12} /> Nearest Risk: {nearestRisk.failure_risk}
                        </span>
                      )}
                    </div>
                    <div className="flex-center" style={{ fontSize: '0.82rem', color: 'var(--green-900)', marginTop: 6, fontWeight: 600 }}>
                      <CalendarCheck2 size={14} /> Follow-up Due: {data.followup_due}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex-between" style={{ marginTop: '1rem' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {complete ? 'Real referral, risk check & follow-up saved in database.' : 'Replaying real backend agent execution...'}
              </span>
              <div className="flex" style={{ gap: '0.5rem' }}>
                {!complete && (
                  <button className="btn btn-sm btn-outline" onClick={() => setVisibleSteps(totalSteps)}>
                    Skip Animation
                  </button>
                )}
                <button className="btn btn-primary" onClick={onClose}>Done</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
