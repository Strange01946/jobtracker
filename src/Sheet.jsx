import DashboardIcon from './DashboardIcon'
import { FIELD_LIMITS, validateApplicationLimits } from './applicationLimits'
import EditableText from './EditableText'
import ApplicationDialog from './ApplicationDialog'
import DateRangeDialog from './DateRangeDialog'
import { useEffect, useRef, useState } from 'react'
import {
  copyLibraryPdf, deleteJob, deleteLibraryPdf, downloadPdf, fetchJobs, fetchResumeLibrary,
  putJob, removePdf, safeLink, saveLibraryPdf, uploadPdf, validatePdf,
} from './cloud'
import { hasLegacyAccounts, legacyJobId, newJob, readLegacyJobs, readLegacyResume, STATUSES } from './storage'
import { visibleJobs } from './jobFilters'
import { downloadApplicationsExcel } from './exportExcel'
import Motivation from './Motivation'
import ApplicationSummary from './ApplicationSummary'
import ApplicationAnalysis from './ApplicationAnalysis'
import EmptyIllustration from './EmptyIllustration'
import ResumeActions from './ResumeActions'
import JobLink from './JobLink'
import NotesEditor from './NotesEditor'
import ResumeLibrary from './ResumeLibrary'
import AddApplicationForm from './AddApplicationForm'
import TagEditor from './TagEditor'
import { getTags, getTagOptions } from './applicationTags'
import ColumnVisibility from './ColumnVisibility'
import ApplicationCalendar from './ApplicationCalendar'
import { bulkUpdate } from './applicationViews'
import { APPLICATION_COLUMNS, readHiddenColumns, saveHiddenColumns } from './columnPreferences'

function readAnalysisRoute() {
  const id = new URLSearchParams(window.location.search).get('analysis')
  return id ? { id, autoStart: false } : null
}

function SelectAllCheckbox({ checked, mixed, onChange }) {
  const ref = useRef(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed
  }, [mixed])
  return <label className="select-all-control">
    <input ref={ref} className="bulk-checkbox" type="checkbox" checked={checked} onChange={onChange} />
    <span>Select all shown</span>
  </label>
}

function emptyDraft() {
  const { company, role, jobLink, applyDate, status, description } = newJob()
  return { company, role, jobLink, applyDate, status, description }
}

function validateJob(job) {
  validateApplicationLimits(job)
  if (!job.company.trim() || !job.role.trim() || !job.applyDate) {
    throw new Error('Company, role and apply date are required.')
  }
  if (!safeLink(job.jobLink)) throw new Error('Enter a full http:// or https:// job link.')
}

