import React, { useState } from 'react'
import {
  Activity,
  Bot,
  Building2,
  CalendarCheck2,
  GitBranch,
  HeartPulse,
  ShieldAlert,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react'
import DemoWorkflowModal from '../../components/DemoWorkflowModal'
import DisclaimerBanner from '../../components/DisclaimerBanner'

const STEPS = [
  {
    id: 1,
    icon: Users,
    title: 'Patient Input',
    agent: 'Language & Chat/Voice Agent',
    desc: 'Enter age, symptoms, duration, severity, and optional vitals via Text or Voice in 10 languages.',
    example: 'Age 58, Muradnagar: Fever 3 days, cough, breathing difficulty. SpO2 91%, Temp 102.2°F.',
  },
  {
    id: 2,
    icon: Bot,
    title: 'AI Orchestrator',
    agent: 'AI Orchestrator (LangGraph)',
    desc: 'Coordinates specialized backend agents, maintains shared workflow state, and writes real audit logs.',
    example: 'Runs Triage → Facility Intelligence → Transport Check → Emergency Check → Referral & Follow-up.',
  },
  {
    id: 3,
    icon: Activity,
    title: 'Triage Assessment',
    agent: 'Triage Agent',
    desc: 'Assigns LOW, MEDIUM, HIGH, or EMERGENCY urgency using explainable red-flag rules without diagnosing.',
    example: 'Urgency HIGH (78/100) — needs Pulmonologist, Oxygen Support & Emergency readiness.',
  },
  {
    id: 4,
    icon: Building2,
    title: 'Facility Intelligence',
    agent: 'Facility Intelligence Agent',
    desc: 'Compares all 14 rural facilities by specialist roster, services, workload, emergency readiness & status.',
    example: 'Ghaziabad District General Hospital (Demo) (12.4 km, score 94.5) beats busy closer clinics without specialists.',
  },
  {
    id: 5,
    icon: Truck,
    title: 'Transport Check',
    agent: 'Transport & Reachability Agent',
    desc: 'Calculates Haversine distance, rural road travel time (Paved/Mixed/Gravel/Flood-Prone) & ambulance status.',
    example: '12.4 km, ~25 min via simulated Ambulance on Paved highway.',
  },
  {
    id: 6,
    icon: GitBranch,
    title: 'Referral Coordination',
    agent: 'Referral Coordination Agent',
    desc: 'Creates digital referrals tracking PENDING → SENT → ACCEPTED → IN TRANSIT → IN TREATMENT → COMPLETED.',
    example: 'Digital referral code generated with full timestamped status trail.',
  },
  {
    id: 7,
    icon: ShieldAlert,
    title: 'Risk Prediction',
    agent: 'Referral Failure Prediction Agent',
    desc: 'Predicts LOW, MEDIUM, or HIGH delay/failure risk and auto-suggests a safer backup facility.',
    example: 'Detects HIGH risk at overloaded PHC (88% full) and flags alternative CHC.',
  },
  {
    id: 8,
    icon: HeartPulse,
    title: 'Treatment Coordination',
    agent: 'Emergency Agent & Facility',
    desc: 'Prioritizes urgent cases on worker dashboards (simulated only, no real EMS call) through treatment start.',
    example: 'Status advances ACCEPTED → IN TRANSIT → IN TREATMENT.',
  },
  {
    id: 9,
    icon: CalendarCheck2,
    title: 'Follow-up Care',
    agent: 'Follow-up Agent',
    desc: 'Schedules post-referral checkups, tracks reminders & notes, and escalates if symptoms worsen.',
    example: '48-hour respiratory reassessment scheduled automatically.',
  },
]

export default function HowItWorks() {
  const [active, setActive] = useState(0)
  const [demoOpen, setDemoOpen] = useState(false)
  const step = STEPS[active]
  const ActiveIcon = step.icon

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1 className="page-title">How RuralCare AI Works</h1>
          <p className="page-subtitle">Complete 9-step connected multi-agent coordination workflow</p>
        </div>
        <button className="btn btn-primary" onClick={() => setDemoOpen(true)}>
          <Sparkles size={17} /> Run Live One-Click Demo
        </button>
      </div>

      <DisclaimerBanner showSimulated />

      <div className="how-grid" style={{ marginTop: '1.25rem' }}>
        {STEPS.map((s, i) => {
          const Icon = s.icon
          const isAct = active === i
          return (
            <button
              type="button"
              key={s.id}
              className={`how-step-card ${isAct ? 'active' : ''}`}
              style={{ textAlign: 'left' }}
              onClick={() => setActive(i)}
            >
              <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
                <span className="workflow-ribbon-icon" style={isAct ? { background: 'var(--green-800)', color: '#fff' } : undefined}>
                  <Icon size={18} />
                </span>
                <span className={`badge ${isAct ? 'badge-blue' : 'badge-neutral'}`}>Step {s.id}</span>
              </div>
              <h3 style={{ fontSize: '1.02rem', margin: '0 0 0.25rem', color: 'var(--green-950)' }}>{s.title}</h3>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--blue-700)', marginBottom: '0.35rem' }}>{s.agent}</div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>{s.desc}</p>
            </button>
          )
        })}
      </div>

      <div className="card card-soft-green" style={{ marginTop: '1.4rem', border: '2px solid var(--green-600)' }}>
        <div className="flex-between">
          <div className="flex-center">
            <span className="workflow-ribbon-icon" style={{ width: 44, height: 44, background: 'var(--green-800)', color: '#fff' }}>
              <ActiveIcon size={22} />
            </span>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--blue-700)' }}>STAGE {step.id} OF 9 • {step.agent}</div>
              <h2 style={{ margin: 0, color: 'var(--green-950)' }}>{step.title}</h2>
            </div>
          </div>
          <div className="flex" style={{ gap: '0.45rem' }}>
            <button className="btn btn-sm btn-outline" disabled={active === 0} onClick={() => setActive((a) => a - 1)}>← Previous</button>
            <button className="btn btn-sm btn-primary" disabled={active === STEPS.length - 1} onClick={() => setActive((a) => a + 1)}>Next →</button>
          </div>
        </div>
        <p style={{ marginTop: '0.75rem', fontSize: '0.98rem' }}>{step.desc}</p>
        <div className="card" style={{ background: '#fff' }}>
          <strong style={{ color: 'var(--blue-800)' }}>Realistic Demo Output:</strong> {step.example}
        </div>
      </div>

      <DemoWorkflowModal open={demoOpen} onClose={() => setDemoOpen(false)} />
    </div>
  )
}
