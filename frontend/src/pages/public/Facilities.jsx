import React, { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { api } from '../../services/api'
import { VILLAGES } from '../../utils/formatters'
import FacilityCard from '../../components/FacilityCard'
import FacilityMap from '../../components/FacilityMap'
import DisclaimerBanner from '../../components/DisclaimerBanner'

export default function Facilities() {
  const [facilities, setFacilities] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [emergencyOnly, setEmergencyOnly] = useState(false)
  const [village, setVillage] = useState('Muradnagar')
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (village) params.set('village', village)
    if (typeFilter) params.set('facility_type', typeFilter)
    if (emergencyOnly) params.set('emergency_only', 'true')
    if (search) params.set('search', search)
    api
      .getFacilities(params.toString())
      .then(setFacilities)
      .catch(() => setFacilities([]))
      .finally(() => setLoading(false))
  }, [village, typeFilter, emergencyOnly, search])

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Ghaziabad Healthcare Facilities & Suitability Map</h1>
          <p className="page-subtitle">
            {facilities.length} simulated facilities across Ghaziabad, Uttar Pradesh ranked by Suitability Score from {village}
          </p>
        </div>
        <span className="sim-badge" style={{ fontSize: '0.78rem', padding: '0.35rem 0.75rem' }}>
          SIMULATED DEMO DATA
        </span>
      </div>

      <DisclaimerBanner showSimulated />

      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="grid-4" style={{ alignItems: 'end' }}>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search name, service, specialist</label>
            <input
              className="input"
              placeholder="e.g. Pulmonologist, Oxygen, ICU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Origin Village</label>
            <select className="select" value={village} onChange={(e) => setVillage(e.target.value)}>
              {VILLAGES.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Facility Type</label>
            <select className="select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="">All Types</option>
              <option value="District Hospital">District Hospital</option>
              <option value="CHC">CHC</option>
              <option value="PHC">PHC</option>
              <option value="Trauma Center">Trauma Center</option>
              <option value="Specialty Clinic">Specialty Clinic</option>
              <option value="Sub-Center">Sub-Center</option>
            </select>
          </div>
          <label className="flex-center card-soft-green" style={{ padding: '0.62rem 0.85rem', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem' }}>
            <input type="checkbox" checked={emergencyOnly} onChange={(e) => setEmergencyOnly(e.target.checked)} />
            Emergency Ready Only
          </label>
        </div>
      </div>

      <div style={{ marginTop: '1.25rem' }}>
        <FacilityMap
          facilities={facilities}
          height={400}
          highlightId={selectedId}
          onSelect={(f) => setSelectedId(f.facility_id || f.id)}
        />
      </div>

      {loading ? (
        <div className="card" style={{ marginTop: '1.25rem' }}>Loading facilities from backend...</div>
      ) : (
        <div className="grid-3" style={{ marginTop: '1.25rem' }}>
          {facilities.map((f, idx) => (
            <FacilityCard
              key={f.facility_id || f.id}
              facility={f}
              rank={idx < 3 && !typeFilter ? idx + 1 : null}
              actionLabel="Highlight on Map"
              onSelect={(item) => setSelectedId(item.facility_id || item.id)}
            />
          ))}
        </div>
      )}
      {!loading && facilities.length === 0 && (
        <div className="card" style={{ marginTop: '1.25rem', textAlign: 'center' }}>
          <Search size={24} color="var(--text-soft)" />
          <p>No facilities matched your filters.</p>
        </div>
      )}
    </div>
  )
}
