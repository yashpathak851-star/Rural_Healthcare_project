import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import FacilityCard from '../../components/FacilityCard'
import FacilityMap from '../../components/FacilityMap'
import DisclaimerBanner from '../../components/DisclaimerBanner'

export default function RecommendedFacilities() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [highlightId, setHighlightId] = useState(null)

  useEffect(() => {
    const cached = sessionStorage.getItem('rc_last_assessment')
    if (cached) {
      try {
        const parsed = JSON.parse(cached)
        setData(parsed)
        setHighlightId(parsed.top_facilities?.[0]?.facility_id)
        return
      } catch {}
    }
    api
      .recommendFacilities({ symptoms: ['fever', 'cough', 'breathing difficulty'], urgency_level: 'HIGH', village: 'Muradnagar', limit: 5 })
      .then((res) => {
        setData(res)
        setHighlightId(res.top_facilities?.[0]?.facility_id)
      })
      .catch(() => {})
  }, [])

  const top = data?.top_facilities || []

  return (
    <div className={user?.role === 'patient' ? '' : 'container page'}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Recommended Facilities Comparison</h1>
          <p className="page-subtitle">Top 3 suitable options weighed by specialist, emergency readiness, workload & reachability</p>
        </div>
        <Link to="/patient/assessment" className="btn btn-primary">Re-run AI Assessment</Link>
      </div>

      <DisclaimerBanner showSimulated />

      {data?.comparison_insight && (
        <div className="card card-soft-blue" style={{ marginTop: '1rem' }}>
          <strong>Suitability vs Distance Insight:</strong> {data.comparison_insight}
        </div>
      )}

      <div className="grid-3" style={{ marginTop: '1.25rem' }}>
        {top.slice(0, 3).map((f, i) => (
          <FacilityCard key={f.facility_id} facility={f} rank={i + 1} actionLabel="Show on Map" onSelect={(item) => setHighlightId(item.facility_id)} />
        ))}
      </div>

      {top.length > 0 && (
        <div className="table-wrap" style={{ marginTop: '1.25rem' }}>
          <table>
            <thead>
              <tr>
                <th>Facility</th>
                <th>Suitability</th>
                <th>Distance / ETA</th>
                <th>Workload</th>
                <th>Emergency</th>
                <th>Ambulance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {top.map((f) => (
                <tr key={f.facility_id}>
                  <td><strong>{f.name}</strong><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{f.facility_type}</div></td>
                  <td><strong style={{ color: 'var(--green-800)' }}>{f.suitability_score}/100</strong></td>
                  <td>{f.distance_km} km / ~{f.travel_minutes} min</td>
                  <td>{Math.round(f.workload_percent)}%</td>
                  <td>{f.emergency_available ? 'Yes (Sim)' : 'No'}</td>
                  <td>{f.ambulance_available ? 'Yes (Sim)' : 'No'}</td>
                  <td>{f.operating_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ marginTop: '1.25rem' }}>
        <FacilityMap facilities={top} height={350} highlightId={highlightId} />
      </div>
    </div>
  )
}