export default function Sheet({ userId, onDirtyChange }) {
  const [analysis, setAnalysis] = useState(readAnalysisRoute)
  const [jobs, setJobs] = useState([])
  const [saved, setSaved] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reload, setReload] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState(emptyDraft)
  const [file, setFile] = useState(null)
  const [library, setLibrary] = useState([])
  const [libraryLoading, setLibraryLoading] = useState(true)
  const [libraryReady, setLibraryReady] = useState(false)
  const [libraryError, setLibraryError] = useState('')
  const [libraryReload, setLibraryReload] = useState(0)
  const [selectedResume, setSelectedResume] = useState('')
  const [saveToLibrary, setSaveToLibrary] = useState(false)
  const [importing, setImporting] = useState(false)
  const [oldName, setOldName] = useState('')
  const [oldPassword, setOldPassword] = useState('')
  const [showImport, setShowImport] = useState(hasLegacyAccounts)
  const [displayView, setDisplayView] = useState('list')
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [bulkStatus, setBulkStatus] = useState('')
  const [bulkExpanded, setBulkExpanded] = useState(false)
  const [mobileRows, setMobileRows] = useState(() => new Set())
  const [statusFeedback, setStatusFeedback] = useState({})
  const statusTimers = useRef(new Map())
  useEffect(() => {
    const timers = statusTimers.current
    return () => { for (const timer of timers.values()) window.clearTimeout(timer) }
  }, [])
  function expandForEditing(id) {
    if (window.matchMedia('(max-width: 600px)').matches) {
      setMobileRows((previous) => new Set(previous).add(id))
    }
  }
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sort, setSort] = useState('newest')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [dateDialogOpen, setDateDialogOpen] = useState(false)
  const [archiveView, setArchiveView] = useState('active')
  const [tagFilter, setTagFilter] = useState('')
  const [hiddenColumns, setHiddenColumns] = useState(() => readHiddenColumns(userId))

  useEffect(() => {
    const updateRoute = () => setAnalysis(readAnalysisRoute())
    window.addEventListener('popstate', updateRoute)
    return () => window.removeEventListener('popstate', updateRoute)
  }, [])

  function openAnalysis(id) {
    const url = new URL(window.location.href)
    url.searchParams.set('analysis', id)
    window.history.pushState({ jobTrackerAnalysis: true }, '', url)
    setAnalysis({ id, autoStart: true })
    window.scrollTo(0, 0)
  }

  function closeAnalysis() {
    if (window.history.state?.jobTrackerAnalysis) {
      window.history.back()
      return
    }
    const url = new URL(window.location.href)
    url.searchParams.delete('analysis')
    window.history.replaceState({}, '', url)
    setAnalysis(null)
  }
  function toggleMobileRow(id) {
    setMobileRows((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const columns = APPLICATION_COLUMNS.filter((column) => !hiddenColumns.includes(column.id))
  const columnWeight = columns.reduce((total, column) => total + column.weight, 0)
  const flexibleWeight = columns.filter((column) => !['status', 'actions'].includes(column.id))
    .reduce((total, column) => total + column.weight, 0)
  const activeCount = jobs.filter((job) => !saved[job.id]?.archived).length
  const archivedCount = jobs.length - activeCount
  const pinnedCount = jobs.filter((job) => saved[job.id]?.pinned && !saved[job.id]?.archived).length
  const tagOptions = getTagOptions(jobs, saved)
  const visible = visibleJobs(jobs, saved, query, statusFilter, sort, { dateFrom, dateTo, archive: archiveView, tag: tagFilter })
  const selected = visible.filter((job) => selectedIds.has(job.id))
  const selectedDirty = selected.some((job) => JSON.stringify(job) !== JSON.stringify(saved[job.id]))

  useEffect(() => {
    let active = true
    fetchJobs().then((rows) => {
      if (!active) return
      setJobs(rows)
      setSaved(Object.fromEntries(rows.map((row) => [row.id, row])))
    }).catch((err) => {
      if (active) setLoadError('Could not load applications. ' + err.message)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [reload])

  useEffect(() => {
    let active = true
    fetchResumeLibrary().then((items) => {
      if (!active) return
      setLibrary(items)
      setLibraryReady(true)
    }).catch((err) => {
      if (!active) return
      setLibraryError(err.code === 'PGRST205' || err.code === '42P01'
        ? 'Resume library needs setup. Run supabase/resume_library.sql in the Supabase SQL Editor.'
        : 'Could not load the resume library. ' + err.message)
    }).finally(() => {
      if (active) setLibraryLoading(false)
    })
    return () => { active = false }
  }, [libraryReload])

  const isChanged = (job) => JSON.stringify(job) !== JSON.stringify(saved[job.id])
  const dirty = jobs.some(isChanged) || (adding && Boolean(draft.company || draft.role || draft.jobLink || draft.description || getTags(draft).length || file || selectedResume))
  useEffect(() => {
    onDirtyChange(dirty)
    if (!dirty) return
    function warn(event) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, onDirtyChange])

  async function run(action) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function edit(id, patch) {
    setJobs((rows) => rows.map((row) => row.id === id ? { ...row, ...patch } : row))
    setNotice('')
  }

  function markSaved(job) {
    setSaved((previous) => ({ ...previous, [job.id]: job }))
    setJobs((rows) => rows.map((row) => row.id === job.id ? job : row))
  }

  function toggleAdd() {
    if (adding) {
      const hasDraft = draft.company || draft.role || draft.jobLink || draft.description || getTags(draft).length || file || selectedResume
      if (hasDraft && !window.confirm('Discard this unfinished application?')) return
      setDraft(emptyDraft())
      setFile(null)
      setSelectedResume('')
      setSaveToLibrary(false)
    }
    setAdding(!adding)
    setError('')
  }

  function clearSelection() {
    setBulkExpanded(false)
    setSelectedIds(new Set())
    setBulkStatus('')
  }

  function changeFilter(setter, value) {
    clearSelection()
    setter(value)
  }

  function changeDisplay(view) {
    if (view === displayView) return
    setDisplayView(view)
    clearSelection()
  }

  function toggleSelection(id) {
    if (selectedIds.size === 1 && selectedIds.has(id)) setBulkExpanded(false)
    setSelectedIds((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function openFromCalendar(id) {
    changeDisplay('list')
    requestAnimationFrame(() => document.getElementById('application-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  function applyBulk(action) {
    if (!selected.length || selectedDirty || (action === 'status' && !bulkStatus)) return
    const toPin = selected.filter((job) => !saved[job.id]?.pinned).length
    if (action === 'pin' && pinnedCount + toPin > 5) {
      setError('You can pin up to 5 applications. Unpin some applications first.')
      return
    }
    const description = { status: 'change the status of', archive: 'archive', restore: 'restore', delete: 'permanently delete', pin: 'pin', unpin: 'unpin' }[action]
    if (!description || !window.confirm('Confirm ' + description + ' ' + selected.length + ' selected application(s)?' + (action === 'delete' ? ' This cannot be undone.' : ''))) return
    return run(async () => {
      const failed = []
      let completed = 0
      for (const job of selected) {
        try {
          if (action === 'delete') {
            const previous = saved[job.id]
            await deleteJob(job.id)
            setJobs((rows) => rows.filter((row) => row.id !== job.id))
            setSaved((rows) => Object.fromEntries(Object.entries(rows).filter(([id]) => id !== job.id)))
            if (previous?.resumeId) await removePdf(previous.resumeId).catch(() => {})
          } else {
            const previous = saved[job.id]
            const updated = bulkUpdate(previous, action, bulkStatus)
            if (JSON.stringify(previous) !== JSON.stringify(updated)) {
              await putJob(userId, updated)
              markSaved(updated)
            }
          }
          completed++
        } catch {
          failed.push(job.id)
        }
      }
      setSelectedIds(new Set(failed))
      if (!failed.length) { setBulkStatus(''); setBulkExpanded(false) }
      if (completed) setNotice(completed + ' application(s) ' + (action === 'delete' ? 'deleted.' : 'updated.'))
      if (failed.length) setError(failed.length + ' application(s) could not be updated. Check your connection and retry.')
    })
  }

  function clearFilters() {
    clearSelection()
    setQuery('')
    setStatusFilter('All')
    setDateFrom('')
    setDateTo('')
    setTagFilter('')
  }

  function switchArchiveView(view) {
    clearSelection()
    setArchiveView(view)
    setTagFilter('')
    setNotice('')
  }

  function changeColumns(next) {
    setHiddenColumns(next)
    saveHiddenColumns(userId, next)
  }

  function exportExcel(exportScope) {
    const rows = exportScope === 'all'
      ? visibleJobs(jobs, saved, '', 'All', sort, { archive: 'all' })
      : visible
    if (!rows.length) return
    return run(async () => {
      await downloadApplicationsExcel(rows, exportScope)
      setNotice('Excel export ready.')
    })
  }

  function reloadLibrary() {
    setLibraryError('')
    setLibraryReady(false)
    setLibraryLoading(true)
    setSaveToLibrary(false)
    setLibraryReload((n) => n + 1)
  }

  async function storeResume(nextFile) {
    const item = await saveLibraryPdf(userId, nextFile)
    setLibrary((items) => [...items, item].sort((a, b) => a.slot - b.slot))
    return item
  }

  function uploadToLibrary(nextFile) {
    if (!nextFile) return
    return run(async () => {
      setLibraryError('')
      try {
        await storeResume(nextFile)
        setNotice('Resume added to your library.')
        setSaveToLibrary(false)
      } catch (err) {
        setLibraryError(err.message || 'Could not save this resume.')
      }
    })
  }

  function removeFromLibrary(item) {
    if (!window.confirm('Remove this saved resume? Applications using it will keep their copies.')) return
    return run(async () => {
      setLibraryError('')
      try {
        await deleteLibraryPdf(item)
        setLibrary((items) => items.filter((entry) => entry.id !== item.id))
        if (selectedResume === item.id) setSelectedResume('')
        setNotice('Resume removed from your library.')
      } catch (err) {
        setLibraryError(err.message || 'Could not remove this resume.')
      }
    })
  }

  async function create(event) {
    event.preventDefault()
    await run(async () => {
      const job = { ...newJob(), ...draft, company: draft.company.trim(), role: draft.role.trim(), jobLink: draft.jobLink.trim() }
      validateJob(job)
      validatePdf(file)
      let libraryItem = library.find((item) => item.id === selectedResume)
      if (selectedResume && !libraryItem) throw new Error('This saved resume is no longer available. Choose another.')
      if (file && saveToLibrary) {
        libraryItem = await storeResume(file)
        setSelectedResume(libraryItem.id)
        setFile(null)
        setSaveToLibrary(false)
      }
      if (libraryItem) {
        job.resumeId = await copyLibraryPdf(userId, libraryItem)
        job.resumeName = libraryItem.name
      } else if (file) {
        job.resumeId = await uploadPdf(userId, file)
        job.resumeName = file.name
      }
      try {
        await putJob(userId, job)
      } catch (err) {
        if (job.resumeId) await removePdf(job.resumeId).catch(() => {})
        throw err
      }
      setJobs((rows) => [job, ...rows])
      setSaved((previous) => ({ ...previous, [job.id]: job }))
      setDraft(emptyDraft())
      setFile(null)
      setSelectedResume('')
      setSaveToLibrary(false)
      setAdding(false)
      setArchiveView('active')
      clearFilters()
      setNotice('Application saved.')
    })
  }

  function changeStatus(job, status) {
    const previous = saved[job.id]
    if (!previous || busy || !STATUSES.includes(status) || job.status === status) return
    const updated = { ...previous, status }
    window.clearTimeout(statusTimers.current.get(job.id))
    edit(job.id, { status })
    setStatusFeedback((rows) => ({ ...rows, [job.id]: 'Saving…' }))
    return run(async () => {
      try {
        await putJob(userId, updated)
        setSaved((rows) => ({ ...rows, [job.id]: updated }))
        setStatusFeedback((rows) => ({ ...rows, [job.id]: 'Saved' }))
        statusTimers.current.set(job.id, window.setTimeout(() => {
          setStatusFeedback((rows) => {
            const next = { ...rows }
            delete next[job.id]
            return next
          })
          statusTimers.current.delete(job.id)
        }, 2500))
      } catch (err) {
        edit(job.id, { status: previous.status })
        setStatusFeedback((rows) => ({ ...rows, [job.id]: 'Could not save. Try again.' }))
        throw err
      }
    })
  }

  function saveRow(job) {
    if (!isChanged(job)) return
    return run(async () => {
      validateJob(job)
      await putJob(userId, job)
      markSaved(job)
      if (tagFilter && !getTags(job).some((tag) => tag.toLowerCase() === tagFilter.toLowerCase())) setTagFilter('')
      setNotice('Changes saved.')
    })
  }

  function togglePin(job) {
    const previous = saved[job.id]
    if (!previous) return
    const pinned = !previous.pinned
    if (pinned && pinnedCount >= 5) {
      setError('You can pin up to 5 applications. Unpin one to add another.')
      return
    }
    return run(async () => {
      const updated = { ...previous, pinned }
      await putJob(userId, updated)
      setSaved((rows) => ({ ...rows, [job.id]: updated }))
      edit(job.id, { pinned })
      setNotice(pinned ? 'Application pinned.' : 'Application unpinned.')
    })
  }

  function toggleArchive(job) {
    const previous = saved[job.id]
    if (!previous) return
    if (isChanged(job)) {
      setError('Save your changes before archiving or restoring this application.')
      return
    }
    return run(async () => {
      const archived = !previous.archived
      const updated = { ...previous, archived, ...(archived ? { pinned: false } : {}) }
      await putJob(userId, updated)
      markSaved(updated)
      setSelectedIds((previous) => { const next = new Set(previous); next.delete(job.id); return next })
      setTagFilter('')
      setNotice(archived ? 'Application archived.' : 'Application restored.')
    })
  }

  function replaceResume(job, nextFile) {
    if (!nextFile) return
    return run(async () => {
      validatePdf(nextFile)
      const path = await uploadPdf(userId, nextFile)
      const previous = saved[job.id]
      const updated = { ...previous, resumeId: path, resumeName: nextFile.name }
      try {
        await putJob(userId, updated)
      } catch (err) {
        await removePdf(path).catch(() => {})
        throw err
      }
      setSaved((rows) => ({ ...rows, [job.id]: updated }))
      edit(job.id, { resumeId: path, resumeName: nextFile.name })
      if (previous.resumeId) await removePdf(previous.resumeId).catch(() => {})
      setNotice('Resume saved.')
    })
  }

  function removeRow(job) {
    if (!window.confirm('Delete this application and its resume? This cannot be undone.')) return
    return run(async () => {
      await deleteJob(job.id)
      setSelectedIds((previous) => { const next = new Set(previous); next.delete(job.id); return next })
      setJobs((rows) => rows.filter((row) => row.id !== job.id))
      setSaved((rows) => Object.fromEntries(Object.entries(rows).filter(([id]) => id !== job.id)))
      if (job.resumeId) await removePdf(job.resumeId).catch(() => {})
      setNotice('Application deleted.')
    })
  }

  function download(job) {
    return run(async () => {
      const blob = await downloadPdf(job.resumeId)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = job.resumeName || 'resume.pdf'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    })
  }

  function viewResume(job) {
    return run(async () => {
      // Open during the click so browsers do not block the PDF tab.
      const preview = window.open('', '_blank')
      if (!preview) throw new Error('Allow pop-ups to view the resume.')
      preview.opener = null
      preview.document.body.textContent = 'Loading resume…'
      try {
        const blob = await downloadPdf(job.resumeId)
        const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
        if (preview.closed) {
          URL.revokeObjectURL(url)
          return
        }
        preview.location.replace(url)
        window.setTimeout(() => URL.revokeObjectURL(url), 300000)
      } catch (err) {
        preview.close()
        throw err
      }
    })
  }

  function importOld(event) {
    event.preventDefault()
    return run(async () => {
      setImporting(true)
      try {
        const legacy = await readLegacyJobs(oldName, oldPassword)
        const existing = await fetchJobs()
        const ids = new Set(existing.map((row) => row.id))
        let count = 0
        for (const old of legacy.jobs) {
          const id = await legacyJobId(userId, legacy.username, old.id)
          if (ids.has(id)) continue
          const job = { ...newJob(), ...old, id, resumeId: '', resumeName: '' }
          if (old.resumeId) {
            const blob = await readLegacyResume(old.resumeId)
            if (!blob) throw new Error('An old resume could not be found. Import stopped.')
            const pdf = new File([blob], old.resumeName || 'resume.pdf', { type: blob.type })
            job.resumeId = await uploadPdf(userId, pdf)
            job.resumeName = pdf.name
          }
          try {
            await putJob(userId, job)
          } catch (err) {
            if (job.resumeId) await removePdf(job.resumeId).catch(() => {})
            throw err
          }
          count++
        }
        const rows = await fetchJobs()
        // Preserve any unsaved edits already on the sheet.
        setJobs((current) => [...rows.filter((row) => !current.some((item) => item.id === row.id)), ...current])
        setSaved((previous) => ({ ...Object.fromEntries(rows.map((row) => [row.id, row])), ...previous }))
        setOldPassword('')
        setShowImport(false)
        setNotice(`Imported ${count} application(s). Your original browser data was kept.`)
      } finally {
        setImporting(false)
      }
    })
  }

  if (analysis && loading) return <p className="loading" role="status">Loading application…</p>
  if (analysis && !loadError) {
    const application = Object.hasOwn(saved, analysis.id) ? saved[analysis.id] : null
    return <ApplicationAnalysis key={analysis.id} job={application} autoStart={analysis.autoStart} onBack={closeAnalysis} />
  }

  return (
    <main className="sheet">
      <fieldset className="sheet-fields" disabled={busy}>
      <div className="sheet-head">
        <div>
          <h2>Applications</h2>
          <p>Track, manage, and stay on top of your job applications.</p>
        </div>
        <button className="primary" type="button" disabled={busy || loading || Boolean(loadError)} onClick={toggleAdd}>
          <DashboardIcon name="plus" /> New application
        </button>
      </div>
      {!loading && !loadError && <ApplicationSummary jobs={jobs} saved={saved} />}
      <Motivation />
      <ResumeLibrary items={library} loading={libraryLoading} ready={libraryReady} error={libraryError} busy={busy}
        onRetry={reloadLibrary} onUpload={uploadToLibrary} onDelete={removeFromLibrary} onView={viewResume} onDownload={download} />
      {error && !adding && <p className="error sheet-message" role="alert">{error}</p>}
      {notice && <p className="hint sheet-message" role="status">{notice}</p>}
      {showImport && <div className="import-panel">
        <p>Old applications were found in this browser. Import them into your account?</p>
        <form onSubmit={importOld}>
          <label>Old username<input required value={oldName} onChange={(e) => setOldName(e.target.value)} /></label>
          <label>Old password<input type="password" autoComplete="current-password" required value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} /></label>
          <div className="form-actions">
            <button className="primary" disabled={busy}>{importing ? 'Importing…' : 'Import'}</button>
            <button type="button" className="ghost" disabled={busy} onClick={() => setShowImport(false)}>Dismiss</button>
          </div>
        </form>
      </div>}
      {adding && <ApplicationDialog busy={busy} error={error} onClose={toggleAdd}>
      <AddApplicationForm draft={draft} setDraft={setDraft} selectedResume={selectedResume}
        setSelectedResume={setSelectedResume} setFile={setFile} file={file} saveToLibrary={saveToLibrary}
        setSaveToLibrary={setSaveToLibrary} library={library} libraryReady={libraryReady} busy={busy} onSubmit={create} />
      </ApplicationDialog>}
      {loadError && <div><p className="error" role="alert">{loadError}</p><button className="ghost" onClick={() => { setLoadError(''); setLoading(true); setReload((n) => n + 1) }}>Retry loading</button></div>}
      {!loading && !loadError && <div className="view-controls">
        <div className="archive-tabs" aria-label="Application view">
          <button type="button" aria-pressed={archiveView === 'active'} onClick={() => switchArchiveView('active')}>Active</button>
          <button type="button" aria-pressed={archiveView === 'archived'} onClick={() => switchArchiveView('archived')}>Archived</button>
        </div>
        <div className="display-controls">
          <div className="display-switch" aria-label="Display view">
            <button type="button" aria-pressed={displayView === 'list'} onClick={() => changeDisplay('list')}><DashboardIcon name="list" /> List</button>
            <button type="button" aria-pressed={displayView === 'calendar'} onClick={() => changeDisplay('calendar')}><DashboardIcon name="calendar" /> Calendar</button>
          </div>
          {displayView === 'list' && <ColumnVisibility hidden={hiddenColumns} onChange={changeColumns} />}
        </div>
      </div>}
      {!loading && !loadError && <div id="application-filters" className={`filter-bar ${mobileFiltersOpen ? 'mobile-filters-open' : ''}`}>
        <div className="search-export-group">
          <label className="search-control"><span className="visually-hidden">Search</span><DashboardIcon name="search" />
            <input type="search" placeholder="Company, role or notes" value={query} onChange={(e) => changeFilter(setQuery, e.target.value)} />
          </label>
          {jobs.length > 0 && <details className="export-menu"
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false }}
            onKeyDown={(e) => { if (e.key === 'Escape') { e.currentTarget.open = false; e.currentTarget.querySelector('summary')?.focus() } }}>
            <summary><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" /></svg>Export</summary>
            <div className="export-menu-options">
              <button type="button" className="ghost" disabled={busy || !visible.length} onClick={(e) => { e.currentTarget.closest('details').open = false; exportExcel('filtered') }}>Current view</button>
              <button type="button" className="ghost" disabled={busy} onClick={(e) => { e.currentTarget.closest('details').open = false; exportExcel('all') }}>All applications</button>
            </div>
          </details>}
        </div>
        <button className="ghost mobile-filter-toggle" type="button" aria-expanded={mobileFiltersOpen} aria-controls="application-filters" onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}>
          {mobileFiltersOpen ? 'Hide filters' : 'Filters'}{(statusFilter !== 'All' || dateFrom || dateTo || tagFilter) && <span className="mobile-filter-indicator" aria-label="Filters active" />}
        </button>
        <label><span className="visually-hidden">Status</span>
          <select value={statusFilter} onChange={(e) => changeFilter(setStatusFilter, e.target.value)}>
            <option value="All">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label><span className="visually-hidden">Sort by</span>
          <select value={sort} onChange={(e) => changeFilter(setSort, e.target.value)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="company">Company A–Z</option>
            <option value="role">Role A–Z</option>
          </select>
        </label>
        <label><span className="visually-hidden">Tag</span>
          <select value={tagFilter} onChange={(e) => changeFilter(setTagFilter, e.target.value)}>
            <option value="">All tags</option>
            {tagOptions.map((tag) => <option key={tag.toLowerCase()} value={tag}>{tag}</option>)}
          </select>
        </label>
        <button type="button" className="date-range-trigger" aria-haspopup="dialog" aria-expanded={dateDialogOpen}
          onClick={() => setDateDialogOpen(true)}>
          <DashboardIcon name="calendar" /> Date range {Boolean(dateFrom || dateTo) && <span className="filter-active">Active</span>}
        </button>
        {dateDialogOpen && <DateRangeDialog from={dateFrom} to={dateTo} onClose={() => setDateDialogOpen(false)}
          onApply={(from, to) => { clearSelection(); setDateFrom(from); setDateTo(to); setDateDialogOpen(false) }} />}
        {(query || statusFilter !== 'All' || dateFrom || dateTo || tagFilter) && <button type="button" className="ghost clear-filters" onClick={clearFilters}>Clear filters</button>}
      </div>}
      {!loading && !loadError && displayView === 'list' && visible.length > 0 && <div className="selection-toolbar mobile-selection-toolbar">
        <SelectAllCheckbox checked={selected.length === visible.length} mixed={selected.length > 0 && selected.length < visible.length}
          onChange={() => selected.length === visible.length ? clearSelection() : setSelectedIds(new Set(visible.map((job) => job.id)))} />
        {selected.length > 0 && <span className="selection-count" role="status">{selected.length} selected</span>}
      </div>}
      {selected.length > 0 && displayView === 'list' && !loadError && <div className={"bulk-panel" + (bulkExpanded ? " is-expanded" : "")} aria-label="Bulk actions">
        <div className="bulk-heading"><div><p className="view-eyebrow">Bulk actions</p><strong>{selected.length} selected</strong></div>
          <div className="bulk-heading-actions">
            <button type="button" className="ghost bulk-expand" aria-expanded={bulkExpanded} aria-controls="bulk-action-controls" onClick={() => setBulkExpanded(!bulkExpanded)}>{bulkExpanded ? 'Hide actions' : 'Actions'}</button>
            <button type="button" className="ghost" onClick={clearSelection}>Clear selection</button>
          </div>
        </div>
        {selectedDirty && <p className="bulk-hint" role="status">Save selected applications with pending edits before using bulk actions.</p>}
        <div className="bulk-actions" id="bulk-action-controls">
          {archiveView === 'active' && <><label>New status<select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)}><option value="">Choose status</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
            <button type="button" className="primary" disabled={selectedDirty || !bulkStatus} onClick={() => applyBulk('status')}>Apply status</button>
            <button type="button" className="ghost" disabled={selectedDirty || selected.every((job) => saved[job.id]?.pinned) || pinnedCount + selected.filter((job) => !saved[job.id]?.pinned).length > 5}
              onClick={() => applyBulk('pin')}>Pin selected</button>
            <button type="button" className="ghost" disabled={selectedDirty || !selected.some((job) => saved[job.id]?.pinned)}
              onClick={() => applyBulk('unpin')}>Unpin selected</button></>}
          <button type="button" className="ghost" disabled={selectedDirty} onClick={() => applyBulk(archiveView === 'active' ? 'archive' : 'restore')}>{archiveView === 'active' ? 'Archive selected' : 'Restore selected'}</button>
          <button type="button" className="ghost" disabled={selectedDirty} onClick={() => run(async () => {
            await downloadApplicationsExcel(selected.map((job) => saved[job.id]), 'selected')
            setNotice('Excel export ready for ' + selected.length + ' application(s).')
          })}>Export selected</button>
          <button type="button" className="danger" disabled={selectedDirty} onClick={() => applyBulk('delete')}>Delete selected</button>
        </div>
      </div>}
      {loading ? <p role="status">Loading applications…</p> : !loadError && displayView === 'calendar' ? <ApplicationCalendar rows={visible} saved={saved} onOpen={openFromCalendar} /> : !loadError && !visible.length ? (
        <div className="empty-state">
          <EmptyIllustration />
          <h3>{archiveView === 'archived' && !archivedCount ? 'No archived applications yet' : jobs.length ? 'No matching applications' : 'Your first application starts here'}</h3>
          <p>{archiveView === 'archived' && !archivedCount ? 'Archived applications can be restored anytime.' : jobs.length ? 'Try a different search, status, tag or date range.' : 'Add an application to keep track of your job search.'}</p>
          {archiveView === 'archived' && !archivedCount ? <button type="button" className="ghost" onClick={() => switchArchiveView('active')}>Back to active</button>
            : jobs.length ? <button type="button" className="ghost" onClick={clearFilters}>Clear filters</button>
            : !adding && <button type="button" className="primary" onClick={toggleAdd}>Add an application</button>}
        </div>
      ) : !loadError && <div className="table-wrap">
        <table style={{ '--table-min-width': `${Math.max(360, Math.round(1140 * columnWeight / 100))}px` }}>
          <colgroup>{columns.map((column) => <col key={column.id} style={{ width: column.id === 'actions' ? '200px' : column.id === 'status' ? '132px' : (column.weight / flexibleWeight * 100) + '%' }} />)}</colgroup>
          <thead><tr>{columns.map((column) => <th scope="col" data-column={column.id} key={column.id}>{column.id === 'company' ? <span className="company-heading">
              {displayView === 'list' && visible.length > 0 && <span className="table-select-all">
                <SelectAllCheckbox checked={selected.length === visible.length} mixed={selected.length > 0 && selected.length < visible.length}
                  onChange={() => selected.length === visible.length ? clearSelection() : setSelectedIds(new Set(visible.map((job) => job.id)))} />
              </span>}{column.label}</span> : column.label}</th>)}</tr></thead>
          <tbody>
            {visible.map((job) => <tr id={"application-" + job.id} key={job.id} className={[selectedIds.has(job.id) ? 'is-bulk-selected' : '', saved[job.id]?.pinned ? 'pinned-row' : '', mobileRows.has(job.id) ? 'mobile-details-open' : ''].filter(Boolean).join(' ')}>
              <td data-label="Company"><div className="company-cell">
                <label className="row-select">
                  <input className="bulk-checkbox" type="checkbox" aria-label={'Select ' + (job.company || 'application')} checked={selectedIds.has(job.id)} onChange={() => toggleSelection(job.id)} />
                </label>
                <span className="company-avatar" aria-hidden="true">{(job.company?.trim()[0] || '?').toUpperCase()}</span>
                <EditableText value={job.company} label="Company" maxLength={FIELD_LIMITS.company}
                  onStart={() => expandForEditing(job.id)} onChange={(company) => edit(job.id, { company })} />
                {archiveView === 'active' && <button type="button" className="pin-button" aria-pressed={Boolean(saved[job.id]?.pinned)}
                  aria-label={`${saved[job.id]?.pinned ? 'Unpin' : 'Pin'} ${job.company || 'application'}`}
                  title={saved[job.id]?.pinned ? 'Unpin application' : pinnedCount >= 5 ? 'Maximum of 5 pins reached' : 'Pin application'}
                  disabled={busy || (!saved[job.id]?.pinned && pinnedCount >= 5)} onClick={() => togglePin(job)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.6l6.2-.9z" /></svg>
                </button>}
                <button type="button" className="ghost mobile-details-toggle" aria-expanded={mobileRows.has(job.id)}
                  aria-label={`${mobileRows.has(job.id) ? 'Less' : 'More'} details for ${job.company || 'application'}`}
                  title={mobileRows.has(job.id) ? 'Less details' : 'More details'} onClick={() => toggleMobileRow(job.id)}>
                  <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m4 6 4 4 4-4" /></svg>
                </button>
              </div></td>
              {!hiddenColumns.includes('role') && <td data-label="Role"><EditableText value={job.role} label="Role" maxLength={FIELD_LIMITS.role}
                onStart={() => expandForEditing(job.id)} onChange={(role) => edit(job.id, { role })} /></td>}
              {!hiddenColumns.includes('jobLink') && <td data-label="Job link"><JobLink value={job.jobLink} company={job.company}
                onChange={(jobLink) => edit(job.id, { jobLink })} /></td>}
              {!hiddenColumns.includes('resume') && <td data-label="Resume"><ResumeActions job={job} busy={busy} onView={viewResume} onDownload={download} onReplace={replaceResume} /></td>}
              {!hiddenColumns.includes('applyDate') && <td data-label="Apply date"><input aria-label="Apply date" type="date" value={job.applyDate} onChange={(e) => edit(job.id, { applyDate: e.target.value })} /></td>}
              {!hiddenColumns.includes('status') && <td data-label="Status">
                <span className={`status-badge status-${job.status.toLowerCase()}`}>
                  <span className="status-dot" aria-hidden="true" />
                  <span>{job.status}</span>
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <select className="status-badge-select" aria-label={`Change status for ${job.company || 'application'}`} value={job.status} onChange={(e) => changeStatus(job, e.target.value)}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </span>
                {statusFeedback[job.id] && <small className="status-save-feedback" role="status">{statusFeedback[job.id]}</small>}
              </td>}
              {!hiddenColumns.includes('tags') && <td data-label="Tags"><TagEditor value={job.tags} onChange={(tags) => edit(job.id, { tags })} /></td>}
              {!hiddenColumns.includes('notes') && <td data-label="Notes"><NotesEditor value={job.description} company={job.company} onChange={(description) => edit(job.id, { description })} /></td>}
              <td data-label="Actions"><div className="row-actions">
                <button type="button" className={"ghost save-action" + (isChanged(job) ? " has-changes" : "")} disabled={busy || !isChanged(job)} onClick={() => saveRow(job)}>Save</button>
                <button type="button" className="ghost analyze-action" aria-label={'Analyze ' + (job.company || 'application')}
                  onClick={() => openAnalysis(job.id)}>Analyze</button>
                <button type="button" className="ghost archive-action" disabled={busy || isChanged(job)}
                  title={isChanged(job) ? 'Save changes first' : undefined} onClick={() => toggleArchive(job)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.5" /><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9m-10 4h6" /></svg>
                  {job.archived ? 'Restore' : 'Archive'}
                </button>
                <button type="button" className="danger delete-action" disabled={busy} onClick={() => removeRow(job)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" /></svg>
                  Delete
                </button>
              </div></td>
            </tr>)}
          </tbody>
        </table>
      </div>}
      </fieldset>
    </main>
  )
}
