import React, { createContext, useContext, useEffect, useState } from 'react'

const AccessibilityContext = createContext(null)

export function AccessibilityProvider({ children }) {
  const [highContrast, setHighContrast] = useState(() => localStorage.getItem('rc_hc') === '1')
  const [textScale, setTextScale] = useState(() => localStorage.getItem('rc_ts') || 'normal')
  const [reducedMotion, setReducedMotion] = useState(() => localStorage.getItem('rc_rm') === '1')
  const [customContextMenu, setCustomContextMenu] = useState(() => localStorage.getItem('rc_cm') !== '0')
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('high-contrast', highContrast)
    root.classList.toggle('reduced-motion', reducedMotion)
    root.classList.remove('text-large', 'text-xlarge')
    if (textScale === 'large') root.classList.add('text-large')
    if (textScale === 'xlarge') root.classList.add('text-xlarge')
    localStorage.setItem('rc_hc', highContrast ? '1' : '0')
    localStorage.setItem('rc_ts', textScale)
    localStorage.setItem('rc_rm', reducedMotion ? '1' : '0')
    localStorage.setItem('rc_cm', customContextMenu ? '1' : '0')
  }, [highContrast, textScale, reducedMotion, customContextMenu])

  return (
    <AccessibilityContext.Provider
      value={{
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
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  )
}

export const useAccessibility = () => useContext(AccessibilityContext)
