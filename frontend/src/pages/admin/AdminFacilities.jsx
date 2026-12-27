import React, { useEffect, useState } from 'react'
import { api } from '../../services/api'
import UrgencyBadge from '../../components/UrgencyBadge'

export default function AdminFacilities() {
  const [facilities, setFacilities] = useState([])
  const [msg, setMsg] = useState('')

  const load = () => api.getFacilities().then(setFacilities).catch(() => {})
  useEffect(() => { load() }, [])

  const updateStatus = async (f, status) => {
    try {
      await api.updateFacility(f.facility_id || f.id, { operating_status: status })
      setMsg(`Updated ${f.name} operating status to ${status} (simulated).`)
      load()
    } catch (err) {
      setMsg(err.message)
    }
  }

  return (
    <div className="portal-inner">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin — Facility Capacity Controls</h1>
          <p className="page-subtitle">Toggle simulated operating status to test real-time AI rerouting & risk scoring</p>
        </div>
        <span className="sim-badge">SIMULATED DEMO DATA</span>
      </div>

      {msg && <div className="card card-soft-green" style={{ marginBottom: '1rem', fontWeight: 600 }}>{msg}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Facility</th>
              <th>Type</th>
              <th>Workload</th>
              <th>Emergency</th>
              <th>Status</th>
              <th>Update Status</th>
            </tr>
          </thead>
          <tbody>
            {facilities.map((f) => (
              <tr key={f.facility_id || f.id}>
                <td><strong>{f.name}</strong><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{f.village}</div></td>
                <td>{f.facility_type}</td>
                <td>{Math.round(f.workload_percent)}% ({f.occupied_beds}/{f.total_beds})</td>
                <td>{f.emergency_available ? 'Yes' : 'No'}</td>
                <td><UrgencyBadge level={f.operating_status} /></td>
                <td>
                  <div className="flex flex-wrap" style={{ gap: '0.3rem' }}>
                    {['OPEN', 'BUSY', 'LIMITED', 'CLOSED'].map((st) => (
                      <button
                        key={st}
                        className={`btn btn-sm ${f.operating_status === st ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => updateStatus(f, st)}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
