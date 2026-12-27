import React, { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { api } from '../../services/api'
import { formatDate } from '../../utils/formatters'
import UrgencyBadge from '../../components/UrgencyBadge'

export default function PatientFollowups() {
  const [followups, setFollowups] = useState([])
  const [msg, setMsg] = useState('')

  const load = () => api.getFollowups().then(setFollowups).catch(() => {})
  useEffect(() => { load() }, [])

  const escalate = async (fu) => {
    try {
      await api.updateFollowup(fu.id, {
        symptoms_worsened: true,
        notes: 'Patient reported worsening symptoms — escalated for reassessment.',
      })
      setMsg(`Follow-up #${fu.id} escalated. A healthcare worker should review promptly.`)
      load()
    } catch (err) {
      setMsg(err.message)
    }
  }

  return (
    <div className="portal-inner">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Follow-ups & Reminders</h1>
          <p className="page-subtitle">Stay on track with post-referral checkups and escalate if symptoms worsen</p>
        </div>
      </div>

      {msg && <div className="card card-soft-green" style={{ marginBottom: '1rem', fontWeight: 600 }}>{msg}</div>}

      <div className="stack">
        {followups.map((f) => (
          <div key={f.id} className="card">
            <div className="flex-between">
              <div>
                <h3 style={{ margin: 0 }}>Due Date: {formatDate(f.due_date)}</h3>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {f.reminder_sent ? 'Reminder sent (simulated)' : 'Reminder scheduled'}
                </div>
              </div>
              <UrgencyBadge level={f.status} />
            </div>
            <p style={{ margin: '0.6rem 0', fontSize: '0.92rem' }}>{f.notes}</p>
            {f.outcome && <div className="card-soft-green" style={{ padding: '0.5rem 0.7rem', borderRadius: 8, fontSize: '0.84rem' }}><CheckCircle2 size={14} /> Outcome: {f.outcome}</div>}
            {f.status !== 'COMPLETED' && (
              <div style={{ marginTop: '0.7rem' }}>
                <button className="btn btn-sm btn-danger" onClick={() => escalate(f)}>
                  <AlertTriangle size={14} /> Symptoms Worsened — Request Escalation
                </button>
              </div>
            )}
          </div>
        ))}
        {followups.length === 0 && <div className="card">No follow-ups scheduled yet.</div>}
      </div>
    </div>
  )
}
