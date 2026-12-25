import { useEffect, useId, useRef, useState } from 'react'

export default function DateRangeDialog({ from, to, onApply, onClose }) {
  const dialog = useRef(null)
  const titleId = useId()
  const [draftFrom, setDraftFrom] = useState(from)
  const [draftTo, setDraftTo] = useState(to)

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    element.querySelector('input[name="from"]')?.focus()
    return () => { if (element.open) element.close() }
  }, [])

  function apply(event) {
    event.preventDefault()
    onApply(draftFrom, draftTo)
  }

  return <dialog ref={dialog} className="application-dialog date-range-dialog" aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); onClose() }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className="application-dialog-header">
      <div>
        <p className="view-eyebrow">Filters</p>
        <h2 id={titleId}>Application date range</h2>
        <p>Choose which application dates to include.</p>
      </div>
      <button type="button" className="ghost dialog-close" onClick={onClose} aria-label="Close date range">×</button>
    </div>
    <form className="date-range-form" onSubmit={apply}>
      <div className="date-range-fields">
        <label>Applied from
          <input name="from" type="date" value={draftFrom} max={draftTo || undefined}
            onChange={(event) => setDraftFrom(event.target.value)} />
        </label>
        <label>Applied to
          <input name="to" type="date" value={draftTo} min={draftFrom || undefined}
            onChange={(event) => setDraftTo(event.target.value)} />
        </label>
      </div>
      <div className="date-range-form-actions">
        <button type="button" className="ghost" disabled={!draftFrom && !draftTo}
          onClick={() => { setDraftFrom(''); setDraftTo('') }}>Clear dates</button>
        <div className="date-range-submit-actions">
          <button type="button" className="ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary">Apply dates</button>
        </div>
      </div>
    </form>
  </dialog>
}
