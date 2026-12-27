export const REFERRAL_STATUS_FLOW = [
  'PENDING',
  'SENT',
  'ACCEPTED',
  'IN TRANSIT',
  'IN TREATMENT',
  'COMPLETED',
]

export const ALL_REFERRAL_STATUSES = [
  ...REFERRAL_STATUS_FLOW,
  'REJECTED',
  'ESCALATED',
  'CANCELLED',
]

export function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

export function formatDateTime(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export function getBadgeClass(level) {
  const v = String(level || '').toUpperCase()
  if (v === 'EMERGENCY' || v === 'REJECTED' || v === 'CLOSED') return 'badge badge-emergency'
  if (v === 'HIGH' || v === 'URGENT' || v === 'ESCALATED' || v === 'BUSY') return 'badge badge-high'
  if (v === 'MEDIUM' || v === 'LIMITED' || v === 'PENDING' || v === 'SENT') return 'badge badge-medium'
  if (v === 'LOW' || v === 'COMPLETED' || v === 'OPEN' || v === 'ACCEPTED') return 'badge badge-low'
  if (v === 'IN TRANSIT' || v === 'IN TREATMENT') return 'badge badge-blue'
  return 'badge badge-neutral'
}

export const VILLAGES = [
  'Muradnagar',
  'Modinagar',
  'Loni',
  'Dasna',
  'Bhojpur',
  'Masuri',
  'Duhai',
  'Niwari',
]

export const COMMON_SYMPTOMS = [
  'fever',
  'cough',
  'breathing difficulty',
  'chest pain',
  'headache',
  'dizziness',
  'vomiting',
  'diarrhea',
  'body pain',
  'pregnancy checkup',
  'swelling',
  'wheezing',
  'fracture',
  'bleeding',
  'high bp',
  'child fever',
]
