import React from 'react'
import { AlertTriangle, Info } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

export default function DisclaimerBanner({ emergency = false, showSimulated = true }) {
  const { t } = useLanguage()
  if (emergency) {
    return (
      <div className="disclaimer-strip emergency flex-center" role="alert" style={{ gap: '0.7rem', alignItems: 'flex-start' }}>
        <AlertTriangle size={22} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <div>{t('emergencyDisclaimer')}</div>
          <div style={{ fontSize: '0.82rem', fontWeight: 500, marginTop: 3 }}>
            RuralCare AI never contacts real emergency services. Demo Mode facility & ambulance status are simulated.
          </div>
        </div>
      </div>
    )
  }
  return (
    <div
      className="card-soft-green"
      style={{
        padding: '0.75rem 1rem',
        borderRadius: 12,
        border: '1px solid var(--green-100)',
        display: 'flex',
        gap: '0.6rem',
        alignItems: 'center',
        flexWrap: 'wrap',
        fontSize: '0.84rem',
      }}
    >
      <Info size={17} color="var(--green-800)" style={{ flexShrink: 0 }} />
      <span style={{ flex: 1 }}>{t('disclaimer')}</span>
      {showSimulated && <span className="sim-badge">{t('simulatedBadge')}</span>}
    </div>
  )
}
