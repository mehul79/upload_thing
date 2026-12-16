import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseExpiry } from './expiry.ts'

test('parseExpiry', () => {
  assert.equal(parseExpiry('never', 0), null)
  assert.equal(parseExpiry('3', 1000), 181_000)
  assert.equal(parseExpiry('43200', 0), 43_200 * 60_000)
  // Invalid input must never be read as "never".
  for (const bad of [undefined, '', '0', '-3', '1.5', 'abc', '43201', '1e3']) {
    assert.equal(parseExpiry(bad, 0), undefined)
  }
})
