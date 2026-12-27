import React from 'react'
import { Accessibility, X } from 'lucide-react'
import { useAccessibility } from '../context/AccessibilityContext'

export default function AccessibilityModal() {
  const {
    highContrast,
    setHighContrast,
    textScale,
    setTextScale,
    reducedMotion,
    setReducedMotion,
    customContextMenu,
    setCustomContextMenu,
    modalOpen,
    setModalOpen,
  } = useAccessibility()

  if (!modalOpen) return null

  return (
    <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
      <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Accessibility Options">
        <div className="flex-between" style={{ marginBottom: '1rem' }}>
          <h3 className="flex-center" style={{ margin: 0 }}>
            <Accessibility size={20} color="var(--green-800)" /> Accessibility Options
          </h3>
          <button className="btn btn-sm btn-outline" onClick={() => setModalOpen(false)} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="stack">
          <div className="field">
            <label>Text Size (helpful for elderly & low-literacy users)</label>
            <div className="flex" style={{ gap: '0.5rem' }}>
              {['normal', 'large', 'xlarge'].map((s) => (
                <button
                  key={s}
                  className={`btn btn-sm ${textScale === s ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setTextScale(s)}
                >
                  {s === 'normal' ? 'Normal' : s === 'large' ? 'Large' : 'Extra Large'}
                </button>
              ))}
            </div>
          </div>

          <label className="flex-between card-soft-green" style={{ padding: '0.75rem', borderRadius: 10, cursor: 'pointer' }}>
            <span style={{ fontWeight: 600 }}>High Contrast Mode</span>
            <input type="checkbox" checked={highContrast} onChange={(e) => setHighContrast(e.target.checked)} />
          </label>

          <label className="flex-between card-soft-green" style={{ padding: '0.75rem', borderRadius: 10, cursor: 'pointer' }}>
            <span style={{ fontWeight: 600 }}>Reduced Motion</span>
            <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} />
          </label>

          <label className="flex-between card-soft-green" style={{ padding: '0.75rem', borderRadius: 10, cursor: 'pointer' }}>
            <span style={{ fontWeight: 600 }}>RuralCare Quick Right-Click Menu</span>
            <input type="checkbox" checked={customContextMenu} onChange={(e) => setCustomContextMenu(e.target.checked)} />
          </label>
        </div>
      </div>
    </div>
  )
}
