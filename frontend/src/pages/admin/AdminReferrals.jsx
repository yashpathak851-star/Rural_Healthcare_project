import React, { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { formatDateTime } from '../../utils/formatters'
import UrgencyBadge from '../../components/UrgencyBadge'

export default function AdminReferrals() {
  const [referrals, setReferrals] = useState([])
  useEffect(() => {
    api.getReferrals().then(setReferrals).catch(() => {})
  }, [])

  return (
    <div className="portal-inner">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin — All Referrals</h1>
          <p className="page-subtitle">Full audit visibility across patients, facilities, status & failure-risk predictions</p>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Patient</th>
              <th>Target Facility</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Failure Risk</th>
              <th>Distance / ETA</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {referrals.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.referral_code}</strong></td>
                <td>{r.patient_name}</td>
                <td>{r.target_facility_name}</td>
                <td><UrgencyBadge level={r.priority} /></td>
                <td><UrgencyBadge level={r.status} /></td>
                <td><UrgencyBadge level={r.failure_risk} label={`${r.failure_risk} (${r.failure_risk_score})`} /></td>
                <td>{r.distance_km ?? '—'} km / {r.estimated_travel_minutes ?? '—'} min</td>
                <td>{formatDateTime(r.updated_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
