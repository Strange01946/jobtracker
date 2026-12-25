import { useState } from 'react'
import { dateFromKey, dateKey, groupByApplyDate, monthDays } from './applicationViews'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

export default function ApplicationCalendar({ rows, saved, onOpen }) {
  const [today] = useState(() => dateKey(new Date()))
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selected, setSelected] = useState(today)
  const grouped = groupByApplyDate(rows, saved)
  const days = monthDays(month.year, month.month)
  const selectedRows = grouped.get(selected) || []
  const selectedDate = dateFromKey(selected)
  const monthCount = days.filter((day) => day.inMonth).reduce((count, day) => count + (grouped.get(day.key)?.length || 0), 0)

  function moveMonth(amount) {
    const next = new Date(month.year, month.month + amount, 1, 12)
    const nextMonth = { year: next.getFullYear(), month: next.getMonth() }
    const nextDays = monthDays(nextMonth.year, nextMonth.month).filter((day) => day.inMonth)
    setMonth(nextMonth)
    setSelected((nextDays.find((day) => grouped.has(day.key)) || nextDays[0]).key)
  }

  function goToday() {
    const date = dateFromKey(today)
    setMonth({ year: date.getFullYear(), month: date.getMonth() })
    setSelected(today)
  }

  return (
    <section className="application-calendar" aria-label="Application calendar">
      <div className="calendar-main">
        <div className="calendar-heading">
          <div>
            <p className="view-eyebrow">Application dates</p>
            <h3 aria-live="polite">{monthFormat.format(new Date(month.year, month.month, 1, 12))}</h3>
            <p className="calendar-count">{monthCount} application{monthCount === 1 ? '' : 's'} this month</p>
          </div>
          <div className="calendar-navigation">
            <button type="button" className="ghost calendar-arrow" aria-label="Previous month" onClick={() => moveMonth(-1)}>‹</button>
            <button type="button" className="ghost" onClick={goToday}>Today</button>
            <button type="button" className="ghost calendar-arrow" aria-label="Next month" onClick={() => moveMonth(1)}>›</button>
          </div>
        </div>
        <div className="calendar-weekdays" aria-hidden="true">{weekdays.map((day) => <span key={day}>{day}</span>)}</div>
        <div className="calendar-grid">
          {days.map((day) => {
            const entries = grouped.get(day.key) || []
            if (!day.inMonth) return <span className="calendar-day outside" key={day.key}>{day.day}</span>
            return <button type="button" key={day.key}
              className={['calendar-day', day.key === today ? 'is-today' : '', day.key === selected ? 'is-selected' : '', entries.length ? 'has-entries' : ''].filter(Boolean).join(' ')}
              aria-pressed={day.key === selected}
              aria-label={dayFormat.format(dateFromKey(day.key)) + ', ' + entries.length + ' applications'}
              onClick={() => setSelected(day.key)}>
              <span>{day.day}</span>
              {entries.length > 0 && <span className="calendar-day-count" aria-hidden="true">{entries.length}</span>}
            </button>
          })}
        </div>
      </div>
      <aside className="calendar-agenda" aria-label="Selected date applications">
        <p className="view-eyebrow">Selected day</p>
        <h4>{selectedDate ? dayFormat.format(selectedDate) : 'Select a date'}</h4>
        {selectedRows.length ? <ul>
          {selectedRows.map((job) => <li key={job.id}>
            <div><strong>{job.company || 'Untitled company'}</strong><span>{job.role || 'Untitled role'}</span></div>
            <span className={'status-badge status-' + (job.status || '').toLowerCase()}>{job.status}</span>
            <button type="button" className="ghost" onClick={() => onOpen(job.id)}>View application</button>
          </li>)}
        </ul> : <p className="calendar-empty">No applications on this date with the current filters.</p>}
      </aside>
    </section>
  )
}
