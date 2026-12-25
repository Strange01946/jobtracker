import { STATUSES } from './storage.js'

export function dateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function dateFromKey(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return null
  const [year, month, day] = key.split('-').map(Number)
  const date = new Date(year, month - 1, day, 12)
  return dateKey(date) === key ? date : null
}

export function monthDays(year, month) {
  const first = new Date(year, month, 1, 12)
  const offset = (first.getDay() + 6) % 7
  const count = new Date(year, month + 1, 0, 12).getDate()
  const length = Math.ceil((offset + count) / 7) * 7
  return Array.from({ length }, (_, index) => {
    const date = new Date(year, month, index - offset + 1, 12)
    return { key: dateKey(date), day: date.getDate(), inMonth: date.getMonth() === first.getMonth() }
  })
}

export function groupByApplyDate(rows, saved) {
  const grouped = new Map()
  for (const row of rows) {
    const application = saved[row.id] || row
    if (!dateFromKey(application.applyDate)) continue
    const key = application.applyDate
    if (!grouped.has(key)) grouped.set(key, [])
    grouped.get(key).push(application)
  }
  return grouped
}

export function bulkUpdate(application, action, status = '') {
  if (action === 'status') {
    if (!STATUSES.includes(status)) throw new Error('Choose a valid status.')
    return { ...application, status }
  }
  if (action === 'archive') return { ...application, archived: true, pinned: false }
  if (action === 'restore') return { ...application, archived: false }
  if (action === 'pin') return { ...application, pinned: true }
  if (action === 'unpin') return { ...application, pinned: false }
  throw new Error('Unknown bulk action.')
}
