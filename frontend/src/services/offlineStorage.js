const KEY = 'ruralcare_offline_queue_v1'

const EMPTY = { patients: [], assessments: [], referrals: [] }

export function loadOfflineQueue() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...EMPTY }
    const parsed = JSON.parse(raw)
    return {
      patients: Array.isArray(parsed.patients) ? parsed.patients : [],
      assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
      referrals: Array.isArray(parsed.referrals) ? parsed.referrals : [],
    }
  } catch {
    return { ...EMPTY }
  }
}

export function saveOfflineQueue(queue) {
  localStorage.setItem(KEY, JSON.stringify(queue))
}

export function addOfflineItem(bucket, item) {
  const q = loadOfflineQueue()
  const entry = {
    ...item,
    client_draft_id: `${bucket}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    queued_at: new Date().toISOString(),
  }
  q[bucket] = [entry, ...(q[bucket] || [])]
  saveOfflineQueue(q)
  return q
}

export function clearOfflineQueue() {
  saveOfflineQueue({ ...EMPTY })
  return { ...EMPTY }
}
