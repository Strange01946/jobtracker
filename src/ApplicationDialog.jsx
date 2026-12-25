import { useEffect, useId, useRef } from 'react'

export default function ApplicationDialog({ children, busy, error, onClose }) {
  const dialog = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    element.querySelector("input[name=company]")?.focus()
    return () => { if (element.open) element.close() }
  }, [])

  return <dialog ref={dialog} className="application-dialog" aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); if (!busy) onClose() }}>
    <div className="application-dialog-header">
      <div><p className="view-eyebrow">Applications</p><h2 id={titleId}>New application</h2>
        <p>Add the job details and attach a resume if needed.</p></div>
      <button type="button" className="ghost dialog-close" disabled={busy} onClick={onClose} aria-label="Close new application">×</button>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {children}
  </dialog>
}
