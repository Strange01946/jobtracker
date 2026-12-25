import test from 'node:test'
import assert from 'node:assert/strict'
import { FIELD_LIMITS, validateApplicationLimits } from '../src/applicationLimits.js'
import { MAX_TAG_LENGTH, MAX_TAGS } from '../src/applicationTags.js'

test('application fields accept their limits and reject overflow', () => {
  for (const [field, max] of Object.entries(FIELD_LIMITS)) {
    assert.doesNotThrow(() => validateApplicationLimits({ [field]: 'x'.repeat(max) }))
    assert.throws(() => validateApplicationLimits({ [field]: 'x'.repeat(max + 1) }))
    assert.throws(() => validateApplicationLimits({ [field]: {} }))
  }
})

test('tags enforce count and length on saved applications', () => {
  const tags = Array.from({ length: MAX_TAGS }, () => 'x'.repeat(MAX_TAG_LENGTH))
  assert.doesNotThrow(() => validateApplicationLimits({ tags }))
  assert.throws(() => validateApplicationLimits({ tags: [...tags, 'extra'] }))
  assert.throws(() => validateApplicationLimits({ tags: ['x'.repeat(MAX_TAG_LENGTH + 1)] }))
  assert.throws(() => validateApplicationLimits({ tags: [null] }))
  assert.doesNotThrow(() => validateApplicationLimits({}))
})
