import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="container page">
        <div className="card">Loading your session...</div>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) {
    const dest =
      user.role === 'admin'
        ? '/admin/dashboard'
        : user.role === 'worker'
        ? '/worker/dashboard'
        : '/patient/dashboard'
    return <Navigate to={dest} replace />
  }
  return children
}
