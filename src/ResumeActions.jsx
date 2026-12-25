function ResumeIcon({ name }) {
  const paths = {
    file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h4M9 13h6M9 17h6" /></>,
    view: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M5 18v3h14v-3" /></>,
    upload: <><path d="M12 16V4m-5 5 5-5 5 5M5 18v3h14v-3" /></>,
    replace: <><path d="M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5M4 16a8 8 0 0 0 14 2l3-3m0 5v-5h-5" /></>,
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

export default function ResumeActions({ job, busy, onView, onDownload, onReplace }) {
  const company = job.company || 'application'
  const fileAction = job.resumeId ? 'Replace' : 'Upload'
  return (
    <div className="resume-panel">
      <div className="resume-file">
        <span className="resume-file-icon"><ResumeIcon name="file" /></span>
        <span className="resume-file-name" title={job.resumeName || undefined}>
          {job.resumeId ? job.resumeName || 'Resume.pdf' : 'No resume uploaded'}
        </span>
      </div>
      <div className="resume-actions">
        {job.resumeId && <>
          <button type="button" disabled={busy} className="resume-icon-action" data-tooltip="View" aria-label={'View resume for ' + company} onClick={() => onView(job)}><ResumeIcon name="view" /></button>
          <button type="button" disabled={busy} className="resume-icon-action" data-tooltip="Download" aria-label={'Download resume for ' + company} onClick={() => onDownload(job)}><ResumeIcon name="download" /></button>
        </>}
        <label className="resume-upload resume-icon-action" data-tooltip={fileAction}>
          <ResumeIcon name={job.resumeId ? 'replace' : 'upload'} />
          <input type="file" accept="application/pdf" disabled={busy} className="file-input"
            aria-label={fileAction + ' resume for ' + company}
            onChange={(event) => { onReplace(job, event.target.files?.[0]); event.target.value = '' }} />
        </label>
      </div>
    </div>
  )
}
