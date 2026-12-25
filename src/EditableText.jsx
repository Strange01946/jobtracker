import { useRef, useState } from 'react'
import CharacterCount from './CharacterCount'

export default function EditableText({ value, label, maxLength, onChange, onStart }) {
  const [editing, setEditing] = useState(false)
  const original = useRef('')
  const trigger = useRef(null)

  function start() {
    original.current = value || ''
    onStart?.()
    setEditing(true)
  }

  function finish() {
    setEditing(false)
    requestAnimationFrame(() => trigger.current?.focus())
  }

  return <div className="inline-text-editor">
    {editing ? <>
      <input autoFocus className="inline-text-input" aria-label={label} maxLength={maxLength} value={value || ''}
        onChange={(event) => onChange(event.target.value.replace(/[\r\n]+/g, ' '))}
        onBlur={() => setEditing(false)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return
          if (event.key === 'Enter') { event.preventDefault(); finish() }
          if (event.key === 'Escape') { event.preventDefault(); onChange(original.current); finish() }
        }} />
      <CharacterCount value={value} max={maxLength} />
    </> : <button ref={trigger} type="button" className="inline-text-trigger" onClick={start} aria-label={'Edit ' + label + (value ? ': ' + value : '')}>
      <span>{value || 'Add ' + label.toLowerCase()}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="m14 5 5 5M4 20l4-1 12-12-4-4L4 15z" />
      </svg>
    </button>}
  </div>
}
