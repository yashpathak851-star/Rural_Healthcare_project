import React, { createContext, useContext, useMemo, useState } from 'react'
import { SUPPORTED_LANGUAGES, UI_TRANSLATIONS } from '../utils/translations'

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => localStorage.getItem('ruralcare_lang') || 'en')

  const setLanguage = (code) => {
    const valid = SUPPORTED_LANGUAGES.some((l) => l.code === code) ? code : 'en'
    setLanguageState(valid)
    localStorage.setItem('ruralcare_lang', valid)
  }

  const langMeta = useMemo(
    () => SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0],
    [language]
  )

  const t = (key) => UI_TRANSLATIONS[language]?.[key] || UI_TRANSLATIONS.en[key] || key

  return (
    <LanguageContext.Provider value={{ language, setLanguage, langMeta, languages: SUPPORTED_LANGUAGES, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export const useLanguage = () => useContext(LanguageContext)
