import React, { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BarChart3,
  Bot,
  Building2,
  CalendarCheck2,
  GitBranch,
  Globe,
  Mic,
  ShieldAlert,
  Siren,
  Truck,
  WifiOff,
} from 'lucide-react'
import { api } from '../services/api'
import { formatDateTime } from '../utils/formatters'

const ICON_MAP = {
  'AI Orchestrator Agent': Bot,
  'Language & Localization Agent': Globe,
  'AI Chat & Voice Assistant Agent': Mic,
  'Triage Agent': Activity,
  'Facility Intelligence Agent': Building2,
  'Transport & Reachability Agent': Truck,
  'Referral Coordination Agent': GitBranch,
  'Referral Failure Prediction Agent': ShieldAlert,
  'Emergency Response Agent': Siren,
  'Follow-up Agent': CalendarCheck2,
  'Offline & Sync Agent': WifiOff,
  'Health Analytics Agent': BarChart3,
}

const SHORT_LABEL = {
  'AI Orchestrator Agent': 'AI Orchestrator',
  'Language & Localization Agent': 'Language Agent',
  'AI Chat & Voice Assistant Agent': 'Chat & Voice Agent',
  'Triage Agent': 'Triage Agent',
  'Facility Intelligence Agent': 'Facility Intelligence',
  'Transport & Reachability Agent': 'Transport & Reachability',
  'Referral Coordination Agent': 'Referral Coordination',
  'Referral Failure Prediction Agent': 'Risk Prediction Agent',
  'Emergency Response Agent': 'Emergency Agent',
  'Follow-up Agent': 'Follow-up Agent',
  'Offline & Sync Agent': 'Offline Sync Agent',
  'Health Analytics Agent': 'Analytics Agent',
}

