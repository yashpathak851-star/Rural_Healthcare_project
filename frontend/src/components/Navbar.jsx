import React, { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Activity, Accessibility, Globe, LogOut, Menu, WifiOff, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import { useAccessibility } from '../context/AccessibilityContext'
import { useOffline } from '../context/OfflineContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const { language, setLanguage, languages, t } = useLanguage()
  const { setModalOpen } = useAccessibility()
  const { isOffline, pendingCount } = useOffline()
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    setMenuOpen(false)
    navigate('/')
  }

  const publicLinks = [
    { to: '/', label: t('home') },
    { to: '/about', label: t('about') },
    { to: '/how-it-works', label: t('howItWorks') },
    { to: '/facilities', label: t('facilities') },
  ]

  const roleLinks =
    user?.role === 'patient'
      ? [
          { to: '/patient/dashboard', label: t('dashboard') },
          { to: '/patient/assessment', label: t('assessment') },
          { to: '/patient/recommended', label: 'Recommended' },
          { to: '/patient/referrals', label: t('referrals') },
          { to: '/patient/followups', label: t('followups') },
          { to: '/patient/profile', label: t('profile') },
        ]
      : user?.role === 'worker'
      ? [
          { to: '/worker/dashboard', label: t('dashboard') },
          { to: '/worker/patients', label: t('patients') },
          { to: '/worker/referrals', label: t('referrals') },
          { to: '/worker/followups', label: t('followups') },
          { to: '/worker/offline-sync', label: t('offlineSync') },
        ]
      : user?.role === 'admin'
      ? [
          { to: '/admin/dashboard', label: t('dashboard') },
          { to: '/admin/patients', label: t('patients') },
          { to: '/admin/referrals', label: t('referrals') },
          { to: '/admin/facilities', label: t('facilities') },
          { to: '/admin/analytics', label: t('analytics') },
          { to: '/admin/agents', label: t('commandCenter') },
        ]
      : []

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">
            <Activity size={20} strokeWidth={2.6} />
          </span>
          <span>
            RuralCare <span style={{ color: 'var(--blue-700)' }}>AI</span>
          </span>
        </Link>

        <button
          className="mobile-toggle"
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          {publicLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {l.label}
            </NavLink>
          ))}
          {roleLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          {isOffline && (
            <span className="badge badge-emergency" title="Offline Mode Active">
              <WifiOff size={13} /> Offline {pendingCount > 0 ? `(${pendingCount})` : ''}
            </span>
          )}

          <div className="flex-center" style={{ gap: '0.25rem' }}>
            <Globe size={15} color="var(--green-800)" aria-hidden="true" />
            <select
              className="lang-select"
              aria-label="Select language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native}
                </option>
              ))}
            </select>
          </div>

          <button
            className="btn btn-sm btn-outline"
            onClick={() => setModalOpen(true)}
            title="Accessibility Options"
            aria-label="Accessibility Options"
          >
            <Accessibility size={16} />
          </button>

          {user ? (
            <button className="btn btn-sm btn-outline" onClick={handleLogout} title="Sign Out">
              <LogOut size={15} />
              <span style={{ textTransform: 'capitalize' }}>{user.role}</span>
            </button>
          ) : (
            <>
              <Link to="/login" className="btn btn-sm btn-outline">
                {t('signIn')}
              </Link>
              <Link to="/register" className="btn btn-sm btn-primary">
                {t('register')}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
