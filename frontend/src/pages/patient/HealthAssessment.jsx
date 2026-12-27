import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, Keyboard, Mic, MicOff, Sparkles } from 'lucide-react'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { useSpeech } from '../../hooks/useSpeech'
import { COMMON_SYMPTOMS, VILLAGES } from '../../utils/formatters'
import UrgencyBadge from '../../components/UrgencyBadge'
import FacilityCard from '../../components/FacilityCard'
import DisclaimerBanner from '../../components/DisclaimerBanner'
import DemoWorkflowModal from '../../components/DemoWorkflowModal'

export default function HealthAssessment() {
  const { user, patientId } = useAuth()
  const { language, langMeta } = useLanguage()
  const speech = useSpeech(langMeta.speech)
  const navigate = useNavigate()

  const [inputTab, setInputTab] = useState('text') // 'text' | 'voice'
  const [form, setForm] = useState({
    age: 58,
    gender: 'Male',
    village: user?.village || 'Muradnagar',
    symptoms: ['fever', 'cough', 'breathing difficulty'],
    symptom_text: '',
    symptom_duration: '3 days',
    severity: 'severe',
    temperature: '102.2',
    pulse: '108',
    spo2: '91',
    blood_pressure_sys: '146',
    blood_pressure_dia: '92',
  })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [refMessage, setRefMessage] = useState('')
  const [demoOpen, setDemoOpen] = useState(false)

  const toggleSymptom = (sym) => {
    setForm((prev) => ({
      ...prev,
      symptoms: prev.symptoms.includes(sym)
        ? prev.symptoms.filter((s) => s !== sym)
        : [...prev.symptoms, sym],
    }))
  }

  const handleVoice = () => {
    if (speech.listening) {
      speech.stopListening()
      return
    }
    speech.listen((txt) => {
      setForm((prev) => ({
        ...prev,
        symptom_text: prev.symptom_text ? `${prev.symptom_text} ${txt}` : txt,
      }))
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setRefMessage('')
    setLoading(true)
    try {
      const payload = {
        patient_id: patientId || undefined,
        age: Number(form.age),
        gender: form.gender,
        village: form.village,
        symptoms: form.symptoms,
        symptom_text: form.symptom_text,
        symptom_duration: form.symptom_duration,
        severity: form.severity,
        temperature: form.temperature ? Number(form.temperature) : null,
        pulse: form.pulse ? Number(form.pulse) : null,
        spo2: form.spo2 ? Number(form.spo2) : null,
        blood_pressure_sys: form.blood_pressure_sys ? Number(form.blood_pressure_sys) : null,
        blood_pressure_dia: form.blood_pressure_dia ? Number(form.blood_pressure_dia) : null,
        language,
        save_to_db: Boolean(patientId),
      }
      const res = await api.assess(payload)
      setResult(res)
      sessionStorage.setItem('rc_last_assessment', JSON.stringify(res))
    } catch (err) {
      setError(err.message || 'Assessment failed. Please check inputs.')
    } finally {
      setLoading(false)
    }
  }

  const createReferralFromFac = async (fac) => {
    if (!user) {
      navigate('/login')
      return
    }
    if (!patientId) {
      setRefMessage('Sign in as a Patient or create referrals from Worker/Admin Patient Details.')
      return
    }
    try {
      const res = await api.createReferral({
        patient_id: patientId,
        assessment_id: result?.assessment_id || undefined,
        target_facility_id: fac.facility_id,
        reason: `Urgency ${result?.triage?.urgency_level}: ${form.symptoms.join(', ') || form.symptom_text}`,
        priority: result?.triage?.urgency_level === 'EMERGENCY' ? 'EMERGENCY' : result?.triage?.urgency_level === 'HIGH' ? 'URGENT' : 'NORMAL',
        risk_level: result?.triage?.urgency_level || 'MEDIUM',
        transport_mode: fac.transport?.recommended_transport || 'Auto',
      })
      setRefMessage(`Referral ${res.referral_code} created to ${fac.name}! Failure risk: ${res.failure_risk}.`)
    } catch (err) {
      setRefMessage(err.message || 'Could not create referral.')
    }
  }

  return (
    <div className={user?.role === 'patient' ? '' : 'container page'}>
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Health Assessment</h1>
          <p className="page-subtitle">Two-column live triage: Orchestrator → Triage → Facility Intelligence → Transport Check</p>
        </div>
        <button className="btn btn-soft" onClick={() => setDemoOpen(true)}>
          <Sparkles size={16} /> One-Click Demo (Age 58)
        </button>
      </div>

      <DisclaimerBanner showSimulated />

      {/* Two-Column Layout */}
      <div className="grid-2" style={{ marginTop: '1.25rem', alignItems: 'start' }}>
        {/* LEFT COLUMN: Text & Voice Input Tabs */}
        <form className="card" onSubmit={handleSubmit}>
          <div className="tab-bar" role="tablist">
            <button type="button" role="tab" aria-selected={inputTab === 'text'} className={`tab-btn ${inputTab === 'text' ? 'active' : ''}`} onClick={() => setInputTab('text')}>
              <Keyboard size={16} /> Text Input
            </button>
            <button type="button" role="tab" aria-selected={inputTab === 'voice'} className={`tab-btn ${inputTab === 'voice' ? 'active' : ''}`} onClick={() => setInputTab('voice')}>
              <Mic size={16} /> Voice Input
            </button>
          </div>

          {inputTab === 'voice' && (
            <div className="card-soft-blue" style={{ padding: '1rem', borderRadius: 14, textAlign: 'center', marginBottom: '1rem', border: '1px solid var(--blue-100)' }}>
              <button
                type="button"
                className={`btn btn-lg ${speech.listening ? 'btn-danger' : 'btn-blue'}`}
                style={{ borderRadius: 999 }}
                onClick={handleVoice}
              >
                {speech.listening ? <><MicOff size={20} /> Listening... Tap to Stop</> : <><Mic size={20} /> Speak Symptoms ({langMeta.native})</>}
              </button>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.55rem 0 0' }}>
                {speech.sttSupported ? 'Your spoken words appear in the description box below.' : 'Voice recognition is unsupported in this browser — use Text Input tab.'}
              </p>
            </div>
          )}

          <div className="grid-2" style={{ gap: '0.7rem' }}>
            <div className="field">
              <label>Age</label>
              <input type="number" min={0} max={120} className="input" required value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
            </div>
            <div className="field">
              <label>Gender</label>
              <select className="select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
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
              <label>Severity</label>
              <select className="select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                <option value="mild">Mild</option>
                <option value="moderate">Moderate</option>
                <option value="severe">Severe</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>Symptoms (tap to select)</label>
            <div className="chip-group">
              {COMMON_SYMPTOMS.slice(0, 12).map((sym) => (
                <button key={sym} type="button" className={`chip ${form.symptoms.includes(sym) ? 'selected' : ''}`} onClick={() => toggleSymptom(sym)}>
                  {sym}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-2" style={{ gap: '0.7rem' }}>
            <div className="field">
              <label>Symptom Description</label>
              <textarea className="textarea" rows={2} placeholder="Describe symptoms in simple words..." value={form.symptom_text} onChange={(e) => setForm({ ...form, symptom_text: e.target.value })} />
            </div>
            <div className="field">
              <label>Duration</label>
              <input className="input" placeholder="e.g. 3 days" value={form.symptom_duration} onChange={(e) => setForm({ ...form, symptom_duration: e.target.value })} />
            </div>
          </div>

          <div className="card-soft-green" style={{ padding: '0.85rem', borderRadius: 12, marginBottom: '0.95rem' }}>
            <strong style={{ fontSize: '0.84rem', color: 'var(--green-900)' }}>Optional Vitals</strong>
            <div className="grid-4" style={{ marginTop: '0.45rem', gap: '0.45rem' }}>
              <div className="field" style={{ marginBottom: 0 }}>
                <label style={{ fontSize: '0.76rem' }}>Temp °F</label>
                <input type="number" step="0.1" className="input" value={form.temperature} onChange={(e) => setForm({ ...form, temperature: e.target.value })} />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label style={{ fontSize: '0.76rem' }}>Pulse</label>
                <input type="number" className="input" value={form.pulse} onChange={(e) => setForm({ ...form, pulse: e.target.value })} />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label style={{ fontSize: '0.76rem' }}>SpO2 %</label>
                <input type="number" step="0.5" className="input" value={form.spo2} onChange={(e) => setForm({ ...form, spo2: e.target.value })} />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label style={{ fontSize: '0.76rem' }}>BP Sys</label>
                <input type="number" className="input" value={form.blood_pressure_sys} onChange={(e) => setForm({ ...form, blood_pressure_sys: e.target.value })} />
              </div>
            </div>
          </div>

          {error && <div className="disclaimer-strip emergency" style={{ marginBottom: '0.8rem' }}>{error}</div>}

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
            <Activity size={18} /> {loading ? 'Coordinating AI Agents...' : 'Run AI Urgency Assessment'}
          </button>
        </form>

        {/* RIGHT COLUMN: Assessment Result, Risk Level, Reason, Top 3 Facilities & Next Step */}
        <div className="stack">
          {!result && (
            <div className="card card-soft-green" style={{ padding: '2.2rem', textAlign: 'center' }}>
              <Activity size={36} color="var(--green-700)" style={{ marginBottom: '0.5rem' }} />
              <h3 style={{ color: 'var(--green-950)' }}>Ready for Assessment</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Submit symptoms using Text or Voice Input on the left to receive your non-diagnostic urgency level, explanation, next step, and Top 3 suitable facilities ranked beyond distance.
              </p>
            </div>
          )}

          {result && (
            <>
              {(result.triage?.urgency_level === 'EMERGENCY' || result.triage?.urgency_level === 'HIGH') && (
                <DisclaimerBanner emergency />
              )}

              <div className={`card ${result.triage?.urgency_level === 'EMERGENCY' ? 'card-emergency' : 'card-soft-green'}`}>
                <div className="flex-between">
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                    ASSESSMENT RESULT • {result.orchestration_engine} ({result.elapsed_ms} ms)
                  </span>
                  <span className="sim-badge">NO DIAGNOSIS</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', margin: '0.5rem 0' }}>
                  <h2 style={{ margin: 0 }}>Risk Level:</h2>
                  <UrgencyBadge level={result.triage?.urgency_level} />
                  <strong>({result.triage?.urgency_score}/100)</strong>
                </div>
                <p style={{ margin: '0.4rem 0', fontSize: '0.92rem' }}>
                  <strong>Reason:</strong> {result.triage?.triage_explanation}
                </p>
                <div className="card" style={{ background: '#fff', marginTop: '0.6rem', padding: '0.75rem' }}>
                  <strong>Recommended Next Step:</strong> {result.triage?.recommended_next_step}
                </div>
              </div>

              {result.comparison_insight && (
                <div className="card card-soft-blue" style={{ fontSize: '0.88rem' }}>
                  <strong style={{ color: 'var(--blue-800)' }}>Why Not Just Nearest?</strong> {result.comparison_insight}
                </div>
              )}

              {refMessage && (
                <div className="card card-soft-green" style={{ borderColor: 'var(--green-700)', fontWeight: 600 }}>
                  {refMessage}
                </div>
              )}

              <div className="stack">
                <h3 style={{ margin: 0, color: 'var(--green-950)' }}>Top 3 Suitable Facilities</h3>
                {result.top_facilities?.map((f, i) => (
                  <FacilityCard
                    key={f.facility_id}
                    facility={f}
                    rank={i + 1}
                    actionLabel="Create Digital Referral"
                    onSelect={createReferralFromFac}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <DemoWorkflowModal open={demoOpen} onClose={() => setDemoOpen(false)} />
    </div>
  )
}
