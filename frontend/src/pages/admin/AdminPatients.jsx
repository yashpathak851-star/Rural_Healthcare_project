import React, { useEffect, useState } from 'react'
import { api } from '../../services/api'
import UrgencyBadge from '../../components/UrgencyBadge'

export default function AdminPatients() {
  const [patients, setPatients] = useState([])
  const [users, setUsers] = useState([])

  useEffect(() => {
    api.getPatients().then(setPatients).catch(() => {})
    api.adminUsers().then(setUsers).catch(() => {})
  }, [])

  return (
    <div className="portal-inner">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin — Patients & Users</h1>
          <p className="page-subtitle">Manage registered accounts and patient records (no government IDs stored)</p>
        </div>
      </div>

      <h3 style={{ marginBottom: '0.6rem' }}>Registered System Users ({users.length})</h3>
      <div className="table-wrap" style={{ marginBottom: '1.5rem' }}>
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Village</th><th>Language</th><th>Status</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.full_name}</strong></td>
                <td>{u.email}</td>
                <td><span className="badge badge-blue" style={{ textTransform: 'capitalize' }}>{u.role}</span></td>
                <td>{u.village || '—'}</td>
                <td>{u.preferred_language.toUpperCase()}</td>
                <td><UrgencyBadge level={u.is_active ? 'OPEN' : 'CLOSED'} label={u.is_active ? 'Active' : 'Inactive'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 style={{ marginBottom: '0.6rem' }}>All Patients ({patients.length})</h3>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Age / Gender</th><th>Village</th><th>Conditions</th><th>Demo</th></tr></thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.full_name}</strong></td>
                <td>{p.age} / {p.gender}</td>
                <td>{p.village}</td>
                <td>{p.chronic_conditions || '—'}</td>
                <td>{p.is_demo ? <span className="sim-badge">DEMO</span> : 'Live'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
