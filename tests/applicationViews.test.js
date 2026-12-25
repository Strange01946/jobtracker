import test from 'node:test'
import assert from 'node:assert/strict'
import { bulkUpdate, dateFromKey, dateKey, groupByApplyDate, monthDays } from '../src/applicationViews.js'

test('calendar weeks start on Monday and include leap day', () => {
  const days = monthDays(2024, 1)
  assert.equal(days[0].key, '2024-01-29')
  assert.equal(days.filter((day) => day.inMonth).length, 29)
  assert.ok(days.some((day) => day.key === '2024-02-29' && day.inMonth))
  assert.equal(days.length % 7, 0)
})

test('dates reject invalid input and retain local calendar dates', () => {
  assert.equal(dateFromKey('2025-02-29'), null)
  assert.equal(dateFromKey('not-a-date'), null)
  assert.equal(dateKey(dateFromKey('2026-12-23')), '2026-12-23')
})

test('calendar groups saved dates without moving unsaved edits', () => {
  const rows = [{ id: 'a', applyDate: '2026-12-24' }, { id: 'b', applyDate: 'invalid' }]
  const saved = { a: { id: 'a', applyDate: '2026-12-23' } }
  const groups = groupByApplyDate(rows, saved)
  assert.equal(groups.size, 1)
  assert.equal(groups.get('2026-12-23')[0].id, 'a')
})

test('bulk changes preserve fields and clear pins on archive', () => {
  const job = { id: 'a', status: 'Applied', pinned: true, archived: false, company: 'Example' }
  assert.deepEqual(bulkUpdate(job, 'archive'), { ...job, archived: true, pinned: false })
  assert.equal(bulkUpdate(job, 'status', 'Interview').status, 'Interview')
  assert.equal(bulkUpdate({ ...job, archived: true }, 'restore').archived, false)
  assert.equal(job.pinned, true)
  assert.throws(() => bulkUpdate(job, 'status', 'Unknown'))
})

test('bulk pin and unpin preserve the application', () => {
  const job = { id: 'a', status: 'Applied', pinned: false }
  assert.deepEqual(bulkUpdate(job, 'pin'), { ...job, pinned: true })
  assert.deepEqual(bulkUpdate({ ...job, pinned: true }, 'unpin'), job)
})
