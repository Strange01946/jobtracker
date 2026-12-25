import test from 'node:test'
import assert from 'node:assert/strict'
import { addTags, getTags, getTagOptions } from '../src/applicationTags.js'
import { visibleJobs } from '../src/jobFilters.js'

test('custom tags are trimmed, deduplicated and bounded', () => {
  assert.deepEqual(addTags(['Remote'], ' remote, Referral, Priority '), ['Remote', 'Referral', 'Priority'])
  assert.throws(() => addTags([], 'x'.repeat(25)))
  assert.throws(() => addTags(Array.from({ length: 8 }, (_, i) => `Tag ${i}`), 'Extra'))
  assert.deepEqual(getTags({ tags: null }), [])
})

test('archive and tag filters use saved values', () => {
  const jobs = [{ id: '1', tags: ['Remote'] }, { id: '2', tags: ['Referral'], archived: true }]
  const saved = Object.fromEntries(jobs.map((job) => [job.id, job]))
  const edited = [{ ...jobs[0], tags: ['Office'] }, jobs[1]]
  assert.deepEqual(visibleJobs(edited, saved, 'remote', 'All', 'newest', { tag: 'remote' }).map((job) => job.id), ['1'])
  assert.deepEqual(visibleJobs(jobs, saved, '', 'All', 'newest', { archive: 'archived' }).map((job) => job.id), ['2'])
  assert.equal(visibleJobs(jobs, saved, '', 'All', 'newest', { archive: 'all' }).length, 2)
})


test('tag options remain available across active and archived views', () => {
  const jobs = [
    { id: 'active', tags: [] },
    { id: 'archived', archived: true, tags: ['Referral', 'Remote'] },
    { id: 'other', tags: ['remote'] },
  ]
  const saved = Object.fromEntries(jobs.map((job) => [job.id, job]))
  const edited = [{ ...jobs[0], tags: ['Unsaved'] }, ...jobs.slice(1)]
  assert.deepEqual(getTagOptions(edited, saved), ['Referral', 'Remote'])
  assert.deepEqual(getTagOptions([jobs[0]], saved), [])
  assert.deepEqual(visibleJobs(jobs, saved, '', 'All', 'newest', { archive: 'archived', tag: 'referral' }).map((job) => job.id), ['archived'])
  assert.deepEqual(visibleJobs(jobs, saved, '', 'All', 'newest', { archive: 'active', tag: 'remote' }).map((job) => job.id), ['other'])
})
