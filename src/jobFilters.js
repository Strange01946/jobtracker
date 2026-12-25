import { getTags } from './applicationTags.js'

// Use saved values for filtering and sorting so typing does not move or hide a row.
export function visibleJobs(jobs, saved, query, status, sort, { dateFrom = '', dateTo = '', archive = 'active', tag = '' } = {}) {
  const term = query.trim().toLowerCase()
  const rows = jobs.filter((job) => {
    const row = saved[job.id] || job
    const matchesArchive = archive === 'all' || Boolean(row.archived) === (archive === 'archived')
    const matchesTag = !tag || getTags(row).some((item) => item.toLowerCase() === tag.toLowerCase())
    const matchesStatus = status === 'All' || row.status === status
    const matchesSearch = !term || [row.company, row.role, row.description, ...getTags(row)]
      .some((value) => (value || '').toLowerCase().includes(term))
    const matchesDate = (!dateFrom || (row.applyDate && row.applyDate >= dateFrom)) &&
      (!dateTo || (row.applyDate && row.applyDate <= dateTo))
    return matchesArchive && matchesTag && matchesStatus && matchesSearch && matchesDate
  })
  if (sort === 'oldest') rows.reverse()
  if (sort === 'company' || sort === 'role') {
    rows.sort((a, b) => {
      const left = saved[a.id] || a
      const right = saved[b.id] || b
      return (left[sort] || '').localeCompare(right[sort] || '', undefined, { sensitivity: 'base' })
    })
  }
  // Keep pinned applications first while preserving the selected sort within each group.
  rows.sort((a, b) => Number(Boolean((saved[b.id] || b).pinned)) - Number(Boolean((saved[a.id] || a).pinned)))
  return rows
}
