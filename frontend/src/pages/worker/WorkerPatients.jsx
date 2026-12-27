import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { api } from '../../services/api'
import { useOffline } from '../../context/OfflineContext'
import { VILLAGES } from '../../utils/formatters'

export default function WorkerPatients() {
  const [patients, setPatients] = useState([])
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [msg, setMsg] = useState('')
  const { isOffline, queueItem } = useOffline()
  const [form, setForm] = useState({
    full_name: '',
    age: 40,
    gender: 'Female',
    village: 'Muradnagar',
    phone: '',
    preferred_language: 'hi',
    chronic_conditions: '',
  })

  const load = () => {
    const q = search ? `search=${encodeURIComponent(search)}` : ''
    api.getPatients(q).then(setPatients).catch(() => {})
  }
  useEffect(() => { load() }, [search])

  const handleAdd = async (e) => {
    e.preventDefault()
    if (isOffline) {
      queueItem('patients', { ...form, age: Number(form.age) })
      setMsg('Offline Mode Active: Patient saved to browser localStorage queue for later sync.')
      setShowAdd(false)
      setForm({ full_name: '', age: 40, gender: 'Female', village: 'Muradnagar', phone: '', preferred_language: 'hi', chronic_conditions: '' })
      return
    }
    try {
      await api.createPatient({ ...form, age: Number(form.age) })
      setMsg('Patient registered successfully.')
      setShowAdd(false)
      setForm({ full_name: '', age: 40, gender: 'Female', village: 'Muradnagar', phone: '', preferred_language: 'hi', chronic_conditions: '' })
      load()
    } catch (err) {
      setMsg(err.message)
    }
  }

  return (
    <div className="portal-inner">
      <div className="page-header">
        <div>
          <h1 className="page-title">Patients Directory</h1>
          <p className="page-subtitle">Add patients, open details to record vitals, run triage & create referrals</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd((v) => !v)}>
          <Plus size={16} /> {showAdd ? 'Close Form' : 'Add Patient'}
        </button>
      </div>

      {msg && <div className="card card-soft-green" style={{ marginBottom: '1rem', fontWeight: 600 }}>{msg}</div>}

      {showAdd && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleAdd}>
          <h3>{isOffline ? 'Queue Patient Draft (Offline Mode)' : 'Register New Patient'}</h3>
          <div className="grid-3">
            <div className="field">
              <label>Full Name</label>
              <input className="input" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div className="field">
              <label>Age</label>
              <input type="number" min={0} max={120} className="input" required value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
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
              <label>Known Conditions (optional)</label>
              <input className="input" value={form.chronic_conditions} onChange={(e) => setForm({ ...form, chronic_conditions: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">{isOffline ? 'Save to Offline Queue' : 'Save Patient'}</button>
        </form>
      )}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="flex-center">
          <Search size={17} color="var(--text-muted)" />
          <input className="input" placeholder="Search patients by name..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Patient</th>
              <th>Age / Gender</th>
              <th>Village</th>
              <th>Language</th>
              <th>Conditions</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.full_name}</strong></td>
                <td>{p.age} / {p.gender}</td>
                <td>{p.village}</td>
                <td><span className="badge badge-neutral">{p.preferred_language.toUpperCase()}</span></td>
                <td>{p.chronic_conditions || '—'}</td>
                <td>
                  <Link to={`/worker/patients/${p.id}`} className="btn btn-sm btn-primary">Open Details →</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
