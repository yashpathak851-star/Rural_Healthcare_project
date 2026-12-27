import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

export default function Footer() {
  const { t } = useLanguage()
  return (
    <footer className="footer">
      <div className="container">
        <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
          <div>
            <h4>RuralCare AI</h4>
            <p style={{ fontSize: '0.9rem', color: '#bbf7d0', margin: '0.4rem 0' }}>{t('tagline')}</p>
            <p style={{ fontSize: '0.84rem', opacity: 0.9 }}>{t('heroSubtitle')}</p>
          </div>
          <div>
            <h4>Platform</h4>
            <div className="stack" style={{ gap: '0.35rem', fontSize: '0.88rem' }}>
              <Link to="/how-it-works">How It Works (Interactive Workflow)</Link>
              <Link to="/facilities">Facilities & Suitability Map</Link>
              <Link to="/patient/assessment">AI Health Assessment</Link>
              <Link to="/about">About & Safety Principles</Link>
            </div>
          </div>
          <div>
            <h4>Safety & Privacy Notice</h4>
            <p style={{ fontSize: '0.82rem', display: 'flex', gap: '0.45rem', alignItems: 'flex-start', margin: 0 }}>
              <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{t('disclaimer')}</span>
            </p>
            <p style={{ fontSize: '0.78rem', marginTop: '0.6rem', color: '#a7f3d0' }}>
              No Aadhaar, OTP, PAN, banking PIN, or government portal password is ever requested.
            </p>
          </div>
        </div>
        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.16)',
            paddingTop: '1rem',
            fontSize: '0.8rem',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <span>© 2026 RuralCare AI Prototype • Not officially government-affiliated</span>
          <span className="sim-badge">SIMULATED DEMO DATA</span>
        </div>
      </div>
    </footer>
  )
}
