import assert from 'node:assert/strict'
import test from 'node:test'
import { isAnalysisExpired } from '../src/analysisCache.js'

const report = { analyzedAt: '2027-01-10T12:00:00.000Z' }

test('analysis can be reused until 30 days after it was saved', () => {
  assert.equal(isAnalysisExpired(report, Date.parse('2027-02-09T11:59:59.999Z')), false)
  assert.equal(isAnalysisExpired(report, Date.parse('2027-02-09T12:00:00.000Z')), true)
  assert.equal(isAnalysisExpired(report, Date.parse('2027-02-10T12:00:00.000Z')), true)
})

test('analysis with no usable save timestamp expires', () => {
  assert.equal(isAnalysisExpired({}), true)
  assert.equal(isAnalysisExpired({ analyzedAt: 'invalid timestamp' }), true)
})
