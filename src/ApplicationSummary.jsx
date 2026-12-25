import { useEffect, useState } from 'react'
import { applicationSummary } from './applicationMetrics'

const cards = [
  { key: 'total', label: 'Total applications', icon: 'total' },
  { key: 'applied', label: 'Applied', icon: 'applied' },
  { key: 'offers', label: 'Offers', icon: 'offers' },
  { key: 'rejected', label: 'Rejected', icon: 'rejected' },
]

function SummaryIcon({ name }) {
  const paths = {
    total: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18m-11 0v2h4v-2" /></>,
    applied: <><path d="m21 3-7 18-4-8-8-4 19-6ZM10 13 21 3" /></>,
    offers: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
    rejected: <><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6m0-6-6 6" /></>,
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

export default function ApplicationSummary({ jobs, saved }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    const delay = Math.min(nextMonth.getTime() - Date.now() + 100, 2147483647)
    const timer = window.setTimeout(() => setNow(new Date()), Math.max(100, delay))
    return () => window.clearTimeout(timer)
  }, [now])
  const summary = applicationSummary(jobs, saved, now)
  const max = Math.max(1, ...summary.months.map((month) => month.count))
  const change = summary.change
  const comparison = change === null
    ? (summary.current ? 'New this month' : '0%')
    : (change > 0 ? '+' : '') + change + '%'
  const trendClass = change === null || change > 0 ? 'trend-up' : change < 0 ? 'trend-down' : 'trend-neutral'
  const trendPath = trendClass === 'trend-up'
    ? 'M12 19V5m-7 7 7-7 7 7'
    : trendClass === 'trend-down' ? 'M12 5v14m7-7-7 7-7-7' : 'M5 12h14'
  const chartLabel = summary.months.map((month) => month.key + ': ' + month.count).join(', ')
  return <section className="application-summary" aria-label="Application summary">
    {cards.map((card) => <div key={card.key} className={'summary-card summary-' + card.key}>
      <span className="summary-icon"><SummaryIcon name={card.icon} /></span>
      <div className="summary-value"><strong>{summary[card.key]}</strong><span>{card.label}</span></div>
    </div>)}
    <div className="summary-card summary-month">
      <div className="summary-month-chart">
        <div className="summary-bars" role="img" aria-label={'Applications by month, ' + chartLabel}>
          {summary.months.map((month) => <span key={month.key} title={month.key + ': ' + month.count}
            className={month.count ? '' : 'empty-bar'} style={{ height: (month.count ? Math.max(14, month.count / max * 86) : 4) + 'px' }} />)}
        </div>
      </div>
      <div className="summary-value">
        <span className="summary-month-label">This month</span>
        <strong className="summary-month-count">{summary.current}</strong>
        <small className={'summary-trend ' + trendClass}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><path d={trendPath} /></svg>
          {comparison}
        </small>
        <span className="summary-last-month">vs. last month ({summary.previous})</span>
      </div>
    </div>
  </section>
}
