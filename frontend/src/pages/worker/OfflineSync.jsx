import React, { useState } from 'react'
import { CloudUpload, Trash2, Wifi, WifiOff } from 'lucide-react'
import { useOffline } from '../../context/OfflineContext'
import { VILLAGES } from '../../utils/formatters'

export default function OfflineSync() {
  const {
    browserOnline,
    simulatedOffline,
    setSimulatedOffline,
    isOffline,
    queue,
    pendingCount,
    syncing,
    lastSyncResult,
    queueItem,
    syncNow,
    clearQueue,
  } = useOffline()

  const [draft, setDraft] = useState({ full_name: '', age: 45, village: 'Muradnagar', reason: 'Fever and cough follow-up' })
  const [msg, setMsg] = useState('')

  const addDraft = (e) => {
    e.preventDefault()
    queueItem('patients', { full_name: draft.full_name, age: Number(draft.age), gender: 'Other', village: draft.village })
    queueItem('referrals', { reason: draft.reason, priority: 'NORMAL', risk_level: 'MEDIUM' })
    setDraft({ full_name: '', age: 45, village: 'Muradnagar', reason: 'Fever and cough follow-up' })
    setMsg('Queued patient + referral draft in browser localStorage!')
  }

  const handleSync = async () => {
    setMsg('')
    try {
      const res = await syncNow()
      if (res) setMsg(`Synced ${res.total_synced} record(s) to the backend database!`)
    } catch (err) {
      setMsg(err.message || 'Sync failed.')
    }
  }

  return (
    <div className="portal-inner">
      <div className="page-header">
        <div>
          <h1 className="page-title">Offline Mode & Sync Queue</h1>
          <p className="page-subtitle">Prototype low-connectivity workflow using browser localStorage + batch FastAPI synchronization</p>
        </div>
        <span className="sim-badge">PROTOTYPE FUNCTIONALITY</span>
      </div>

      <div className={`card ${isOffline ? 'card-emergency' : 'card-soft-green'}`} style={{ marginBottom: '1.25rem' }}>
        <div className="flex-between">
          <div className="flex-center">
            {isOffline ? <WifiOff size={24} color="var(--red-600)" /> : <Wifi size={24} color="var(--green-800)" />}
            <div>
              <h3 style={{ margin: 0 }}>{isOffline ? 'Offline Mode Active' : 'Connected — Online'}</h3>
              <div style={{ fontSize: '0.84rem' }}>
                Browser network: <b>{browserOnline ? 'Online' : 'Offline'}</b> • Pending queued items: <b>{pendingCount}</b>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap" style={{ gap: '0.5rem' }}>
            <button className="btn btn-outline" onClick={() => setSimulatedOffline((v) => !v)}>
              {simulatedOffline ? 'Simulate Reconnect' : 'Simulate Offline Mode'}
            </button>
            <button className="btn btn-primary" onClick={handleSync} disabled={isOffline || pendingCount === 0 || syncing}>
              <CloudUpload size={16} /> {syncing ? 'Syncing...' : `Sync Now (${pendingCount})`}
            </button>
          </div>
        </div>
      </div>

      {msg && <div className="card card-soft-blue" style={{ marginBottom: '1rem', fontWeight: 600 }}>{msg}</div>}

      <div className="grid-2">
        <form className="card" onSubmit={addDraft}>
          <h3>Add Offline Draft (Stored in localStorage)</h3>
          <div className="field">
            <label>Patient Name</label>
            <input className="input" required placeholder="e.g. Geeta Devi" value={draft.full_name} onChange={(e) => setDraft({ ...draft, full_name: e.target.value })} />
          </div>
          <div className="grid-2">
            <div className="field">
              <label>Age</label>
              <input type="number" className="input" value={draft.age} onChange={(e) => setDraft({ ...draft, age: e.target.value })} />
            </div>
            <div className="field">
              <label>Village</label>
              <select className="select" value={draft.village} onChange={(e) => setDraft({ ...draft, village: e.target.value })}>
                {VILLAGES.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Referral Note</label>
            <input className="input" value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">Save Draft Locally</button>
        </form>

        <div className="card">
          <div className="flex-between">
            <h3 style={{ margin: 0 }}>Pending Queue ({pendingCount})</h3>
            {pendingCount > 0 && (
              <button className="btn btn-sm btn-outline" onClick={clearQueue}><Trash2 size={14} /> Clear</button>
            )}
          </div>
          <div style={{ marginTop: '0.75rem', fontSize: '0.86rem' }}>
            <div><strong>Patient drafts:</strong> {queue.patients.length}</div>
            <div><strong>Assessment drafts:</strong> {queue.assessments.length}</div>
            <div><strong>Referral drafts:</strong> {queue.referrals.length}</div>
          </div>
          {queue.patients.map((p) => (
            <div key={p.client_draft_id} className="card-soft-green" style={{ padding: '0.5rem 0.7rem', borderRadius: 8, marginTop: '0.45rem', fontSize: '0.82rem' }}>
              Patient: <strong>{p.full_name}</strong> ({p.age}, {p.village})
            </div>
          ))}
          {lastSyncResult && (
            <div className="card-soft-blue" style={{ padding: '0.65rem', borderRadius: 8, marginTop: '0.9rem', fontSize: '0.82rem' }}>
              <strong>Last Sync:</strong> Synced {lastSyncResult.total_synced} record(s) (Patients: {lastSyncResult.synced?.patients}, Assessments: {lastSyncResult.synced?.assessments}, Referrals: {lastSyncResult.synced?.referrals}).
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