export default function AgentNetwork({ dataOverride = null, compact = false }) {
  const [data, setData] = useState(dataOverride)
  const [selectedName, setSelectedName] = useState('AI Orchestrator Agent')

  useEffect(() => {
    if (dataOverride) {
      setData(dataOverride)
      return
    }
    const load = () => api.getAgents().then(setData).catch(() => {})
    load()
    const id = setInterval(load, 15000)
    return () => clearInterval(id)
  }, [dataOverride])

  const agents = data?.agents || []
  const centerAgent = useMemo(
    () => agents.find((a) => a.name === 'AI Orchestrator Agent') || {
      name: 'AI Orchestrator Agent',
      role: 'Central Workflow Coordinator',
      status: 'ACTIVE',
      current_task: 'Coordinating LangGraph multi-agent workflow',
      last_action: 'Standing by for assessment & referral pipeline',
      activity_count: 0,
    },
    [agents]
  )
  const orbitAgents = useMemo(
    () => agents.filter((a) => a.name !== 'AI Orchestrator Agent'),
    [agents]
  )

  const selected = agents.find((a) => a.name === selectedName) || centerAgent

  // Compute elliptical orbit positions for the 11 outer agents
  const positions = useMemo(() => {
    const cx = 50
    const cy = 50
    const rx = 39.5
    const ry = 39
    return orbitAgents.map((agent, idx) => {
      const angle = ((Math.PI * 2) / Math.max(orbitAgents.length, 1)) * idx - Math.PI / 2
      return {
        agent,
        x: cx + rx * Math.cos(angle),
        y: cy + ry * Math.sin(angle),
      }
    })
  }, [orbitAgents])

  return (
    <div className="agent-network-shell">
      <div className="flex-between" style={{ marginBottom: '0.85rem' }}>
        <div>
          <span className="badge badge-blue" style={{ marginBottom: 4 }}>
            {data?.orchestration_engine || 'LangGraph Multi-Agent Architecture'}
          </span>
          <h2 style={{ margin: 0, color: 'var(--green-950)', fontSize: compact ? '1.3rem' : '1.55rem' }}>
            Interactive AI Agent Network
          </h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Click any agent node to inspect its purpose, live backend status, and recent audit activity.
          </p>
        </div>
        <span className="sim-badge">REAL LOGS + DEMO MODE</span>
      </div>

      {/* Desktop Hub-and-Spoke Interactive SVG Stage */}
      <div className="agent-network-stage" style={compact ? { height: 560 } : undefined}>
        <svg className="agent-network-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {positions.map(({ agent, x, y }) => {
            const isSel = selectedName === agent.name
            const isAlert = agent.status === 'ALERT'
            return (
              <line
                key={agent.name}
                x1="50"
                y1="50"
                x2={x}
                y2={y}
                className={`agent-edge ${isSel ? 'active' : isAlert ? 'alert' : ''}`}
              />
            )
          })}
        </svg>

        {/* Center AI Orchestrator */}
        <button
          type="button"
          className="agent-center-hub"
          onClick={() => setSelectedName(centerAgent.name)}
          aria-label="Inspect AI Orchestrator Agent"
        >
          <Bot size={32} />
          <div style={{ fontWeight: 800, fontSize: '0.94rem', marginTop: 6 }}>AI Orchestrator</div>
          <div style={{ fontSize: '0.7rem', opacity: 0.9, marginTop: 2 }}>Central Hub</div>
          <span
            style={{
              marginTop: 6,
              fontSize: '0.66rem',
              fontWeight: 700,
              background: 'rgba(255,255,255,0.22)',
              padding: '2px 8px',
              borderRadius: 999,
            }}
          >
            ● {centerAgent.status} • {centerAgent.activity_count} runs
          </span>
        </button>

        {/* 11 Orbiting Specialized Agents */}
        {positions.map(({ agent, x, y }) => {
          const Icon = ICON_MAP[agent.name] || Bot
          const isSel = selectedName === agent.name
          const isAlert = agent.status === 'ALERT'
          const dotCls = isAlert ? 'pulse-dot alert' : agent.status === 'DEMO ACTIVE' ? 'pulse-dot demo' : 'pulse-dot'
          return (
            <button
              type="button"
              key={agent.name}
              className={`agent-orbit-node ${isSel ? 'selected' : ''} ${isAlert ? 'alert' : ''}`}
              style={{ left: `${x}%`, top: `${y}%` }}
              onClick={() => setSelectedName(agent.name)}
            >
              <div className="flex-between" style={{ gap: '0.25rem', flexWrap: 'nowrap' }}>
                <span className="flex-center" style={{ gap: '0.35rem', minWidth: 0 }}>
                  <Icon size={15} color={isAlert ? '#dc2626' : '#166534'} style={{ flexShrink: 0 }} />
                  <strong style={{ fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {SHORT_LABEL[agent.name] || agent.name}
                  </strong>
                </span>
                <span className={dotCls} style={{ width: 7, height: 7, flexShrink: 0 }} />
              </div>
              <div style={{ fontSize: '0.67rem', color: 'var(--text-muted)', marginTop: 2 }}>
                {agent.status} • {agent.activity_count} logs
              </div>
            </button>
          )
        })}
      </div>

      {/* Tablet / Mobile fallback responsive grid */}
      <div className="agent-mobile-grid">
        {[centerAgent, ...orbitAgents].map((agent) => {
          const Icon = ICON_MAP[agent.name] || Bot
          const isSel = selectedName === agent.name
          return (
            <button
              type="button"
              key={agent.name}
              className={`card ${isSel ? 'step-active-glow' : ''}`}
              style={{ textAlign: 'left', padding: '0.8rem', cursor: 'pointer' }}
              onClick={() => setSelectedName(agent.name)}
            >
              <div className="flex-between">
                <strong className="flex-center" style={{ fontSize: '0.85rem' }}>
                  <Icon size={16} color="var(--green-800)" /> {SHORT_LABEL[agent.name] || agent.name}
                </strong>
                <span className="badge badge-low">{agent.status}</span>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 4 }}>{agent.role}</div>
            </button>
          )
        })}
      </div>

      {/* Selected Agent Live Inspector Panel */}
      <div
        className="card"
        style={{
          marginTop: '1rem',
          borderLeft: '5px solid var(--green-700)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '0.9rem',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--blue-700)', textTransform: 'uppercase' }}>
            Selected Agent Inspector
          </div>
          <h3 style={{ margin: '0.2rem 0 0', color: 'var(--green-950)' }}>{selected.name}</h3>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{selected.role}</div>
        </div>
        <div style={{ fontSize: '0.85rem' }}>
          <strong>Purpose:</strong> {selected.current_task}
        </div>
        <div style={{ fontSize: '0.84rem' }}>
          <strong>Recent Activity:</strong> {selected.last_action}
          {selected.last_action_time && (
            <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)', marginTop: 2 }}>
              {formatDateTime(selected.last_action_time)} • {selected.activity_count} backend log(s)
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
