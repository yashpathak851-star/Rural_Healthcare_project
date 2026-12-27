import React from 'react'
import { ShieldCheck, Globe2, HeartHandshake, Lock } from 'lucide-react'
import DisclaimerBanner from '../../components/DisclaimerBanner'

export default function About() {
  const principles = [
    {
      icon: HeartHandshake,
      title: 'Designed for Rural Access',
      desc: 'Large touch buttons, plain language, 10 Indian languages, voice input/output via Web Speech API, high contrast mode, and low-connectivity offline drafts.',
    },
    {
      icon: ShieldCheck,
      title: 'Safety-First Decision Support',
      desc: 'RuralCare AI never provides a definitive medical diagnosis, never prescribes medicine, never replaces doctors, and never contacts real emergency services.',
    },
    {
      icon: Lock,
      title: 'Privacy by Design',
      desc: 'We never ask for Aadhaar numbers, Aadhaar OTPs, PAN numbers, banking PINs, or government portal passwords. Passwords are bcrypt-hashed with JWT auth.',
    },
    {
      icon: Globe2,
      title: 'Transparent Demo Data',
      desc: 'All facilities, specialist schedules, transport times, ambulance availability, and village trends in Demo Mode are clearly tagged SIMULATED DEMO DATA.',
    },
  ]

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1 className="page-title">About RuralCare AI</h1>
          <p className="page-subtitle">Right Care. Right Facility. Right Referral.</p>
        </div>
      </div>

      <DisclaimerBanner showSimulated />

      <div className="card" style={{ marginTop: '1.25rem' }}>
        <h2>Our Unique Concept</h2>
        <p style={{ fontSize: '1.04rem', color: 'var(--green-900)', fontWeight: 600 }}>
          “Don’t Just Find the Nearest Hospital — Find the Right Care, Check Reachability, Coordinate the Referral, and Follow Up.”
        </p>
        <p style={{ color: 'var(--text-muted)' }}>
          In rural areas, distance alone is a dangerous metric. Families often travel to the closest clinic only to discover there is no specialist on duty, no oxygen support, or the facility is overloaded — wasting precious hours. RuralCare AI coordinates 12 modular backend agents via FastAPI, PostgreSQL/SQLAlchemy, and LangGraph so patients and frontline healthcare workers can make safer, better-coordinated referral decisions.
        </p>
      </div>

      <div className="grid-2" style={{ marginTop: '1.25rem' }}>
        {principles.map((p) => {
          const Icon = p.icon
          return (
            <div key={p.title} className="card">
              <div className="flex-center" style={{ marginBottom: '0.5rem' }}>
                <Icon size={22} color="var(--green-800)" />
                <h3 style={{ margin: 0 }}>{p.title}</h3>
              </div>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>{p.desc}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
