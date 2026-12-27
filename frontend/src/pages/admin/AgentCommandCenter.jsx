import React, { useEffect, useState } from 'react'
import { Bot, RefreshCw } from 'lucide-react'
import { api } from '../../services/api'
import { formatDateTime } from '../../utils/formatters'
import AgentNetwork from '../../components/AgentNetwork'
import UrgencyBadge from '../../components/UrgencyBadge'

export default function AgentCommandCenter() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.getAgents().then(setData).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    const timer = setInterval(load, 15000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title flex-center">
            <Bot size={28} color="var(--green-800)" /> AI Agent Command Center
          </h1>
          <p className="page-subtitle">
            Hub-and-spoke view of all 12 real backend agents • Engine: <strong>{data?.orchestration_engine || 'Loading...'}</strong>
          </p>
        </div>
        <div className="flex-center">
          <span className="sim-badge">LIVE LOGS + DEMO STATUS</span>
          <button className="btn btn-sm btn-primary" onClick={load}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {loading && !data && <div className="card">Loading agent telemetry...</div>}

      <AgentNetwork dataOverride={data} />

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3>Recent Backend Agent Audit Logs (from <code>agent_logs</code> table)</h3>
        <div className="table-wrap" style={{ marginTop: '0.75rem' }}>
          <table>
            <thead>
              <tr>
                <th>Agent</th>
                <th>Action</th>
                <th>Summary</th>
                <th>Status</th>
                <th>Duration</th>
                <th>Mode</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {data?.recent_logs?.map((l) => (
                <tr key={l.id}>
                  <td><strong>{l.agent_name}</strong></td>
                  <td><code>{l.action}</code></td>
                  <td>{l.task_summary}</td>
                  <td><UrgencyBadge level={l.status === 'WARNING' ? 'HIGH' : l.status === 'SIMULATED' ? 'MEDIUM' : 'LOW'} label={l.status} /></td>
                  <td>{l.duration_ms} ms</td>
                  <td>{l.is_simulated ? <span className="sim-badge">SIM</span> : 'Live'}</td>
                  <td>{formatDateTime(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
