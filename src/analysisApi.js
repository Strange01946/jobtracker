import { supabase } from './supabase'

const apiBase = (import.meta.env.VITE_ANALYSIS_API_URL || '').trim().replace(/\/+$/, '')

async function getAnalysisToken() {
  const auth = await supabase?.auth.getSession()
  const token = auth?.data.session?.access_token
  if (auth?.error || !token) throw new Error('Sign in to use application analysis.')
  return token
}

export async function submitResumeAnalysis({ pdf, fileName, description, jobUrl, company, role, signal }) {
  const token = await getAnalysisToken()

  signal?.throwIfAborted()
  const form = new FormData()
  form.append('file', pdf, fileName || 'resume.pdf')
  if (description) form.append('job_description', description)
  else form.append('job_url', jobUrl)
  if (company) form.append('company', company)
  if (role) form.append('role', role)

  let response
  try {
    response = await fetch(`${apiBase}/analysis/match-resume`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
      signal,
    })
  } catch {
    throw new Error('Could not reach the analysis service. Try again in a moment.')
  }

  const data = await response.json().catch(() => null)
  if (!response.ok || typeof data?.match_score !== 'number') {
    const detail = typeof data?.detail === 'string' ? data.detail : 'The analysis service could not complete this request.'
    const error = new Error(detail)
    error.needsDescription = data?.code === 'job_description_unavailable'
    throw error
  }
  return data
}

async function fetchAnalysisSources(path, body, signal) {
  const token = await getAnalysisToken()
  signal?.throwIfAborted()
  const response = await fetch(`${apiBase}/analysis/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.ok) throw new Error('Could not load analysis sources.')
  return response.json()
}

export function fetchRecentJobs({ company, role, jobLink }, signal) {
  return fetchAnalysisSources('recent-jobs', { company, role, job_url: jobLink || null }, signal)
}

export function fetchCompanyReviews({ company, role }, signal) {
  return fetchAnalysisSources('company-reviews', { company, role }, signal)
}
