// Read-only access to the old browser data, for optional import.
export const STATUSES = ['Wishlist', 'Applied', 'Screening', 'Interview', 'Offer', 'Rejected', 'Withdrawn']

export function newJob() {
  return {
    id: crypto.randomUUID(), company: '', role: '', jobLink: '',
    resumeName: '', resumeId: '', applyDate: new Date().toISOString().slice(0, 10),
    status: 'Applied', description: '', tags: [], archived: false,
  }
}

function legacyUsers() {
  try {
    const users = JSON.parse(localStorage.getItem('jobtracker.users') || '[]')
    return Array.isArray(users) ? users : []
  } catch {
    return []
  }
}

export function hasLegacyAccounts() {
  return legacyUsers().length > 0
}

export async function readLegacyJobs(username, password) {
  const user = legacyUsers().find((u) => u.username?.toLowerCase() === username.trim().toLowerCase())
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password))
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  if (!user || hash !== user.passwordHash) throw new Error('Invalid local username or password.')
  const jobs = JSON.parse(localStorage.getItem('jobtracker.jobs.' + user.username) || '[]')
  if (!Array.isArray(jobs)) throw new Error('Could not read the old applications.')
  return { username: user.username, jobs }
}

export async function readLegacyResume(id) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('jobtracker')
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('resumes')) request.result.createObjectStore('resumes')
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('resumes')) {
        db.close()
        resolve(null)
        return
      }
      const tx = db.transaction('resumes', 'readonly')
      const read = tx.objectStore('resumes').get(id)
      read.onsuccess = () => resolve(read.result)
      read.onerror = () => reject(read.error)
      tx.oncomplete = () => db.close()
    }
  })
}

// Stable IDs make a partially completed import safe to retry.
export async function legacyJobId(userId, username, id) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([userId, username, id])))
  const bytes = new Uint8Array(digest).slice(0, 16)
  bytes[6] = (bytes[6] & 15) | 80
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}
