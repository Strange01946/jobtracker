import { dateFromKey, dateKey } from './applicationViews.js'

export function applicationSummary(jobs, saved, now = new Date()) {
  const rows = jobs.map((job) => saved[job.id] || job)
  const months = Array.from({ length: 5 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 4 + index, 1, 12)
    return { key: dateKey(date).slice(0, 7), count: 0 }
  })
  const buckets = new Map(months.map((month) => [month.key, month]))
  for (const row of rows) {
    if (dateFromKey(row.applyDate)) {
      const month = buckets.get(row.applyDate.slice(0, 7))
      if (month) month.count++
    }
  }
  const current = months[4].count
  const previous = months[3].count
  return {
    total: rows.length,
    applied: rows.filter((row) => row.status === 'Applied').length,
    offers: rows.filter((row) => row.status === 'Offer').length,
    rejected: rows.filter((row) => row.status === 'Rejected').length,
    months,
    current,
    previous,
    change: previous ? Math.round((current - previous) / previous * 100) : null,
  }
}
