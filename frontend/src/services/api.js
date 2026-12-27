const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

function getToken() {
  return localStorage.getItem('ruralcare_token') || ''
}

export async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const url = path.startsWith('http') ? path : `${API_BASE}${path}`
  const res = await fetch(url, { ...options, headers })

  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }

  if (!res.ok) {
    const msg = data?.detail || data?.message || `Request failed (${res.status})`
    const err = new Error(typeof msg === 'string' ? msg : JSON.stringify(msg))
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export const api = {
  // Health
  health: () => apiRequest('/api/health'),

  // Auth
  login: (body) => apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  me: () => apiRequest('/api/auth/me'),
  demoAccounts: () => apiRequest('/api/auth/demo-accounts'),

  // Patients
  getPatients: (params = '') => apiRequest(`/api/patients${params ? `?${params}` : ''}`),
  createPatient: (body) => apiRequest('/api/patients', { method: 'POST', body: JSON.stringify(body) }),
  getPatient: (id) => apiRequest(`/api/patients/${id}`),
  updatePatient: (id, body) => apiRequest(`/api/patients/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Assessments & AI
  assess: (body) => apiRequest('/api/ai/assess', { method: 'POST', body: JSON.stringify(body) }),
  getAssessments: () => apiRequest('/api/assessments'),
  getPatientAssessments: (patientId) => apiRequest(`/api/assessments/${patientId}`),
  chat: (body) => apiRequest('/api/ai/chat', { method: 'POST', body: JSON.stringify(body) }),
  triage: (body) => apiRequest('/api/ai/triage', { method: 'POST', body: JSON.stringify(body) }),
  recommendFacilities: (body) => apiRequest('/api/ai/facilities', { method: 'POST', body: JSON.stringify(body) }),
  predictReferralRisk: (body) => apiRequest('/api/ai/referral-risk', { method: 'POST', body: JSON.stringify(body) }),
  runDemoWorkflow: (language = 'en') => apiRequest(`/api/ai/demo-workflow?language=${encodeURIComponent(language)}`, { method: 'POST' }),
  getAgents: () => apiRequest('/api/ai/agents'),

  // Facilities
  getFacilities: (params = '') => apiRequest(`/api/facilities${params ? `?${params}` : ''}`),
  getFacility: (id) => apiRequest(`/api/facilities/${id}`),
  createFacility: (body) => apiRequest('/api/facilities', { method: 'POST', body: JSON.stringify(body) }),
  updateFacility: (id, body) => apiRequest(`/api/facilities/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Referrals
  getReferrals: (params = '') => apiRequest(`/api/referrals${params ? `?${params}` : ''}`),
  getReferral: (id) => apiRequest(`/api/referrals/${id}`),
  createReferral: (body) => apiRequest('/api/referrals', { method: 'POST', body: JSON.stringify(body) }),
  updateReferralStatus: (id, body) => apiRequest(`/api/referrals/${id}/status`, { method: 'PUT', body: JSON.stringify(body) }),

  // Follow-ups
  getFollowups: () => apiRequest('/api/followups'),
  getPatientFollowups: (patientId) => apiRequest(`/api/followups/${patientId}`),
  createFollowup: (body) => apiRequest('/api/followups', { method: 'POST', body: JSON.stringify(body) }),
  updateFollowup: (id, body) => apiRequest(`/api/followups/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Analytics
  analyticsDashboard: () => apiRequest('/api/analytics/dashboard'),
  analyticsReferrals: () => apiRequest('/api/analytics/referrals'),
  analyticsFacilities: () => apiRequest('/api/analytics/facilities'),
  analyticsRisk: () => apiRequest('/api/analytics/risk'),

  // Language
  languages: () => apiRequest('/api/languages'),
  translate: (body) => apiRequest('/api/language/translate', { method: 'POST', body: JSON.stringify(body) }),

  // Offline Sync
  syncBatch: (body) => apiRequest('/api/sync/batch', { method: 'POST', body: JSON.stringify(body) }),
  syncStatus: () => apiRequest('/api/sync/status'),

  // Admin
  adminUsers: () => apiRequest('/api/admin/users'),
  adminUpdateUser: (id, body) => apiRequest(`/api/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminResetDemo: () => apiRequest('/api/admin/reset-demo', { method: 'POST' }),
}
