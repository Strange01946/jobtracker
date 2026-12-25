export default function ResumeLibrary({ items, loading, ready, error, busy, onRetry, onUpload, onDelete, onView, onDownload }) {
  return (
    <details className="library-panel">
      <summary>
        <span>Resume library</span>
        <span className="library-count">{ready ? `${items.length}/3 saved` : 'Private PDFs'}</span>
      </summary>
      <div className="library-content">
        <p className="hint">Save up to 3 PDFs and reuse them when adding applications.</p>
        {loading && <p role="status">Loading resumes…</p>}
        {error && <p className="error" role="alert">{error}</p>}
        {!loading && !ready && <button type="button" className="ghost" onClick={onRetry}>Retry library</button>}
        {ready && <>
          {items.length === 0 && <p className="hint">No saved resumes yet.</p>}
          <ul className="library-list">
            {items.map((item) => {
              const resume = { resumeId: item.path, resumeName: item.name }
              return <li key={item.id}>
                <span className="library-name" title={item.name}>{item.name}</span>
                <div className="library-actions">
                  <button type="button" className="ghost" disabled={busy} onClick={() => onView(resume)}>View</button>
                  <button type="button" className="ghost" disabled={busy} onClick={() => onDownload(resume)}>Download</button>
                  <button type="button" className="danger" disabled={busy} onClick={() => onDelete(item)}>Remove</button>
                </div>
              </li>
            })}
          </ul>
          {items.length < 3 && <label className="library-upload">Upload PDF
            <input className="file-input" type="file" accept="application/pdf" disabled={busy} aria-label="Upload PDF to resume library"
              onChange={(event) => { onUpload(event.target.files?.[0]); event.target.value = '' }} />
          </label>}
          <button type="button" className="ghost library-refresh" disabled={busy} onClick={onRetry}>Refresh</button>
          <span className="hint library-limit">PDF, max 5 MB</span>
        </>}
      </div>
    </details>
  )
}
