import React, { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { VILLAGES } from '../../utils/formatters'

export default function Profile() {
  const { user, patientId } = useAuth()
  const { languages, setLanguage } = useLanguage()
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    age: 30,
    gender: 'Other',
    village: user?.village || 'Muradnagar',
    phone: user?.phone || '',
    preferred_language: user?.preferred_language || 'en',
    blood_group: '',
    allergies: '',
    chronic_conditions: '',
    emergency_contact: '',
  })
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (!patientId) return
    api.getPatient(patientId).then((res) => {
      const p = res.patient
      setForm({
        full_name: p.full_name || '',
        age: p.age || 30,
        gender: p.gender || 'Other',
        village: p.village || 'Muradnagar',
        phone: p.phone || '',
        preferred_language: p.preferred_language || 'en',
        blood_group: p.blood_group || '',
        allergies: p.allergies || '',
        chronic_conditions: p.chronic_conditions || '',
        emergency_contact: p.emergency_contact || '',
      })
    }).catch(() => {})
  }, [patientId])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!patientId) {
      setLanguage(form.preferred_language)
      setMsg('Language preference updated locally.')
      return
    }
    try {
      await api.updatePatient(patientId, { ...form, age: Number(form.age) })
      setLanguage(form.preferred_language)
      setMsg('Profile and language preferences saved successfully!')
    } catch (err) {
      setMsg(err.message)
    }
  }

  return (
    <div className="portal-inner" style={{ maxWidth: 740 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Minimal health profile — never stores Aadhaar, OTP, PAN, or banking info</p>
        </div>
      </div>

      {msg && <div className="card card-soft-green" style={{ marginBottom: '1rem', fontWeight: 600 }}>{msg}</div>}

      <form className="card" onSubmit={handleSave}>
        <div className="grid-2">
          <div className="field">
            <label>Full Name</label>
            <input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div className="field">
            <label>Preferred Language</label>
            <select className="select" value={form.preferred_language} onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}>
              {languages.map((l) => <option key={l.code} value={l.code}>{l.name} ({l.native})</option>)}
            </select>
          </div>
          <div className="field">
            <label>Age</label>
            <input type="number" className="input" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
          </div>
          <div className="field">
            <label>Gender</label>
            <select className="select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="field">
            <label>Village</label>
            <select className="select" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })}>
              {VILLAGES.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Phone (optional)</label>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="field">
            <label>Blood Group (optional)</label>
            <input className="input" placeholder="e.g. O+" value={form.blood_group} onChange={(e) => setForm({ ...form, blood_group: e.target.value })} />
          </div>
          <div className="field">
            <label>Emergency Contact (optional)</label>
            <input className="input" placeholder="Name & relationship" value={form.emergency_contact} onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <label>Known Allergies (optional)</label>
          <input className="input" value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} />
        </div>
        <div className="field">
          <label>Existing Conditions (optional)</label>
          <input className="input" value={form.chronic_conditions} onChange={(e) => setForm({ ...form, chronic_conditions: e.target.value })} />
        </div>
        <button type="submit" className="btn btn-primary btn-lg">
          <Save size={18} /> Save Profile
        </button>
      </form>
    </div>
  )
}
