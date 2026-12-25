import test from 'node:test'
import assert from 'node:assert/strict'
import { applicationSummary } from '../src/applicationMetrics.js'

test('summary uses saved statuses and dates, including archived applications', () => {
  const jobs = [
    { id: 'a', status: 'Rejected', applyDate: '2027-01-10' },
    { id: 'b', status: 'Offer', applyDate: '2026-12-01', archived: true },
    { id: 'c', status: 'Rejected', applyDate: '2027-01-31' },
    { id: 'd', status: 'Screening', applyDate: 'invalid' },
  ]
  const saved = { a: { ...jobs[0], status: 'Applied', applyDate: '2026-12-15' } }
  const result = applicationSummary(jobs, saved, new Date(2027, 0, 15, 12))
  assert.deepEqual([result.total, result.applied, result.offers, result.rejected], [4, 1, 1, 1])
  assert.equal(result.current, 1)
  assert.equal(result.previous, 2)
  assert.equal(result.change, -50)
  assert.equal(result.months[3].key, '2026-12')
  assert.equal(result.months[4].key, '2027-01')
})

test('monthly comparison handles an empty previous month', () => {
  const result = applicationSummary([{ id: 'a', applyDate: '2026-12-23', status: 'Applied' }], {}, new Date(2026, 11, 24, 12))
  assert.equal(result.current, 1)
  assert.equal(result.previous, 0)
  assert.equal(result.change, null)
  assert.equal(applicationSummary([], {}, new Date(2026, 11, 24)).total, 0)
})
