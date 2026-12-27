import React from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import RoleSidebarLayout from './components/RoleSidebarLayout'

// Public Pages
import Home from './pages/public/Home'
import About from './pages/public/About'
import HowItWorks from './pages/public/HowItWorks'
import Facilities from './pages/public/Facilities'
import Login from './pages/public/Login'
import Register from './pages/public/Register'

// Patient Pages
import PatientDashboard from './pages/patient/PatientDashboard'
import HealthAssessment from './pages/patient/HealthAssessment'
import RecommendedFacilities from './pages/patient/RecommendedFacilities'
import MyReferrals from './pages/patient/MyReferrals'
import PatientFollowups from './pages/patient/PatientFollowups'
import Profile from './pages/patient/Profile'

// Worker Pages
import WorkerDashboard from './pages/worker/WorkerDashboard'
import WorkerPatients from './pages/worker/WorkerPatients'
import PatientDetails from './pages/worker/PatientDetails'
import WorkerReferrals from './pages/worker/WorkerReferrals'
import WorkerFollowups from './pages/worker/WorkerFollowups'
import OfflineSync from './pages/worker/OfflineSync'

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminPatients from './pages/admin/AdminPatients'
import AdminReferrals from './pages/admin/AdminReferrals'
import AdminFacilities from './pages/admin/AdminFacilities'
import AdminAnalytics from './pages/admin/AdminAnalytics'
import AgentCommandCenter from './pages/admin/AgentCommandCenter'

import { useAuth } from './context/AuthContext'

function OptionalPatientShell({ children }) {
  const { user } = useAuth()
  if (user?.role === 'patient') {
    return <RoleSidebarLayout role="patient">{children}</RoleSidebarLayout>
  }
  return children
}

export default function App() {
  return (
    <Layout>
      <Routes>
        {/* Public */}
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/facilities" element={<Facilities />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Patient Portal (with deep green left sidebar when signed in) */}
        <Route path="/patient/assessment" element={<OptionalPatientShell><HealthAssessment /></OptionalPatientShell>} />
        <Route path="/patient/recommended" element={<OptionalPatientShell><RecommendedFacilities /></OptionalPatientShell>} />
        <Route
          path="/patient/dashboard"
          element={
            <ProtectedRoute roles={['patient', 'worker', 'admin']}>
              <RoleSidebarLayout role="patient"><PatientDashboard /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/referrals"
          element={
            <ProtectedRoute roles={['patient', 'worker', 'admin']}>
              <RoleSidebarLayout role="patient"><MyReferrals /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/followups"
          element={
            <ProtectedRoute roles={['patient', 'worker', 'admin']}>
              <RoleSidebarLayout role="patient"><PatientFollowups /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/profile"
          element={
            <ProtectedRoute roles={['patient', 'worker', 'admin']}>
              <RoleSidebarLayout role="patient"><Profile /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />

        {/* Healthcare Worker Portal */}
        <Route
          path="/worker/dashboard"
          element={
            <ProtectedRoute roles={['worker', 'admin']}>
              <RoleSidebarLayout role="worker"><WorkerDashboard /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/worker/patients"
          element={
            <ProtectedRoute roles={['worker', 'admin']}>
              <RoleSidebarLayout role="worker"><WorkerPatients /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/worker/patients/:id"
          element={
            <ProtectedRoute roles={['worker', 'admin']}>
              <RoleSidebarLayout role="worker"><PatientDetails /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/worker/referrals"
          element={
            <ProtectedRoute roles={['worker', 'admin']}>
              <RoleSidebarLayout role="worker"><WorkerReferrals /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/worker/followups"
          element={
            <ProtectedRoute roles={['worker', 'admin']}>
              <RoleSidebarLayout role="worker"><WorkerFollowups /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/worker/offline-sync"
          element={
            <ProtectedRoute roles={['worker', 'admin']}>
              <RoleSidebarLayout role="worker"><OfflineSync /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />

        {/* Admin Portal */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute roles={['admin']}>
              <RoleSidebarLayout role="admin"><AdminDashboard /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/patients"
          element={
            <ProtectedRoute roles={['admin']}>
              <RoleSidebarLayout role="admin"><AdminPatients /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/referrals"
          element={
            <ProtectedRoute roles={['admin']}>
              <RoleSidebarLayout role="admin"><AdminReferrals /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/facilities"
          element={
            <ProtectedRoute roles={['admin']}>
              <RoleSidebarLayout role="admin"><AdminFacilities /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute roles={['admin']}>
              <RoleSidebarLayout role="admin"><AdminAnalytics /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/agents"
          element={
            <ProtectedRoute roles={['admin']}>
              <RoleSidebarLayout role="admin"><AgentCommandCenter /></RoleSidebarLayout>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
