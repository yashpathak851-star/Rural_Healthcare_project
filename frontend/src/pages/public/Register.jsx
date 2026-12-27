import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { VILLAGES } from '../../utils/formatters'

export default function Register() {
  const { languages, language, setLanguage } = useLanguage()
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'patient',
    phone: '',
    village: 'Muradnagar',
    age: 32,
    gender: 'Female',
    preferred_language: language,
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await register({ ...form, age: Number(form.age) })
      setLanguage(form.preferred_language)
      if (res.user.role === 'admin') navigate('/admin/dashboard')
      else if (res.user.role === 'worker') navigate('/worker/dashboard')
      else navigate('/patient/dashboard')
    } catch (err) {
      setError(err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container page" style={{ maxWidth: 620 }}>
      <div className="card">
        <h1 style={{ fontSize: '1.6rem', color: 'var(--green-900)' }}>Create RuralCare AI Account</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          Minimal data only — we never ask for Aadhaar, OTP, PAN, or banking PINs.
        </p>

        {error && <div className="disclaimer-strip emergency" style={{ marginBottom: '0.85rem' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="field">
              <label>Full Name</label>
              <input className="input" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div className="field">
              <label>Role</label>
              <select className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="patient">Patient</option>
                <option value="worker">Healthcare Worker</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Email Address</label>
              <input type="email" className="input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="field">
              <label>Password (min 6 chars)</label>
              <input type="password" minLength={6} className="input" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
          </div>

          <div className="grid-3">
            <div className="field">
              <label>Village</label>
              <select className="select" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })}>
                {VILLAGES.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Age</label>
              <input type="number" min={0} max={120} className="input" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
            </div>
            <div className="field">
              <label>Gender</label>
              <select className="select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Phone (optional)</label>
              <input className="input" placeholder="+91-..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="field">
              <label>Preferred Language</label>
              <select className="select" value={form.preferred_language} onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}>
                {languages.map((l) => <option key={l.code} value={l.code}>{l.name} ({l.native})</option>)}
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
            <UserPlus size={18} /> {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.88rem' }}>
          Already registered? <Link to="/login"><strong>Sign In</strong></Link>
        </p>
      </div>
    </div>
  )
}
