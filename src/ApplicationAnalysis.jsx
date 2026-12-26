import { useEffect, useRef, useState } from 'react'
import { downloadPdf } from './cloud'
import { fetchRecentJobs, submitResumeAnalysis } from './analysisApi'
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

function RecentJobs({ job }) {
  const [postings, setPostings] = useState(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchRecentJobs(job, controller.signal).then((jobs) => {
      if (!controller.signal.aborted) setPostings(jobs)
    }).catch(() => {
      if (!controller.signal.aborted) setUnavailable(true)
    })
    return () => controller.abort()
  }, [job])

  return <section className="match-card analysis-sources recent-jobs">
    <h2>Recent job postings</h2>
    {unavailable ? <p role="status">Recent postings are unavailable for this company right now.</p>
      : !postings ? <p role="status">Checking postings from the past 30 days…</p>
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

function MatchResults({ result, job }) {
  const hasRequirements = Array.isArray(result.required_requirements) && Array.isArray(result.preferred_requirements)
  return <div className="match-results">
    <section className="match-score" aria-labelledby="match-score-heading">
      <div>
        <h2 id="match-score-heading">Resume match</h2>
        <p>{hasRequirements ? 'Based on evidence for the job requirements' : 'Estimated fit for this job'}</p>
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
    <RecentJobs job={job} />
    <CompanyReviews job={job} />
  </div>
}

export default function ApplicationAnalysis({ job, autoStart, onBack }) {
  const [attempt, setAttempt] = useState(() => autoStart && job?.resumeId && job.jobLink ? { description: '' } : null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [description, setDescription] = useState('')
  const [pasteMode, setPasteMode] = useState(!job?.jobLink)
  const heading = useRef(null)
  const pasteField = useRef(null)

  useEffect(() => { heading.current?.focus() }, [])
  useEffect(() => {
    if (pasteMode && job?.resumeId) pasteField.current?.focus()
  }, [pasteMode, job?.resumeId])

  useEffect(() => {
    if (!attempt) return
    const controller = new AbortController()

    async function analyze() {
      try {
        // Allow React to cancel the development-only effect before sending a request.
        await Promise.resolve()
        if (controller.signal.aborted) return
        const response = await requestMatch(job, attempt.description, controller.signal)
        if (!controller.signal.aborted) setResult(response)
      } catch (err) {
        if (controller.signal.aborted) return
        setError(err.message)
        if (err.needsDescription) setPasteMode(true)
      } finally {
        if (!controller.signal.aborted) setAttempt(null)
      }
    }

    analyze()
    return () => controller.abort()
  }, [attempt, job])

  function start(nextDescription = '') {
    if (attempt) return
    setError('')
    setResult(null)
    setAttempt({ description: nextDescription })
  }

  return <main className="sheet analysis-page">
    <button type="button" className="ghost analysis-back" onClick={onBack}>← Back to applications</button>
    <header className="analysis-heading">
      <h1 ref={heading} tabIndex={-1}>Application analysis</h1>
      {job && <p>{job.company} · {job.role}</p>}
    </header>

    {!job ? <p className="match-card">Application could not be found.</p>
      : !job.resumeId ? <p className="match-card">Attach a resume to this application to analyze it.</p>
      : <>
        {attempt && <p className="match-card match-loading" role="status">{attempt.description ? 'Analyzing your resume and pasted job description…' : 'Reading the job listing and analyzing your resume…'}</p>}
        {error && <p className="error analysis-error" role="alert">{error}</p>}

        {result ? <MatchResults result={result} job={job} /> : pasteMode ? <form className="match-card match-paste" onSubmit={(event) => {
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
      </>}
  </main>
}
