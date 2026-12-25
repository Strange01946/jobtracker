import { FIELD_LIMITS } from './applicationLimits'
import CharacterCount from './CharacterCount'
import { STATUSES } from './storage'
import TagEditor from './TagEditor'

export default function AddApplicationForm({ draft, setDraft, selectedResume, setSelectedResume,
  setFile, file, saveToLibrary, setSaveToLibrary, library, libraryReady, busy, onSubmit }) {
  return <form className="add-form" onSubmit={onSubmit}>
    <label>Company name<input name="company" required maxLength={FIELD_LIMITS.company} value={draft.company} onChange={(e) => setDraft({ ...draft, company: e.target.value })} placeholder="Acme" /><CharacterCount value={draft.company} max={FIELD_LIMITS.company} /></label>
    <label>Role<input required maxLength={FIELD_LIMITS.role} value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} placeholder="Software engineer" /><CharacterCount value={draft.role} max={FIELD_LIMITS.role} /></label>
    <label className="wide">Job link<input type="url" required value={draft.jobLink} onChange={(e) => setDraft({ ...draft, jobLink: e.target.value })} placeholder="https://..." /></label>
    <div className="resume-picker">
      <label>Resume
        <select value={selectedResume} onChange={(e) => {
          setSelectedResume(e.target.value)
          setFile(null)
          setSaveToLibrary(false)
        }}>
          <option value="">Upload a new PDF or skip</option>
          {library.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      {!selectedResume && <>
        <label>New PDF (max 5 MB)<input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
        {file && libraryReady && library.length < 3 && <label className="save-library-check">
          <input type="checkbox" checked={saveToLibrary} onChange={(e) => setSaveToLibrary(e.target.checked)} />
          Also save to resume library
        </label>}
      </>}
    </div>
    <div className="application-schedule">
      <label>Apply date<input type="date" required value={draft.applyDate} onChange={(e) => setDraft({ ...draft, applyDate: e.target.value })} /></label>
      <label>Current status<select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select></label>
    </div>
    <div className="wide"><TagEditor expanded value={draft.tags} onChange={(tags) => setDraft({ ...draft, tags })} /></div>
    <label className="wide">Notes (optional)<textarea rows={3} maxLength={FIELD_LIMITS.description} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /><CharacterCount value={draft.description} max={FIELD_LIMITS.description} /></label>
    <div className="form-actions wide"><button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Add application'}</button></div>
  </form>
}
