import { getTags } from './applicationTags.js'

const HEADERS = ['Company', 'Role', 'Job link', 'Resume filename', 'Apply date', 'Status', 'Notes', 'Pinned', 'Tags', 'Archived']
const WIDTHS = [24, 28, 45, 28, 16, 18, 55, 12, 30, 12]

function applicationDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return value || ''
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? value : date
}

export async function createApplicationsWorkbook(jobs) {
  const { default: writeExcelFile } = await import('write-excel-file/universal-single-thread')
  const rows = [
    HEADERS.map((value) => ({ value, fontWeight: 'bold', backgroundColor: '#24573d', textColor: '#ffffff' })),
    ...jobs.map((job) => [
      job.company || '', job.role || '', job.jobLink || '', job.resumeName || '',
      applicationDate(job.applyDate), job.status || '', job.description || '', job.pinned ? 'Yes' : 'No',
      getTags(job).join(', '), job.archived ? 'Yes' : 'No',
    ]),
  ]
  return writeExcelFile(rows, {
    sheet: 'Applications',
    columns: WIDTHS.map((width) => ({ width })),
    dateFormat: 'yyyy-mm-dd',
    autoFilter: { from: { row: 1, column: 1 }, to: { row: rows.length, column: HEADERS.length } },
    stickyRowsCount: 1,
  }).toBlob()
}

export async function downloadApplicationsExcel(jobs, scope) {
  const blob = await createApplicationsWorkbook(jobs)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const today = new Date().toISOString().slice(0, 10)
  link.href = url
  link.download = `job-tracker-${scope === 'all' ? 'all' : scope === 'selected' ? 'selected' : 'filtered'}-${today}.xlsx`
  document.body.appendChild(link)
  try {
    link.click()
  } finally {
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
}
