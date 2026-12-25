import { FIELD_LIMITS } from './applicationLimits'
import CharacterCount from './CharacterCount'

export default function NotesEditor({ value, company, onChange }) {
  return (
    <details className="notes-editor">
      <summary>
        <span className="notes-preview">{value?.trim() || 'No notes yet'}</span>
        <span className="notes-action"><span className="notes-closed">{value?.trim() ? 'Edit notes' : 'Add notes'}</span><span className="notes-open">Close notes</span></span>
      </summary>
      <textarea aria-label={`Notes for ${company || 'application'}`} rows={5} maxLength={FIELD_LIMITS.description} value={value || ''}
        placeholder="Add notes about this application…" onChange={(event) => onChange(event.target.value)} />
      <CharacterCount value={value} max={FIELD_LIMITS.description} />
    </details>
  )
}
