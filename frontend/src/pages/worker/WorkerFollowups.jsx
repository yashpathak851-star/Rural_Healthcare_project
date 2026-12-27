import React, { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { formatDate } from '../../utils/formatters'
import UrgencyBadge from '../../components/UrgencyBadge'

export default function WorkerFollowups() {
  const [followups, setFollowups] = useState([])
  const [msg, setMsg] = useState('')

  const load = () => api.getFollowups().then(setFollowups).catch(() => {})
  useEffect(() => { load() }, [])

  const act = async (f, payload, label) => {
    try {
      await api.updateFollowup(f.id, payload)
      setMsg(`Follow-up #${f.id}: ${label}`)
      load()
    } catch (err) {
      setMsg(err.message)
    }
  }

  return (
    <div className="portal-inner">
      <div className="page-header">
        <div>
          <h1 className="page-title">Follow-ups Management</h1>
          <p className="page-subtitle">Send reminders, mark visits complete, or escalate worsening symptoms</p>
        </div>
      </div>

      {msg && <div className="card card-soft-green" style={{ marginBottom: '1rem', fontWeight: 600 }}>{msg}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Patient</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Notes</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {followups.map((f) => (
              <tr key={f.id}>
                <td><strong>{f.patient_name}</strong><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{f.patient_village}</div></td>
                <td>{formatDate(f.due_date)}</td>
                <td><UrgencyBadge level={f.status} /></td>
                <td>{f.notes}</td>
                <td>
                  <div className="flex flex-wrap" style={{ gap: '0.35rem' }}>
                    <button className="btn btn-sm btn-soft" onClick={() => act(f, { reminder_sent: true }, 'Reminder sent (simulated)')}>Remind</button>
                    <button className="btn btn-sm btn-primary" onClick={() => act(f, { status: 'COMPLETED', outcome: 'Checked & stabilized by worker.' }, 'Marked Completed')}>Complete</button>
                    <button className="btn btn-sm btn-danger" onClick={() => act(f, { symptoms_worsened: true }, 'Escalated for reassessment')}>Escalate</button>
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
