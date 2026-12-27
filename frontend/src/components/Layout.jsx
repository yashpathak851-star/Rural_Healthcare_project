import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import Navbar from './Navbar'
import Footer from './Footer'
import FloatingAssistant from './FloatingAssistant'
import ContextMenu from './ContextMenu'
import AccessibilityModal from './AccessibilityModal'

export default function Layout({ children }) {
  const { t } = useLanguage()
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <div className="disclaimer-strip" role="note">
        <strong>Prototype Notice:</strong> {t('disclaimer')}
      </div>
      <main style={{ flex: 1 }}>{children}</main>
      <Footer />
      <FloatingAssistant />
      <ContextMenu />
      <AccessibilityModal />
    </div>
  )
}
