import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  Ambulance,
  ArrowRight,
  Bot,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  GitBranch,
  MapPin,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import AgentNetwork from '../../components/AgentNetwork'
import DemoWorkflowModal from '../../components/DemoWorkflowModal'
import DisclaimerBanner from '../../components/DisclaimerBanner'

export default function Home() {
  const { t } = useLanguage()
  const [demoOpen, setDemoOpen] = useState(false)

  const workflowNodes = [
    { icon: Users, label: 'Patient' },
    { icon: Bot, label: 'AI Agents' },
    { icon: UserCheck, label: 'Healthcare Worker' },
    { icon: Building2, label: 'Right Facility' },
    { icon: GitBranch, label: 'Referral' },
    { icon: CalendarCheck2, label: 'Follow-up' },
  ]

  const comparisonRows = [
    { label: 'Distance from Muradnagar', near: '3.4 km (Nearest)', best: '12.4 km (~25 min)' },
    { label: 'Specialist Availability', near: 'None on duty', best: 'Pulmonologist + ICU ✓', good: true },
    { label: 'Emergency Support', near: 'Not available', best: '24×7 Emergency & O₂ ✓', good: true },
    { label: 'Current Workload', near: '88% full (BUSY)', best: '47% occupied ✓', good: true },
    { label: 'Transport Availability', near: 'No ambulance', best: 'Ambulance + Paved NH-34 ✓', good: true },
  ]

  return (
    <div>
      {/* Clean Modern Light Hero with Rural Indian Healthcare Visual */}
      <section className="hero-modern">
        <div className="container">
          <div className="hero-grid">
            <div>
              <div className="hero-eyebrow">
                <Stethoscope size={15} /> {t('tagline')} • 12-Agent Platform
              </div>
              <h1>{t('heroTitle')}</h1>
              <p className="hero-lead">{t('heroSubtitle')}</p>

              {/* Prominent One-Click Demo CTA */}
              <div className="flex flex-wrap" style={{ gap: '0.7rem', marginBottom: '0.9rem' }}>
                <button
                  className="btn btn-lg btn-primary"
                  style={{ boxShadow: '0 10px 24px rgba(22, 101, 52, 0.24)' }}
                  onClick={() => setDemoOpen(true)}
                >
                  <Sparkles size={19} /> Run One-Click Demo
                </button>
                <Link to="/patient/assessment" className="btn btn-lg btn-blue">
                  {t('checkSymptoms')} <ArrowRight size={18} />
                </Link>
              </div>

              <div className="flex flex-wrap" style={{ gap: '0.55rem' }}>
                <Link to="/facilities" className="btn btn-outline">
                  <MapPin size={16} /> {t('findHealthcare')}
                </Link>
                <Link to="/how-it-works" className="btn btn-outline">
                  {t('exploreHow')}
                </Link>
                <Link to="/login" className="btn btn-soft">
                  {t('signIn')}
                </Link>
              </div>

              <div className="flex flex-wrap" style={{ gap: '1rem', marginTop: '1.15rem', fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                <span className="flex-center"><CheckCircle2 size={15} color="var(--green-700)" /> 10 Indian Languages</span>
                <span className="flex-center"><CheckCircle2 size={15} color="var(--green-700)" /> Voice + Offline Ready</span>
                <span className="flex-center"><ShieldCheck size={15} color="var(--blue-700)" /> Non-Diagnostic Support</span>
              </div>
            </div>

            <div className="hero-visual-wrap">
              <div className="hero-visual-card">
                <img
                  src="/hero-rural-care.svg"
                  alt="Rural Indian healthcare worker consulting a village family using a digital tablet"
                />
              </div>

              <div className="hero-float-pill top">
                <span className="pulse-dot" />
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--green-950)' }}>LangGraph Active</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>12 Coordinated Agents</div>
                </div>
              </div>

              <div className="hero-float-pill bottom">
                <Ambulance size={18} color="var(--blue-700)" />
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--green-950)' }}>Ghaziabad, UP (Demo)</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Simulated Right Care Score</div>
                </div>
              </div>
            </div>
          </div>

          {/* Connected Workflow Ribbon Directly Below Hero */}
          <div className="workflow-ribbon" style={{ marginTop: '2rem' }} aria-label="RuralCare AI coordination flow">
            {workflowNodes.map((n, i) => {
              const Icon = n.icon
              return (
                <React.Fragment key={n.label}>
                  <div className="workflow-ribbon-node">
                    <span className="workflow-ribbon-icon">
                      <Icon size={17} />
                    </span>
                    <span>{n.label}</span>
                  </div>
                  {i < workflowNodes.length - 1 && (
                    <span className="workflow-ribbon-arrow" aria-hidden="true">→</span>
                  )}
                </React.Fragment>
              )
            })}
          </div>
        </div>
      </section>

      <section className="container page" style={{ paddingTop: '2rem' }}>
        <DisclaimerBanner showSimulated />

        {/* Compact "Why Not Just the Nearest Hospital?" Comparison */}
        <div style={{ marginTop: '2rem' }}>
          <div className="flex-between" style={{ marginBottom: '1rem' }}>
            <div>
              <span className="badge badge-blue" style={{ marginBottom: 4 }}>Core Differentiator</span>
              <h2 style={{ margin: 0, color: 'var(--green-950)' }}>Why Not Just the Nearest Hospital?</h2>
              <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                For an age 58 patient with fever, cough & breathing difficulty (SpO2 91%), distance alone can delay life-saving care.
              </p>
            </div>
            <button className="btn btn-primary" onClick={() => setDemoOpen(true)}>
              <Sparkles size={16} /> Test This Case Live
            </button>
          </div>

          <div className="compare-grid">
            <div className="compare-card">
              <div className="flex-between" style={{ marginBottom: '0.65rem' }}>
                <div>
                  <span className="badge badge-medium">Nearest Facility (Demo)</span>
                  <h3 style={{ margin: '0.35rem 0 0', fontSize: '1.12rem' }}>Muradnagar Rural PHC (Demo)</h3>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#b45309', lineHeight: 1 }}>28.6</div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)' }}>SUITABILITY</div>
                </div>
              </div>
              {comparisonRows.map((row) => (
                <div key={row.label} className="compare-metric">
                  <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
                  <span className="flex-center" style={{ fontWeight: 600, color: '#9a3412', fontSize: '0.84rem' }}>
                    <XCircle size={14} /> {row.near}
                  </span>
                </div>
              ))}
            </div>

            <div className="compare-vs">VS</div>

            <div className="compare-card winner">
              <div className="flex-between" style={{ marginBottom: '0.65rem' }}>
                <div>
                  <span className="badge badge-low">✓ AI Recommended Care (Demo)</span>
                  <h3 style={{ margin: '0.35rem 0 0', fontSize: '1.12rem', color: 'var(--green-950)' }}>
                    Ghaziabad District General Hospital (Demo)
                  </h3>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.55rem', fontWeight: 800, color: 'var(--green-800)', lineHeight: 1 }}>94.4</div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--green-800)' }}>SUITABILITY</div>
                </div>
              </div>
              {comparisonRows.map((row) => (
                <div key={row.label} className="compare-metric">
                  <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
                  <span className="flex-center" style={{ fontWeight: 700, color: 'var(--green-900)', fontSize: '0.84rem' }}>
                    <CheckCircle2 size={14} color="var(--green-700)" /> {row.best}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)', marginTop: '0.5rem', textAlign: 'right' }}>
            Representative Ghaziabad district scenario powered by live scoring engine • SIMULATED DEMO DATA (not verified real-time availability)
          </div>
        </div>

        {/* Interactive Hub-and-Spoke AI Agent Network */}
        <div style={{ marginTop: '2.5rem' }}>
          <AgentNetwork />
        </div>

        {/* Role Portals Strip */}
        <div className="grid-3" style={{ marginTop: '2rem' }}>
          <div className="card card-hover card-soft-green">
            <h3>For Patients & Families</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Enter symptoms by text or voice in 10 languages, view urgency safely, compare top 3 facilities, and track referrals.
            </p>
            <Link to="/patient/assessment" className="btn btn-sm btn-primary">Open Assessment →</Link>
          </div>
          <div className="card card-hover card-soft-green">
            <h3>For Healthcare Workers</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Manage village patients, record vitals (Temp, Pulse, SpO2, BP), reroute high-risk referrals, and use Offline Sync.
            </p>
            <Link to="/login" className="btn btn-sm btn-primary">Worker Portal →</Link>
          </div>
          <div className="card card-hover card-soft-blue">
            <h3>For District Admins</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Monitor village health trends, workloads, referral acceptance/failure rates, and the live 12-agent Command Center.
            </p>
            <Link to="/login" className="btn btn-sm btn-blue">Admin Analytics →</Link>
          </div>
        </div>
      </section>

      <DemoWorkflowModal open={demoOpen} onClose={() => setDemoOpen(false)} />
    </div>
  )
}
