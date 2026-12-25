import test from 'node:test'
import assert from 'node:assert/strict'
import { visibleJobs } from '../src/jobFilters.js'

const jobs = [
  { id: '1', company: 'Zeta', role: 'Engineer', status: 'Applied', description: 'Remote' },
  { id: '2', company: 'Acme', role: 'Designer', status: 'Interview', description: '' },
]
const saved = Object.fromEntries(jobs.map((job) => [job.id, job]))

test('search and status can be combined', () => {
  assert.deepEqual(visibleJobs(jobs, saved, ' engin ', 'Applied', 'newest').map((job) => job.id), ['1'])
  assert.deepEqual(visibleJobs(jobs, saved, 'engin', 'Interview', 'newest'), [])
})

test('unsaved edits stay visible and do not change sort order', () => {
  const edited = [{ ...jobs[0], company: 'Changed', status: 'Offer' }, jobs[1]]
  assert.equal(visibleJobs(edited, saved, 'Zeta', 'Applied', 'company')[0].id, '1')
  assert.deepEqual(visibleJobs(edited, saved, '', 'All', 'company').map((job) => job.id), ['2', '1'])
})

test('oldest reverses the original order without mutating it', () => {
  assert.deepEqual(visibleJobs(jobs, saved, '', 'All', 'oldest').map((job) => job.id), ['2', '1'])
  assert.deepEqual(jobs.map((job) => job.id), ['1', '2'])
})

test('date bounds are inclusive and combine with other filters', () => {
  const dated = [
    { ...jobs[0], applyDate: '2026-12-10' },
    { ...jobs[1], applyDate: '2026-12-20' },
  ]
  const snapshots = Object.fromEntries(dated.map((job) => [job.id, job]))
  assert.deepEqual(visibleJobs(dated, snapshots, '', 'All', 'newest', {
    dateFrom: '2026-12-10', dateTo: '2026-12-20',
  }).map((job) => job.id), ['1', '2'])
  assert.deepEqual(visibleJobs(dated, snapshots, '', 'Interview', 'newest', {
    dateTo: '2026-12-19',
  }), [])
})

test('pinned rows stay first within the selected sort', () => {
  const pinned = [{ ...jobs[0], pinned: true }, jobs[1]]
  const snapshots = Object.fromEntries(pinned.map((job) => [job.id, job]))
  assert.deepEqual(visibleJobs(pinned, snapshots, '', 'All', 'company').map((job) => job.id), ['1', '2'])
})
