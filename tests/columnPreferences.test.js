import test from 'node:test'
import assert from 'node:assert/strict'
import { APPLICATION_COLUMNS, normalizeHiddenColumns } from '../src/columnPreferences.js'

test('column preferences ignore unknown, duplicate and required columns', () => {
  assert.deepEqual(normalizeHiddenColumns(['notes', 'company', 'notes', 'missing', 'actions', 'role']), ['role', 'notes'])
  assert.deepEqual(normalizeHiddenColumns(null), [])
  assert.equal(APPLICATION_COLUMNS.filter((column) => column.required).length, 2)
})
