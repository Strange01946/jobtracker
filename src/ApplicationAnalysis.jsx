import { useEffect, useRef, useState } from 'react'
import { downloadPdf, fetchApplicationAnalysis, saveApplicationAnalysis } from './cloud'
import { fetchCompanyReviews, fetchRecentJobs, submitResumeAnalysis } from './analysisApi'
import CompanyReviews from './CompanyReviews'

const MAX_DESCRIPTION_LENGTH = 20_000

async function requestMatch(job, description, signal) {
  let pdf
  try {
    pdf = await downloadPdf(job.resumeId)
  } catch {
    throw new Error('Could not load the attached resume. Check your connection and try again.')
  }

  return submitResumeAnalysis({
    pdf,
    fileName: job.resumeName,
    description,
    jobUrl: job.jobLink,
    company: job.company,
    role: job.role,
    signal,
  })
}

function SkillList({ title, skills, emptyMessage }) {
  return <section className="match-card">
    <h2>{title}</h2>
    {skills.length ? <ul className="match-list">
      {skills.map((skill, index) => <li key={`${skill}-${index}`}>{skill}</li>)}
    </ul> : <p>{emptyMessage}</p>}
  </section>
}

const requirementStatus = {
  demonstrated: 'Demonstrated',
  partial: 'Partial evidence',
  not_evidenced: 'No evidence found',
}

function RequirementList({ title, requirements, emptyMessage }) {
  return <section className="match-card">
    <h2>{title}</h2>
    {requirements.length ? <ul className="match-evidence">
      {requirements.map(({ name, status, jd_quote, resume_quote }) => <li key={name}>
        <div className="match-requirement-title">
          <strong>{name}</strong>
          <span className="match-requirement-status" data-status={status}>{requirementStatus[status]}</span>
        </div>
        <div className="match-requirement-source">
          <span>Job description</span>
          <blockquote>{jd_quote}</blockquote>
        </div>
        {resume_quote && <div className="match-requirement-source">
          <span>Resume evidence</span>
          <blockquote>{resume_quote}</blockquote>
        </div>}
      </li>)}
    </ul> : <p>{emptyMessage}</p>}
  </section>
}

const postedDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

function RecentJobs({ postings, loading }) {
  return <section className="match-card analysis-sources recent-jobs">
    <h2>Recent job postings</h2>
    {loading ? <p role="status">Checking postings from the past 30 days…</p>
      : !postings ? <p role="status">Recent postings were unavailable for this analysis.</p>
      : !postings.length ? <p>No matching postings from the past 30 days could be verified.</p>
      : <ul>
        {postings.map((posting) => <li key={posting.source_url}>
          <a href={posting.source_url} target="_blank" rel="noopener noreferrer">{posting.title}</a>
          <span>{posting.source_host} · <time dateTime={posting.posted_on}>
            {postedDateFormat.format(new Date(posting.posted_on))}
          </time></span>
        </li>)}
      </ul>}
  </section>
}

function LegacyMatchDetails({ result }) {
  return <>
    {Array.isArray(result.required_skills) && Array.isArray(result.nice_to_have_skills) && <>
      <SkillList title="Required skills" skills={result.required_skills}
        emptyMessage="The job description lists no required skills." />
      <SkillList title="Nice-to-have skills" skills={result.nice_to_have_skills}
        emptyMessage="The job description lists no preferred skills." />
    </>}

    <section className="match-card">
      <h2>Evidence from your resume</h2>
      {result.resume_evidence.length ? <ul className="match-evidence">
        {result.resume_evidence.map(({ skill, quote }, index) => <li key={`${skill}-${index}`}>
          <strong>{skill}</strong>
          <blockquote>{quote}</blockquote>
        </li>)}
      </ul> : <p>No relevant evidence found in this resume.</p>}
    </section>

    <section className="match-card">
      <h2>Missing skills or requirements</h2>
      {result.missing_skills.length ? <ul className="match-list">
        {result.missing_skills.map((skill, index) => <li key={`${skill}-${index}`}>{skill}</li>)}
      </ul> : <p>No missing requirements identified.</p>}
    </section>
  </>
}

function MatchResults({ report, loadingSources }) {
  const { result, analyzedAt, recentJobs, reviews } = report
  const hasRequirements = Array.isArray(result.required_requirements) && Array.isArray(result.preferred_requirements)
  return <div className="match-results">
    <section className="match-score" aria-labelledby="match-score-heading">
      <div>
        <h2 id="match-score-heading">Resume match</h2>
        <p>{hasRequirements ? 'Based on evidence for the job requirements' : 'Estimated fit for this job'}</p>
        {analyzedAt && <p>Analyzed <time dateTime={analyzedAt}>{postedDateFormat.format(new Date(analyzedAt))}</time></p>}
      </div>
      <strong>{result.match_score}<span> / 100</span></strong>
    </section>

    <div className="match-details">
      {hasRequirements ? <>
        <RequirementList title="Required criteria" requirements={result.required_requirements}
          emptyMessage="The job description lists no required criteria." />
        <RequirementList title="Preferred criteria" requirements={result.preferred_requirements}
          emptyMessage="The job description lists no preferred criteria." />
      </> : <LegacyMatchDetails result={result} />}

      <section className="match-card match-suggestions">
        <h2>Improvement suggestions</h2>
        <ol className="match-list">
          {result.improvement_suggestions.map((suggestion, index) => <li key={index}>{suggestion}</li>)}
        </ol>
      </section>
    </div>
    <RecentJobs postings={recentJobs} loading={loadingSources} />
    <CompanyReviews reviews={reviews} loading={loadingSources} />
  </div>
}

