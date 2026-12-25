import DashboardIcon from './DashboardIcon'
import { APPLICATION_COLUMNS } from './columnPreferences'

export default function ColumnVisibility({ hidden, onChange }) {
  function toggle(id) {
    onChange(hidden.includes(id) ? hidden.filter((item) => item !== id) : [...hidden, id])
  }

  return <details className="column-visibility">
    <summary><DashboardIcon name="columns" /> Columns {hidden.length > 0 && <span className="column-count">{hidden.length} hidden</span>}</summary>
    <div className="column-options">
      <p>Show columns</p>
      {APPLICATION_COLUMNS.map((column) => <label key={column.id}>
        <input type="checkbox" checked={!hidden.includes(column.id)} disabled={column.required}
          onChange={() => toggle(column.id)} />
        <span>{column.label}</span>{column.required && <small>Always shown</small>}
      </label>)}
      <button type="button" className="ghost" disabled={!hidden.length} onClick={() => onChange([])}>Show all</button>
      <small className="column-storage-note">Saved in this browser.</small>
    </div>
  </details>
}
