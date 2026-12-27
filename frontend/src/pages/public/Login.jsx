import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { KeyRound, LogIn, ShieldCheck } from 'lucide-react'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import DisclaimerBanner from '../../components/DisclaimerBanner'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [demoAccounts, setDemoAccounts] = useState([])
  const { login } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    api.demoAccounts().then((res) => setDemoAccounts(res.accounts || [])).catch(() => {})
  }, [])

  const routeByRole = (role) => {
    if (role === 'admin') return '/admin/dashboard'
    if (role === 'worker') return '/worker/dashboard'
    return '/patient/dashboard'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await login(email, password)
      navigate(routeByRole(res.user.role))
    } catch (err) {
      setError(err.message || 'Sign in failed.')
    } finally {
      setLoading(false)
    }
  }

  const quickLogin = async (acc) => {
    setEmail(acc.email)
    setPassword(acc.password)
    setError('')
    setLoading(true)
    try {
      const res = await login(acc.email, acc.password)
      navigate(routeByRole(res.user.role))
    } catch (err) {
      setError(err.message || 'Demo login failed. Ensure backend is running.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container page" style={{ maxWidth: 960 }}>
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card" style={{ padding: '1.75rem' }}>
          <span className="badge badge-low" style={{ marginBottom: '0.5rem' }}>RuralCare AI Portal</span>
          <h1 style={{ fontSize: '1.65rem', color: 'var(--green-950)' }}>Sign In to Your Account</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Secure role-based access for Patients, Healthcare Workers, and District Admins.
          </p>

          {error && <div className="disclaimer-strip emergency" style={{ marginBottom: '0.9rem' }}>{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="login-email">Email Address</label>
              <input id="login-email" type="email" className="input" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="login-pw">Password</label>
              <input id="login-pw" type="password" className="input" required placeholder="Enter password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
              <LogIn size={18} /> {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p style={{ marginTop: '1rem', fontSize: '0.88rem', textAlign: 'center' }}>
            New user? <Link to="/register"><strong>Create an account</strong></Link>
          </p>
        </div>

        <div className="stack">
          <div className="card card-soft-green">
            <h3 className="flex-center" style={{ color: 'var(--green-900)' }}>
              <KeyRound size={19} /> One-Click Demo Accounts
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Explore Patient, Worker, and Admin portals immediately. Configured via <code>backend/.env</code>.
            </p>
            <div className="stack" style={{ gap: '0.6rem' }}>
              {demoAccounts.map((acc) => (
                <button
                  key={acc.role}
                  className="btn btn-outline"
                  style={{ justifyContent: 'space-between', width: '100%', background: '#fff' }}
                  onClick={() => quickLogin(acc)}
                  disabled={loading}
                >
                  <span style={{ textAlign: 'left' }}>
                    <strong>{acc.label}</strong>
                    <div style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--text-muted)' }}>{acc.email}</div>
                  </span>
                  <span className="badge badge-low">Enter →</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card card-soft-blue" style={{ fontSize: '0.84rem' }}>
            <div className="flex-center" style={{ fontWeight: 700, marginBottom: 4 }}>
              <ShieldCheck size={16} color="var(--blue-700)" /> Privacy Protection
            </div>
            We never ask for Aadhaar numbers, Aadhaar OTPs, PAN numbers, banking PINs, or government portal passwords.
          </div>

          <DisclaimerBanner showSimulated />
        </div>
      </div>
    </div>
  )
}