function AnalysisRun({ application, autoStart }) {
  const { job, lastAnalysis } = application
  const [attempt, setAttempt] = useState(() => autoStart && job.jobLink && !lastAnalysis ? { description: '' } : null)
  const [report, setReport] = useState(lastAnalysis)
  const [error, setError] = useState(null)
  const [saveWarning, setSaveWarning] = useState(false)
  const [description, setDescription] = useState('')
  const [pasteMode, setPasteMode] = useState(!job.jobLink)
  const pasteField = useRef(null)

  useEffect(() => {
    if (pasteMode && !report) pasteField.current?.focus()
  }, [pasteMode, report])

  useEffect(() => {
    if (!attempt) return
    const controller = new AbortController()

    async function analyze() {
      try {
        // Allow React to cancel the development-only effect before sending a request.
        await Promise.resolve()
        if (controller.signal.aborted) return
        const result = await requestMatch(application.job, attempt.description, controller.signal)
        if (controller.signal.aborted) return

        const partial = { id: crypto.randomUUID(), analyzedAt: new Date().toISOString(), result, recentJobs: null, reviews: null }
        const saved = await saveApplicationAnalysis(application, partial).catch(() => null)
        if (controller.signal.aborted) return
        if (saved === false) {
          const latest = await fetchApplicationAnalysis(application.job.id, controller.signal)
          if (controller.signal.aborted) return
          if (latest?.lastAnalysis && latest.analysisRevision === application.analysisRevision) {
            setReport(latest.lastAnalysis)
            return
          }
          setError({ message: 'This application changed during analysis. Reopen it to analyze the saved details.', reopen: true })
          return
        }

        setSaveWarning(saved === null)
        setReport(partial)
        // Once the match is saved, the sources can finish saving even if the result page closes.
        const [postings, reviews] = await Promise.allSettled([
          fetchRecentJobs(application.job), fetchCompanyReviews(application.job),
        ])
        const complete = {
          ...partial,
          recentJobs: postings.status === 'fulfilled' ? postings.value : null,
          reviews: reviews.status === 'fulfilled' ? reviews.value : null,
        }
        if (!controller.signal.aborted) setReport(complete)
        if (!saved || complete.recentJobs || complete.reviews) {
          const stored = await saveApplicationAnalysis(application, complete, saved ? partial.id : null).catch(() => false)
          if (stored && !controller.signal.aborted) setSaveWarning(false)
        }
      } catch (err) {
        if (controller.signal.aborted) return
        setError(err)
        if (err.needsDescription) setPasteMode(true)
      } finally {
        if (!controller.signal.aborted) setAttempt(null)
      }
    }

    analyze()
    return () => controller.abort()
  }, [attempt, application])

  function start(nextDescription = '') {
    if (attempt) return
    setError(null)
    setAttempt({ description: nextDescription })
  }

  return <>
    {attempt && !report && <p className="match-card match-loading" role="status">{attempt.description ? 'Analyzing your resume and pasted job description…' : 'Reading the job listing and analyzing your resume…'}</p>}
    {error && <p className="error analysis-error" role="alert">{error.message}</p>}
    {saveWarning && <p className="error analysis-error" role="status">This analysis could not be saved for reuse.</p>}

    {error?.reopen ? null : report ? <MatchResults report={report} loadingSources={Boolean(attempt && !lastAnalysis && !report.recentJobs && !report.reviews)} />
      : pasteMode ? <form className="match-card match-paste" onSubmit={(event) => {
        event.preventDefault()
        if (description.trim()) start(description.trim())
      }}>
        <label htmlFor="analysis-job-description">Paste job description</label>
        <textarea id="analysis-job-description" ref={pasteField} value={description}
          onChange={(event) => setDescription(event.target.value)} rows={8} required
          maxLength={MAX_DESCRIPTION_LENGTH} disabled={Boolean(attempt)} />
        <button type="submit" className="primary" disabled={Boolean(attempt) || !description.trim()}>Analyze with pasted JD</button>
      </form> : !attempt && <button type="button" className="primary" onClick={() => start()}>
        {error ? 'Retry analysis' : 'Analyze resume'}
      </button>}
  </>
}

export default function ApplicationAnalysis({ job, autoStart, onBack }) {
  const [lookup, setLookup] = useState(null)
  const [retry, setRetry] = useState(0)
  const heading = useRef(null)
  const id = job?.id
  const application = lookup?.application
  const displayedJob = application?.job || job

  useEffect(() => { heading.current?.focus() }, [])
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    fetchApplicationAnalysis(id, controller.signal).then((application) => {
      if (!controller.signal.aborted) setLookup({ application })
    }).catch(() => {
      if (!controller.signal.aborted) setLookup({ error: true })
    })
    return () => controller.abort()
  }, [id, retry])

  return <main className="sheet analysis-page">
    <button type="button" className="ghost analysis-back" onClick={onBack}>← Back to applications</button>
    <header className="analysis-heading">
      <h1 ref={heading} tabIndex={-1}>Application analysis</h1>
      {displayedJob && <p>{displayedJob.company} · {displayedJob.role}</p>}
    </header>

    {!id || (lookup && !lookup.error && !application) ? <p className="match-card">Application could not be found.</p>
      : !lookup ? <p className="match-card" role="status">Checking for a saved analysis…</p>
      : lookup.error ? <>
        <p className="error analysis-error" role="alert">Could not load the saved application.</p>
        <button type="button" className="primary" onClick={() => {
          setLookup(null)
          setRetry((count) => count + 1)
        }}>Try again</button>
      </> : !application.job.resumeId ? <p className="match-card">Attach a resume to this application to analyze it.</p>
      : <AnalysisRun application={application} autoStart={autoStart} />}
  </main>
}
