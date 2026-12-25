import DashboardIcon from './DashboardIcon'
import { useState } from 'react'
import { addTags, getTags, MAX_TAG_LENGTH, MAX_TAGS } from './applicationTags'

export default function TagEditor({ value, onChange, expanded = false }) {
  const tags = getTags({ tags: value })
  const [input, setInput] = useState('')
  const [error, setError] = useState('')

  function add(text = input) {
    try {
      onChange(addTags(tags, text))
      setInput('')
      setError('')
    } catch (err) { setError(err.message) }
  }

  const contents = <div className="tag-editor-content" onBlur={(event) => {
    if (input.trim() && !event.currentTarget.contains(event.relatedTarget)) add()
  }}>
    {tags.length > 0 && <div className="tag-list">{tags.map((tag) => <span className="tag-chip" key={tag}>
      {tag}<button type="button" aria-label={'Remove tag ' + tag} onClick={() => onChange(tags.filter((item) => item !== tag))}>×</button>
    </span>)}</div>}
    <small className="character-count">{tags.length} / {MAX_TAGS} tags · {input.length} / {MAX_TAG_LENGTH} characters per tag</small>
    <div className="tag-input-row">
      <input aria-label="New tag" placeholder={tags.length >= MAX_TAGS ? 'Tag limit reached' : 'Add a tag'}
        value={input} maxLength={MAX_TAG_LENGTH} disabled={tags.length >= MAX_TAGS}
        onChange={(event) => { setInput(event.target.value); setError('') }}
        onPaste={(event) => {
          const text = event.clipboardData.getData('text')
          if (!text.includes(',')) return
          event.preventDefault()
          const field = event.currentTarget
          add(input.slice(0, field.selectionStart) + text + input.slice(field.selectionEnd))
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); add() }
        }} />
      <button type="button" className="ghost" disabled={!input.trim() || tags.length >= MAX_TAGS} onClick={() => add()}>Add</button>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
  </div>

  if (expanded) return <div className="tag-editor"><span className="tag-label">Custom tags (optional)</span>{contents}</div>
  return <details className="tag-editor">
    <summary>{tags.length ? <><span className="tag-list">{tags.map((tag) => <span className="tag-chip" key={tag}>{tag}</span>)}</span><span className="tag-edit-hint">Edit tags</span></> : <span className="add-tags-label"><DashboardIcon name="tag" /> Add tags</span>}</summary>
    {contents}
  </details>
}
