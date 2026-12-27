import React, { useEffect, useState } from 'react'
import { Accessibility, Bot, Copy, Languages, Volume2 } from 'lucide-react'
import { useAccessibility } from '../context/AccessibilityContext'
import { useLanguage } from '../context/LanguageContext'
import { useSpeech } from '../hooks/useSpeech'
import { api } from '../services/api'

export default function ContextMenu() {
  const { customContextMenu, setModalOpen } = useAccessibility()
  const { language, langMeta } = useLanguage()
  const speech = useSpeech(langMeta.speech)
  const [menu, setMenu] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(() => {
    const onCtx = (e) => {
      if (!customContextMenu || e.shiftKey) return // Hold Shift for native browser menu
      const tag = e.target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea') return // Keep normal editing context menu
      e.preventDefault()
      const selected = window.getSelection()?.toString().trim() || ''
      const x = Math.min(e.clientX, window.innerWidth - 230)
      const y = Math.min(e.clientY, window.innerHeight - 230)
      setMenu({ x, y, selected })
    }
    const close = () => setMenu(null)
    window.addEventListener('contextmenu', onCtx)
    window.addEventListener('click', close)
    window.addEventListener('scroll', close)
    return () => {
      window.removeEventListener('contextmenu', onCtx)
      window.removeEventListener('click', close)
      window.removeEventListener('scroll', close)
    }
  }, [customContextMenu])

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2800)
  }

  const handleAskAI = () => {
    const prompt = menu?.selected ? `Explain this simply: ${menu.selected}` : ''
    window.dispatchEvent(new CustomEvent('ruralcare:open-assistant', { detail: { prompt } }))
    setMenu(null)
  }

  const handleTranslate = async () => {
    const text = menu?.selected
    setMenu(null)
    if (!text) {
      showToast('Select text first to translate.')
      return
    }
    try {
      const res = await api.translate({ text, target_language: language === 'en' ? 'hi' : language })
      showToast(res.translated_text)
    } catch {
      showToast('Could not translate right now.')
    }
  }

  const handleReadAloud = () => {
    const text = menu?.selected || document.querySelector('h1')?.innerText || 'RuralCare AI'
    speech.speak(text)
    setMenu(null)
  }

  const handleCopy = async () => {
    if (menu?.selected) {
      await navigator.clipboard?.writeText(menu.selected).catch(() => {})
      showToast('Copied selected text.')
    } else {
      showToast('Select text first to copy.')
    }
    setMenu(null)
  }

  return (
    <>
      {menu && (
        <div className="context-menu" style={{ left: menu.x, top: menu.y }} role="menu">
          <button className="context-item" onClick={handleAskAI}>
            <Bot size={15} /> Ask AI Assistant
          </button>
          <button className="context-item" onClick={handleTranslate}>
            <Languages size={15} /> Translate ({language === 'en' ? 'HI' : language.toUpperCase()})
          </button>
          <button className="context-item" onClick={handleReadAloud}>
            <Volume2 size={15} /> Read Aloud
          </button>
          <button className="context-item" onClick={handleCopy}>
            <Copy size={15} /> Copy Selection
          </button>
          <button
            className="context-item"
            onClick={() => {
              setModalOpen(true)
              setMenu(null)
            }}
          >
            <Accessibility size={15} /> Accessibility Options
          </button>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-soft)', padding: '0.3rem 0.7rem' }}>
            Shift + Right-Click for browser menu
          </div>
        </div>
      )}

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '1.25rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1600,
            background: 'var(--green-950)',
            color: '#fff',
            padding: '0.65rem 1.1rem',
            borderRadius: 12,
            boxShadow: 'var(--shadow-lg)',
            maxWidth: '90vw',
            fontSize: '0.86rem',
          }}
        >
          {toast}
        </div>
      )}
    </>
  )
}
