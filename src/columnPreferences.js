export const APPLICATION_COLUMNS = [
  { id: 'company', label: 'Company', weight: 13, required: true },
  { id: 'role', label: 'Role', weight: 9 },
  { id: 'jobLink', label: 'Job link', weight: 10 },
  { id: 'resume', label: 'Resume', weight: 13 },
  { id: 'applyDate', label: 'Apply date', weight: 11 },
  { id: 'status', label: 'Status', weight: 10 },
  { id: 'tags', label: 'Tags', weight: 9 },
  { id: 'notes', label: 'Notes', weight: 9 },
  { id: 'actions', label: 'Actions', weight: 16, required: true },
]

export function normalizeHiddenColumns(value) {
  if (!Array.isArray(value)) return []
  return APPLICATION_COLUMNS.filter((column) => !column.required && value.includes(column.id)).map((column) => column.id)
}

export function readHiddenColumns(userId) {
  try { return normalizeHiddenColumns(JSON.parse(localStorage.getItem(`jobtracker.columns.${userId}`) || '[]')) }
  catch { return [] }
}

export function saveHiddenColumns(userId, columns) {
  try { localStorage.setItem(`jobtracker.columns.${userId}`, JSON.stringify(normalizeHiddenColumns(columns))) }
  catch { /* Browser storage may be unavailable. */ }
}
