import { useEffect, useId, useRef, useState } from 'react'
import { getDisplayName, validateDisplayName } from './displayName'
import { supabase } from './supabase'

export default function ProfileName({ user, onUpdated }) {
  const name = getDisplayName(user)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const root = useRef(null)
  const trigger = useRef(null)
  const menuId = useId()

  function close(restoreFocus = false) {
    setOpen(false)
    setEditing(false)
    setError('')
    if (restoreFocus) trigger.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    function dismiss(event) {
      if (!saving && !root.current?.contains(event.target)) close()
    }
    function onKey(event) {
      if (event.key === 'Escape' && !saving) { event.preventDefault(); close(true) }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, saving])

  async function save(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const displayName = validateDisplayName(draft)
      const { data, error: updateError } = await supabase.auth.updateUser({ data: { display_name: displayName } })
      if (updateError) throw updateError
      if (data.user) onUpdated(data.user)
      close(true)
    } catch (err) {
      setError(err.message || 'Could not save your name.')
    } finally {
      setSaving(false)
    }
  }

  return <div className="profile-name" ref={root}>
    <button ref={trigger} type="button" className="profile-trigger" aria-expanded={open} aria-controls={open ? menuId : undefined}
      onClick={() => open ? close() : setOpen(true)}>
      <span className="avatar" aria-hidden="true">{name[0].toLocaleUpperCase()}</span>
      <span className="profile-pill">
        <span className="profile-greeting">Hi, {name}</span>
        <svg className="profile-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
      </span>
    </button>
    {open && <div id={menuId} className="profile-menu">
      {editing ? <form className="profile-editor" onSubmit={save} aria-label="Edit display name">
        <label>Display name<input autoFocus required maxLength={60} value={draft} onChange={(event) => setDraft(event.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="profile-actions">
          <button type="button" className="ghost" disabled={saving} onClick={() => { setEditing(false); setError('') }}>Cancel</button>
          <button type="submit" className="primary" disabled={saving || !draft.trim()}>{saving ? 'Saving…' : 'Save name'}</button>
        </div>
      </form> : <>
        <div className="profile-menu-heading">Account</div>
        <button type="button" className="profile-menu-item" onClick={() => { setDraft(name); setEditing(true) }}>
          <span className="profile-menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m15 5 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z" /></svg></span>
          <span>Edit name</span>
        </button>
      </>}
    </div>}
  </div>
}
