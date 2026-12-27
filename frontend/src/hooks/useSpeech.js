import { useCallback, useEffect, useRef, useState } from 'react'

export function useSpeech(speechLocale = 'en-IN') {
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const recognitionRef = useRef(null)

  const sttSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop()
        if (ttsSupported) window.speechSynthesis.cancel()
      } catch {}
    }
  }, [ttsSupported])

  const listen = useCallback(
    (onResult, onError) => {
      if (!sttSupported) {
        onError?.('Voice input is not supported in this browser. You can type instead.')
        return
      }
      try {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition
        const rec = new SR()
        rec.lang = speechLocale || 'en-IN'
        rec.interimResults = false
        rec.maxAlternatives = 1
        rec.onstart = () => setListening(true)
        rec.onend = () => setListening(false)
        rec.onerror = () => {
          setListening(false)
          onError?.('Could not hear speech clearly. Please try again or type.')
        }
        rec.onresult = (e) => {
          const text = e.results?.[0]?.[0]?.transcript || ''
          if (text) onResult?.(text)
        }
        recognitionRef.current = rec
        rec.start()
      } catch {
        setListening(false)
        onError?.('Microphone permission was unavailable.')
      }
    },
    [speechLocale, sttSupported]
  )

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop()
    } catch {}
    setListening(false)
  }, [])

  const speak = useCallback(
    (text) => {
      if (!ttsSupported || !text) return
      try {
        window.speechSynthesis.cancel()
        const u = new SpeechSynthesisUtterance(text)
        u.lang = speechLocale || 'en-IN'
        u.rate = 0.95
        u.onstart = () => setSpeaking(true)
        u.onend = () => setSpeaking(false)
        u.onerror = () => setSpeaking(false)
        window.speechSynthesis.speak(u)
      } catch {
        setSpeaking(false)
      }
    },
    [speechLocale, ttsSupported]
  )

  const stopSpeaking = useCallback(() => {
    if (!ttsSupported) return
    try {
      window.speechSynthesis.cancel()
    } catch {}
    setSpeaking(false)
  }, [ttsSupported])

  return { sttSupported, ttsSupported, listening, speaking, listen, stopListening, speak, stopSpeaking }
}
