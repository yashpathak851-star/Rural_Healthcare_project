import React, { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bot, Mic, MicOff, Send, Volume2, VolumeX, X } from 'lucide-react'
import { api } from '../services/api'
import { useLanguage } from '../context/LanguageContext'
import { useAuth } from '../context/AuthContext'
import { useSpeech } from '../hooks/useSpeech'

export default function FloatingAssistant() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Namaste! I am your unified RuralCare AI Assistant. Ask by text or microphone about symptoms (non-diagnostic guidance), finding the right facility, referral statuses, follow-ups, or website navigation.',
    },
  ])
  const { language, langMeta, t } = useLanguage()
  const { patientId } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const speech = useSpeech(langMeta.speech)
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  // Allow ContextMenu or other components to open assistant with a pre-filled prompt
  useEffect(() => {
    const handler = (e) => {
      setOpen(true)
      if (e.detail?.prompt) {
        sendMessage(e.detail.prompt)
      }
    }
    window.addEventListener('ruralcare:open-assistant', handler)
    return () => window.removeEventListener('ruralcare:open-assistant', handler)
  })

  const sendMessage = async (textOverride) => {
    const msg = (textOverride ?? input).trim()
    if (!msg || loading) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text: msg }])
    setLoading(true)
    try {
      const res = await api.chat({
        message: msg,
        language,
        current_page: location.pathname,
        patient_id: patientId || undefined,
      })
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: res.reply,
          suggested_route: res.suggested_route,
          emergency: res.emergency_alert,
          mode: res.mode,
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: 'Connection issue while reaching the AI assistant. Please ensure the FastAPI backend is running or try Offline Mode.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleMic = () => {
    if (speech.listening) {
      speech.stopListening()
      return
    }
    speech.listen(
      (transcript) => {
        setInput(transcript)
        sendMessage(transcript)
      },
      (err) => {
        setMessages((prev) => [...prev, { role: 'bot', text: err }])
      }
    )
  }

  return (
    <>
      {open && (
        <section className="assistant-panel" aria-label="RuralCare AI Chat and Voice Assistant">
          <div className="assistant-header">
            <div className="flex-center">
              <Bot size={20} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{t('assistantTitle')}</div>
                <div style={{ fontSize: '0.72rem', opacity: 0.88 }}>
                  {langMeta.native} • Text & Voice • Demo Mode
                </div>
              </div>
            </div>
            <button
              aria-label="Close assistant"
              onClick={() => {
                speech.stopSpeaking()
                setOpen(false)
              }}
              style={{ background: 'rgba(255,255,255,0.18)', border: 'none', color: '#fff', borderRadius: 8, padding: 5, cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
          </div>

          <div className="assistant-body">
            <div style={{ fontSize: '0.72rem', color: 'var(--text-soft)', textAlign: 'center' }}>
              Guidance only — no medical diagnosis or prescriptions.
            </div>
            {messages.map((m, i) => (
              <div key={i} className={`chat-bubble ${m.role === 'user' ? 'user' : 'bot'}`}>
                {m.emergency && (
                  <div style={{ color: 'var(--red-700)', fontWeight: 700, fontSize: '0.78rem', marginBottom: 4 }}>
                    Emergency Reminder
                  </div>
                )}
                <div>{m.text}</div>
                {m.role === 'bot' && (
                  <div className="flex flex-wrap" style={{ gap: '0.35rem', marginTop: '0.45rem' }}>
                    {speech.ttsSupported && (
                      <button
                        className="btn btn-sm btn-outline"
                        style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }}
                        onClick={() => (speech.speaking ? speech.stopSpeaking() : speech.speak(m.text))}
                      >
                        {speech.speaking ? <VolumeX size={12} /> : <Volume2 size={12} />} Read
                      </button>
                    )}
                    {m.suggested_route && (
                      <button
                        className="btn btn-sm btn-soft"
                        style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
                        onClick={() => {
                          navigate(m.suggested_route)
                          setOpen(false)
                        }}
                      >
                        Open Page →
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
            {loading && <div className="chat-bubble bot">Thinking...</div>}
            <div ref={endRef} />
          </div>

          <div style={{ padding: '0.4rem 0.65rem', background: 'var(--surface)', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
            {['Check symptoms', 'Referral status', 'Find facility'].map((q) => (
              <button
                key={q}
                className="chip"
                style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
                onClick={() => sendMessage(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <form
            className="assistant-footer"
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
          >
            <button
              type="button"
              onClick={handleMic}
              className={`btn btn-sm ${speech.listening ? 'btn-danger' : 'btn-soft'}`}
              title={speech.sttSupported ? 'Speak your question' : 'Voice input unsupported in this browser'}
              aria-label="Voice input"
            >
              {speech.listening ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
            <input
              className="input"
              style={{ padding: '0.48rem 0.7rem', fontSize: '0.86rem' }}
              placeholder={speech.listening ? 'Listening...' : t('askPlaceholder')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-sm btn-primary" disabled={loading || !input.trim()} aria-label="Send message">
              <Send size={15} />
            </button>
          </form>
        </section>
      )}

      <button
        className="assistant-fab"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open AI Chat and Voice Assistant"
      >
        <Mic size={18} />
        <Bot size={18} />
        <span>AI Help</span>
      </button>
    </>
  )
}
