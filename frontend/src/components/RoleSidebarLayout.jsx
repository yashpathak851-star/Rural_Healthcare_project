import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Bot,
  Building2,
  CalendarCheck2,
  GitBranch,
  LayoutDashboard,
  LogOut,
  MapPin,
  User,
  Users,
  WifiOff,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const NAV_CONFIG = {
  patient: [
    { to: '/patient/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/patient/assessment', label: 'AI Assessment', icon: Activity },
    { to: '/patient/recommended', label: 'Recommended Facilities', icon: MapPin },
    { to: '/patient/referrals', label: 'My Referrals', icon: GitBranch },
    { to: '/patient/followups', label: 'Follow-ups', icon: CalendarCheck2 },
    { to: '/patient/profile', label: 'Profile', icon: User },
  ],
  worker: [
    { to: '/worker/dashboard', label: 'Worker Dashboard', icon: LayoutDashboard },
    { to: '/worker/patients', label: 'Patients', icon: Users },
    { to: '/worker/referrals', label: 'Referrals', icon: GitBranch },
    { to: '/worker/followups', label: 'Follow-ups', icon: CalendarCheck2 },
    { to: '/worker/offline-sync', label: 'Offline Sync', icon: WifiOff },
    { to: '/facilities', label: 'Facilities Map', icon: Building2 },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
    { to: '/admin/patients', label: 'Patients & Users', icon: Users },
    { to: '/admin/referrals', label: 'Referrals', icon: GitBranch },
    { to: '/admin/facilities', label: 'Facilities', icon: Building2 },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin/agents', label: 'AI Agent Network', icon: Bot },
  ],
}

export default function RoleSidebarLayout({ role = 'patient', children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const links = NAV_CONFIG[role] || NAV_CONFIG.patient

  const initials = (user?.full_name || role)
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="portal-shell">
      <aside className="portal-sidebar" aria-label={`${role} portal sidebar`}>
        <div className="sidebar-profile">
          <div className="sidebar-avatar">{initials}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.full_name || `${role.charAt(0).toUpperCase() + role.slice(1)} Portal`}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#a7f3d0', textTransform: 'capitalize' }}>
              {user?.role || role} • {user?.village || 'RuralCare AI'}
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {links.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div>
          <div style={{ fontSize: '0.7rem', color: '#86efac', marginBottom: '0.6rem', padding: '0 0.25rem' }}>
            Decision-support prototype • Demo data simulated
          </div>
          {user && (
            <button className="sidebar-logout" onClick={handleLogout}>
              <LogOut size={17} /> Logout
            </button>
          )}
        </div>
      </aside>

      <div className="portal-main">{children}</div>
    </div>
  )
}
