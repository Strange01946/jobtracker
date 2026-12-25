import test from 'node:test'
import assert from 'node:assert/strict'
import { getDisplayName, validateDisplayName } from '../src/displayName.js'

test('Google names are used unless a display name was saved', () => {
  const user = { email: 'alex@example.com', user_metadata: { full_name: 'Alex Sharma', name: 'Alex' } }
  assert.equal(getDisplayName(user), 'Alex Sharma')
  assert.equal(getDisplayName({ ...user, user_metadata: { ...user.user_metadata, display_name: 'Alex S' } }), 'Alex S')
})

test('email accounts have a readable fallback and names are validated', () => {
  assert.equal(getDisplayName({ email: 'aditya.sharma@example.com' }), 'Aditya sharma')
  assert.equal(validateDisplayName('  Aditya  '), 'Aditya')
  assert.throws(() => validateDisplayName('  '))
  assert.throws(() => validateDisplayName('a'.repeat(61)))
})
