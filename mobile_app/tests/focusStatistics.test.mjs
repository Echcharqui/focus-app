import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getFocusStatistics, getPeriodRange, getTagDistribution } from '../src/features/focus/model/focusStatistics.ts'

test('weekly views start on Monday and previous weeks cross month boundaries', () => {
  const sunday = new Date(2026, 0, 4, 12)
  assert.deepEqual(getPeriodRange(sunday, 'week'), {
    start: new Date(2025, 11, 29),
    end: new Date(2026, 0, 5),
  })
  assert.deepEqual(getPeriodRange(sunday, 'week', -1), {
    start: new Date(2025, 11, 22),
    end: new Date(2025, 11, 29),
  })
})

test('monthly views advance to the correct calendar month', () => {
  assert.deepEqual(getPeriodRange(new Date(2026, 11, 31, 12), 'month', 1), {
    start: new Date(2027, 0, 1),
    end: new Date(2027, 1, 1),
  })
})

test('statistics include only completed sessions ending inside the range', () => {
  const range = { start: new Date(1_000), end: new Date(2_000) }
  const completed = (endedAt, duration, tag) => ({
    startedAt: endedAt - duration, endedAt, deadline: endedAt, outcome: 'completed', tag,
  })
  const history = [
    completed(1_000, 100, 'Study'),
    completed(1_200, 200, 'Study'),
    completed(1_500, 100),
    completed(999, 200, 'Work'),
    completed(2_000, 200, 'Work'),
    completed(1_500, 0, 'Work'),
    { ...completed(1_600, 100, 'Work'), outcome: 'given-up' },
  ]
  assert.deepEqual(getTagDistribution(history, range), {
    totalMs: 400,
    groups: [
      { tag: 'Study', durationMs: 300, share: 0.75 },
      { tag: undefined, durationMs: 100, share: 0.25 },
    ],
  })
  assert.deepEqual(getTagDistribution([], range), { totalMs: 0, groups: [] })
})

test('chart buckets use local end times across day, week, month, and year', () => {
  const now = new Date(2024, 1, 29, 18)
  const history = [
    new Date(2024, 0, 31, 12),
    new Date(2024, 1, 28, 23),
    new Date(2024, 1, 29, 0),
    new Date(2024, 1, 29, 6),
    new Date(2024, 1, 29, 12),
    new Date(2024, 1, 29, 18),
    new Date(2024, 2, 1, 0),
  ].map((date) => {
    const endedAt = date.getTime()
    return { startedAt: endedAt - 60_000, endedAt, deadline: endedAt, outcome: 'completed' }
  })
  const stats = (period) => getFocusStatistics(history, getPeriodRange(now, period), period)
  assert.deepEqual(stats('day').buckets, [60_000, 60_000, 60_000, 60_000])
  assert.equal(stats('day').count, 4)
  assert.deepEqual(stats('week').buckets, [0, 0, 60_000, 240_000, 60_000, 0, 0])
  assert.deepEqual(stats('month').buckets, [0, 0, 0, 60_000, 240_000])
  assert.deepEqual(stats('year').buckets, [60_000, 300_000, 60_000, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  const emptyFebruary = getPeriodRange(new Date(2025, 1, 1), 'month')
  assert.deepEqual(getFocusStatistics(history, emptyFebruary, 'month').buckets, [0, 0, 0, 0])
})
