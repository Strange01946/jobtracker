import DashboardIcon from './DashboardIcon'
import { useRef, useState } from 'react'
import { safeLink } from './cloud'

function LinkIcon({ name }) {
  const paths = {
    edit: <><path d="m14 5 5 5M4 20l4-1 12-12-4-4L4 15z" /></>,
    done: <path d="m4 12 5 5L20 6" />,
    cancel: <path d="m6 6 12 12M18 6 6 18" />,
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

export default function JobLink({ value, company, onChange }) {
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const original = useRef('')
  const href = safeLink(value)
  const parsed = href ? new URL(href) : null
  const display = parsed ? (parsed.hostname.replace(/^www\./i, '') + (parsed.pathname === '/' ? '' : parsed.pathname)) : ''
  const name = company || 'application'

  function start() {
    original.current = value || ''
    setError('')
    setEditing(true)
  }

  function finish() {
    if (value?.trim() && !href) {
      setError('Enter a full http:// or https:// link.')
      return
    }
    setError('')
    setEditing(false)
  }

  function cancel() {
    onChange(original.current)
    setError('')
    setEditing(false)
  }

  return <div className="job-link-control">
    {editing ? <>
      <input type="url" autoFocus aria-label={'Job link for ' + name} value={value || ''} placeholder="https://"
        onChange={(event) => { onChange(event.target.value); setError('') }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') { event.preventDefault(); finish() }
          if (event.key === 'Escape') { event.preventDefault(); cancel() }
        }} />
      <button type="button" className="link-icon-button" aria-label="Finish editing link" title="Done" onClick={finish}><LinkIcon name="done" /></button>
      <button type="button" className="link-icon-button" aria-label="Cancel link edit" title="Cancel" onClick={cancel}><LinkIcon name="cancel" /></button>
    </> : <>
      {href && <a className="job-link-anchor" href={href} title={href} target="_blank" rel="noopener noreferrer"
        aria-label={'Open job link for ' + name}><span>{display}</span><DashboardIcon name="link" /></a>}
      <button type="button" className="link-icon-button" aria-label={'Edit job link for ' + name}
        title={href ? 'Edit link' : 'Add link'} onClick={start}>
        <LinkIcon name="edit" />{!href && <span>Add link</span>}
      </button>
    </>}
    {error && <p className="link-edit-error" role="alert">{error}</p>}
  </div>
}
