import { isAnalysisExpired } from './analysisCache.js'
import { validateApplicationLimits } from './applicationLimits.js'
import { supabase } from './supabase'

const bucket = 'resumes'
export const MAX_PDF_SIZE = 5 * 1024 * 1024

export function validatePdf(file) {
  if (file && (file.type !== 'application/pdf' || file.size > MAX_PDF_SIZE)) {
    throw new Error('Choose a PDF no larger than 5 MB.')
  }
}

export function safeLink(value) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

function readApplication({ id, details }) {
  const { lastAnalysis, analysisRevision, ...fields } = details || {}
  return { job: { ...fields, id }, lastAnalysis, analysisRevision }
}

export async function fetchJobs() {
  const { data, error } = await supabase.from('applications').select('id, details').order('created_at', { ascending: false })
  if (error) throw error
  return data.map((row) => readApplication(row).job)
}

export async function putJob(userId, job) {
  validateApplicationLimits(job)
  const { id, ...details } = job
  delete details.lastAnalysis
  details.analysisRevision = crypto.randomUUID()
  const { error } = await supabase.from('applications').upsert({ id, user_id: userId, details })
  if (error) throw error
}

async function readApplicationAnalysis(id, signal) {
  const { data, error } = await supabase.from('applications').select('id, details')
    .eq('id', id).abortSignal(signal).maybeSingle()
  if (error) throw error
  return data ? readApplication(data) : null
}

export async function fetchApplicationAnalysis(id, signal) {
  const application = await readApplicationAnalysis(id, signal)
  const report = application?.lastAnalysis
  if (!report || !isAnalysisExpired(report)) return application

  signal.throwIfAborted()
  if (await saveApplicationAnalysis(application, null, report.id)) {
    return { ...application, lastAnalysis: null }
  }

  // A newer version or report may have been saved while the expired one was being cleared.
  const latest = await readApplicationAnalysis(id, signal)
  if (latest?.lastAnalysis && isAnalysisExpired(latest.lastAnalysis)) {
    throw new Error('Could not clear the expired analysis. Try again.')
  }
  return latest
}

export async function saveApplicationAnalysis({ job, analysisRevision }, lastAnalysis, previousReportId = null) {
  const { id, ...details } = job
  const update = supabase.from('applications').update({
    details: { ...details, ...(analysisRevision ? { analysisRevision } : {}), ...(lastAnalysis ? { lastAnalysis } : {}) },
  }).eq('id', id)

  // An analysis that finishes after a save must not overwrite the newer application.
  const currentApplication = analysisRevision
    ? update.eq('details->>analysisRevision', analysisRevision)
    : update.is('details->>analysisRevision', null)
  const currentReport = previousReportId
    ? currentApplication.eq('details->lastAnalysis->>id', previousReportId)
    : currentApplication.is('details->lastAnalysis->>id', null)
  const { data, error } = await currentReport.select('id').maybeSingle()
  if (error) throw error
  return Boolean(data)
}

export async function deleteJob(id) {
  const { error } = await supabase.from('applications').delete().eq('id', id)
  if (error) throw error
}

export async function uploadPdf(userId, file) {
  validatePdf(file)
  const path = `${userId}/${crypto.randomUUID()}.pdf`
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: 'application/pdf' })
  if (error) throw error
  return path
}

export async function removePdf(path) {
  if (!path) return
  const { error } = await supabase.storage.from(bucket).remove([path])
  if (error) throw error
}

export async function downloadPdf(path) {
  const { data, error } = await supabase.storage.from(bucket).download(path)
  if (error) throw error
  return data
}

export async function fetchResumeLibrary() {
  const { data, error } = await supabase.from('resume_library')
    .select('id, slot, name, path').order('slot')
  if (error) throw error
  return data
}

export async function saveLibraryPdf(userId, file) {
  validatePdf(file)
  const existing = await fetchResumeLibrary()
  const slots = [1, 2, 3].filter((slot) => !existing.some((item) => item.slot === slot))
  if (!slots.length) throw new Error('Your library already has 3 resumes.')
  const path = `${userId}/library/${crypto.randomUUID()}.pdf`
  const { error: uploadError } = await supabase.storage.from(bucket)
    .upload(path, file, { contentType: 'application/pdf' })
  if (uploadError) throw uploadError
  try {
    for (const slot of slots) {
      const { data, error } = await supabase.from('resume_library')
        .insert({ user_id: userId, slot, name: file.name, path })
        .select('id, slot, name, path').single()
      if (!error) return data
      // Another device may have filled this slot while the file was uploading.
      if (error.code !== '23505') throw error
    }
    throw new Error('Your library already has 3 resumes. Refresh the library.')
  } catch (err) {
    await removePdf(path).catch(() => {})
    throw err
  }
}

export async function copyLibraryPdf(userId, item) {
  const path = `${userId}/${crypto.randomUUID()}.pdf`
  const { error } = await supabase.storage.from(bucket).copy(item.path, path)
  if (error) throw error
  return path
}

export async function deleteLibraryPdf(item) {
  const { error } = await supabase.from('resume_library').delete().eq('id', item.id)
  if (error) throw error
  await removePdf(item.path).catch(() => {})
}
