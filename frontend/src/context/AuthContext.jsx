import React, { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [patientId, setPatientId] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('ruralcare_token')
    if (!token) {
      setLoading(false)
      return
    }
    api
      .me()
      .then((res) => {
        setUser(res.user)
        setPatientId(res.patient_id)
      })
      .catch(() => {
        localStorage.removeItem('ruralcare_token')
        setUser(null)
        setPatientId(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const res = await api.login({ email, password })
    localStorage.setItem('ruralcare_token', res.access_token)
    setUser(res.user)
    setPatientId(res.patient_id)
    return res
  }

  const register = async (payload) => {
    const res = await api.register(payload)
    localStorage.setItem('ruralcare_token', res.access_token)
    setUser(res.user)
    setPatientId(res.patient_id)
    return res
  }

  const logout = () => {
    localStorage.removeItem('ruralcare_token')
    setUser(null)
    setPatientId(null)
  }

  const refreshMe = async () => {
    const res = await api.me()
    setUser(res.user)
    setPatientId(res.patient_id)
  }

  return (
    <AuthContext.Provider value={{ user, patientId, loading, login, register, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
