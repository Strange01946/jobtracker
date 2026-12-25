import Landscape from './Landscape'

const quotes = [
  'Every application is a step toward your next opportunity.',
  'Progress grows from showing up, one day at a time.',
  'Keep learning, keep applying, and let each step build momentum.',
  'A small update today can make tomorrow easier.',
  'Your next opportunity starts with the work you put in today.',
]

const quoteIndex = Math.floor(Date.now() / 86400000) % quotes.length

export default function Motivation({ compact = false }) {
  return (
    <aside className={compact ? 'motivation motivation-compact' : 'motivation'}>
      <span className="quote-mark" aria-hidden="true">“</span>
      <div>
        <span className="quote-label">Daily encouragement</span>
        <p>{quotes[quoteIndex]}</p>
      </div>
      {!compact && <Landscape />}
    </aside>
  )
}
