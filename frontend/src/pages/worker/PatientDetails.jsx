import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Activity, ArrowLeft, CalendarPlus, Send } from 'lucide-react'
import { api } from '../../services/api'
import { COMMON_SYMPTOMS, formatDate, formatDateTime } from '../../utils/formatters'
import UrgencyBadge from '../../components/UrgencyBadge'
import FacilityCard from '../../components/FacilityCard'

export default function PatientDetails() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [msg, setMsg] = useState('')
  const [assessmentResult, setAssessmentResult] = useState(null)
  const [vitals, setVitals] = useState({
    symptoms: ['fever', 'cough', 'breathing difficulty'],
    symptom_duration: '2 days',
    severity: 'moderate',
    temperature: '101.4',
    pulse: '98',
    spo2: '93',
    blood_pressure_sys: '138',
    blood_pressure_dia: '88',
  })

  const load = () => api.getPatient(id).then(setData).catch(() => {})
  useEffect(() => { load() }, [id])

  if (!data) return <div className="portal-inner"><div className="card">Loading patient record...</div></div>
  const p = data.patient

  const toggleSymptom = (sym) => {
    setVitals((prev) => ({
      ...prev,
      symptoms: prev.symptoms.includes(sym) ? prev.symptoms.filter((s) => s !== sym) : [...prev.symptoms, sym],
    }))
  }

  const runAssessment = async (e) => {
    e.preventDefault()
    setMsg('')
    try {
      const res = await api.assess({
        patient_id: p.id,
        age: p.age,
        gender: p.gender,
        village: p.village,
        symptoms: vitals.symptoms,
        symptom_duration: vitals.symptom_duration,
        severity: vitals.severity,
        temperature: vitals.temperature ? Number(vitals.temperature) : null,
        pulse: vitals.pulse ? Number(vitals.pulse) : null,
        spo2: vitals.spo2 ? Number(vitals.spo2) : null,
        blood_pressure_sys: vitals.blood_pressure_sys ? Number(vitals.blood_pressure_sys) : null,
        blood_pressure_dia: vitals.blood_pressure_dia ? Number(vitals.blood_pressure_dia) : null,
        save_to_db: true,
      })
      setAssessmentResult(res)
      setMsg(`Assessment completed: Urgency ${res.triage.urgency_level} (${res.triage.urgency_score}/100).`)
      load()
    } catch (err) {
      setMsg(err.message)
    }
  }

  const createRef = async (fac) => {
    try {
      const res = await api.createReferral({
        patient_id: p.id,
        assessment_id: assessmentResult?.assessment_id,
        target_facility_id: fac.facility_id,
        reason: `${vitals.symptoms.join(', ')} | Urgency ${assessmentResult?.triage?.urgency_level || 'MEDIUM'}`,
        priority: assessmentResult?.triage?.urgency_level === 'EMERGENCY' ? 'EMERGENCY' : assessmentResult?.triage?.urgency_level === 'HIGH' ? 'URGENT' : 'NORMAL',
        risk_level: assessmentResult?.triage?.urgency_level || 'MEDIUM',
      })
      setMsg(`Created referral ${res.referral_code} → ${fac.name} (Risk: ${res.failure_risk})`)
      load()
    } catch (err) {
      setMsg(err.message)
    }
  }

  const scheduleFollowup = async () => {
    try {
      const fu = await api.createFollowup({ patient_id: p.id, days_from_now: 3, notes: 'Scheduled by worker after vitals review.', reassessment_needed: true })
      setMsg(`Follow-up scheduled for ${formatDate(fu.due_date)}.`)
      load()
    } catch (err) {
      setMsg(err.message)
    }
  }

  return (
    <div className="portal-inner">
      <Link to="/worker/patients" className="btn btn-sm btn-outline" style={{ marginBottom: '0.8rem' }}>
        <ArrowLeft size={15} /> Back to Patients
      </Link>

      <div className="page-header">
        <div>
          <h1 className="page-title">{p.full_name}</h1>
          <p className="page-subtitle">Age {p.age} • {p.gender} • {p.village} • Conditions: {p.chronic_conditions || 'None'}</p>
        </div>
        <button className="btn btn-soft" onClick={scheduleFollowup}>
          <CalendarPlus size={16} /> Schedule Follow-up
        </button>
      </div>

      {msg && <div className="card card-soft-green" style={{ marginBottom: '1rem', fontWeight: 600 }}>{msg}</div>}

      <form className="card" onSubmit={runAssessment}>
        <h3 className="flex-center"><Activity size={19} color="var(--green-800)" /> Record Vitals & Run AI Triage</h3>
        <div className="chip-group" style={{ margin: '0.6rem 0 0.85rem' }}>
          {COMMON_SYMPTOMS.slice(0, 10).map((s) => (
            <button key={s} type="button" className={`chip ${vitals.symptoms.includes(s) ? 'selected' : ''}`} onClick={() => toggleSymptom(s)}>{s}</button>
          ))}
        </div>
        <div className="grid-4">
          <div className="field">
            <label>Temperature (°F)</label>
            <input type="number" step="0.1" className="input" value={vitals.temperature} onChange={(e) => setVitals({ ...vitals, temperature: e.target.value })} />
          </div>
          <div className="field">
            <label>Pulse (bpm)</label>
            <input type="number" className="input" value={vitals.pulse} onChange={(e) => setVitals({ ...vitals, pulse: e.target.value })} />
          </div>
          <div className="field">
            <label>SpO2 (%)</label>
            <input type="number" step="0.5" className="input" value={vitals.spo2} onChange={(e) => setVitals({ ...vitals, spo2: e.target.value })} />
          </div>
          <div className="grid-2" style={{ gap: '0.4rem' }}>
            <div className="field">
              <label>BP Sys</label>
              <input type="number" className="input" value={vitals.blood_pressure_sys} onChange={(e) => setVitals({ ...vitals, blood_pressure_sys: e.target.value })} />
            </div>
            <div className="field">
              <label>BP Dia</label>
              <input type="number" className="input" value={vitals.blood_pressure_dia} onChange={(e) => setVitals({ ...vitals, blood_pressure_dia: e.target.value })} />
            </div>
          </div>
        </div>
        <div className="flex" style={{ gap: '0.75rem', alignItems: 'center' }}>
          <select className="select" style={{ maxWidth: 180 }} value={vitals.severity} onChange={(e) => setVitals({ ...vitals, severity: e.target.value })}>
            <option value="mild">Mild</option>
            <option value="moderate">Moderate</option>
            <option value="severe">Severe</option>
            <option value="critical">Critical</option>
          </select>
          <button type="submit" className="btn btn-primary"><Send size={16} /> Assess & Rank Facilities</button>
        </div>
      </form>

      {assessmentResult && (
        <div style={{ marginTop: '1.25rem' }}>
          <div className="card card-soft-blue" style={{ marginBottom: '1rem' }}>
            <strong>Urgency: <UrgencyBadge level={assessmentResult.triage.urgency_level} /></strong> — {assessmentResult.triage.triage_explanation}
          </div>
          <div className="grid-3">
            {assessmentResult.top_facilities?.map((f, i) => (
              <FacilityCard key={f.facility_id} facility={f} rank={i + 1} actionLabel="Create Referral Here" onSelect={createRef} />
            ))}
          </div>
        </div>
      )}

      <div className="grid-2" style={{ marginTop: '1.25rem' }}>
        <div className="card">
          <h3>Assessment History ({data.assessments.length})</h3>
          {data.assessments.map((a) => (
            <div key={a.id} className="card-soft-green" style={{ padding: '0.65rem', borderRadius: 10, marginBottom: '0.5rem', fontSize: '0.84rem' }}>
              <div className="flex-between">
                <UrgencyBadge level={a.urgency_level} />
                <span>{formatDateTime(a.created_at)}</span>
              </div>
              <div style={{ marginTop: 4 }}>Temp: {a.temperature ?? '—'}°F | Pulse: {a.pulse ?? '—'} | SpO2: {a.spo2 ?? '—'}% | BP: {a.blood_pressure_sys ?? '—'}/{a.blood_pressure_dia ?? '—'}</div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>Referrals ({data.referrals.length}) & Follow-ups ({data.followups.length})</h3>
          {data.referrals.map((r) => (
            <div key={r.id} className="card-soft-blue" style={{ padding: '0.65rem', borderRadius: 10, marginBottom: '0.5rem', fontSize: '0.84rem' }}>
              <div className="flex-between"><strong>{r.referral_code}</strong><UrgencyBadge level={r.status} /></div>
              <div>Risk: {r.failure_risk} • {r.reason}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
