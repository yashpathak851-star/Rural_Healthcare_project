import React, { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../services/api'
import { addOfflineItem, clearOfflineQueue, loadOfflineQueue } from '../services/offlineStorage'

const OfflineContext = createContext(null)

export function OfflineProvider({ children }) {
  const [browserOnline, setBrowserOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const [simulatedOffline, setSimulatedOffline] = useState(false)
  const [queue, setQueue] = useState(() => loadOfflineQueue())
  const [syncing, setSyncing] = useState(false)
  const [lastSyncResult, setLastSyncResult] = useState(null)

  const isOffline = !browserOnline || simulatedOffline
  const pendingCount =
    (queue.patients?.length || 0) + (queue.assessments?.length || 0) + (queue.referrals?.length || 0)

  useEffect(() => {
    const onOnline = () => setBrowserOnline(true)
    const onOffline = () => setBrowserOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  const queueItem = (bucket, item) => {
    const next = addOfflineItem(bucket, item)
    setQueue({ ...next })
    return next
  }

  const syncNow = async () => {
    if (isOffline || pendingCount === 0) return null
    setSyncing(true)
    try {
      const res = await api.syncBatch({
        patients: queue.patients,
        assessments: queue.assessments,
        referrals: queue.referrals,
        device_label: 'Browser LocalStorage Prototype Queue',
      })
      setLastSyncResult({ ...res, synced_at: new Date().toISOString() })
      const empty = clearOfflineQueue()
      setQueue({ ...empty })
      return res
    } finally {
      setSyncing(false)
    }
  }

  const clearQueue = () => setQueue(clearOfflineQueue())

  return (
    <OfflineContext.Provider
      value={{
        browserOnline,
        simulatedOffline,
        setSimulatedOffline,
        isOffline,
        queue,
        pendingCount,
        syncing,
        lastSyncResult,
        queueItem,
        syncNow,
        clearQueue,
      }}
    >
      {children}
    </OfflineContext.Provider>
  )
}

export const useOffline = () => useContext(OfflineContext)
