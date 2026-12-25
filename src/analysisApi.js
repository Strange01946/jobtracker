import { supabase } from './supabase'

const apiBase = (import.meta.env.VITE_ANALYSIS_API_URL || '').trim().replace(/\/+$/, '')

export async function submitResumeAnalysis({ pdf, fileName, description, jobUrl, signal }) {
  const auth = await supabase?.auth.getSession()
  const token = auth?.data.session?.access_token
  if (auth?.error || !token) throw new Error('Sign in to use application analysis.')

  signal?.throwIfAborted()
  const form = new FormData()
  form.append('file', pdf, fileName || 'resume.pdf')
  if (description) form.append('job_description', description)
  else form.append('job_url', jobUrl)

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
