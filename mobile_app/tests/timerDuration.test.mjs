import assert from 'node:assert/strict'
import { test } from 'node:test'
import { maxTimerMinutes, parseTimerMinutes } from '../src/features/focus/model/timerDuration.ts'

test('timer input accepts trimmed whole minutes within the supported range', () => {
  assert.equal(parseTimerMinutes('1'), 1)
  assert.equal(parseTimerMinutes(' 025 '), 25)
  assert.equal(parseTimerMinutes(String(maxTimerMinutes)), maxTimerMinutes)
})

test('timer input rejects empty, fractional, and out-of-range values', () => {
  for (const invalid of ['', ' ', '0', '-1', '3.5', '10m', '1e2', String(maxTimerMinutes + 1)]) {
    assert.equal(parseTimerMinutes(invalid), undefined, invalid)
  }
})
