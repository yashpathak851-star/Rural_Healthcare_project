import React from 'react'
import { getBadgeClass } from '../utils/formatters'

export default function UrgencyBadge({ level, label }) {
  return <span className={getBadgeClass(level)}>{label || level || '—'}</span>
}
