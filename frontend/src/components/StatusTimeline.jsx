import React from 'react'
import { REFERRAL_STATUS_FLOW } from '../utils/formatters'

export default function StatusTimeline({ status }) {
  const current = String(status || 'PENDING').toUpperCase()
  const idx = REFERRAL_STATUS_FLOW.indexOf(current)
  const isSpecial = idx === -1

  return (
    <div className="status-pipeline" aria-label={`Referral status: ${current}`}>
      {REFERRAL_STATUS_FLOW.map((step, i) => {
        let cls = 'pipeline-step'
        if (!isSpecial) {
          if (i < idx) cls += ' done'
          else if (i === idx) cls += ' current'
        }
        return (
          <React.Fragment key={step}>
            <span className={cls}>{step}</span>
            {i < REFERRAL_STATUS_FLOW.length - 1 && (
              <span style={{ color: 'var(--text-soft)', fontSize: '0.72rem' }}>→</span>
            )}
          </React.Fragment>
        )
      })}
      {isSpecial && <span className="pipeline-step alert">{current}</span>}
    </div>
  )
}
