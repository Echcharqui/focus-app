import type { Session } from './sessions'

export type StatisticsPeriod = 'day' | 'week' | 'month' | 'year'

type PeriodRange = { start: Date; end: Date }

export function getPeriodRange(now: Date, period: StatisticsPeriod, offset = 0): PeriodRange {
  const year = now.getFullYear()
  const month = now.getMonth()
  const day = now.getDate()

  switch (period) {
    case 'day':
      return { start: new Date(year, month, day + offset), end: new Date(year, month, day + offset + 1) }
    case 'week': {
      const monday = day - (now.getDay() + 6) % 7 + offset * 7
      return { start: new Date(year, month, monday), end: new Date(year, month, monday + 7) }
    }
    case 'month':
      return { start: new Date(year, month + offset, 1), end: new Date(year, month + offset + 1, 1) }
    case 'year':
      return { start: new Date(year + offset, 0, 1), end: new Date(year + offset + 1, 0, 1) }
  }
}

export function getTagDistribution(history: readonly Session[], range: PeriodRange) {
  const { totalMs, groups } = getFocusStatistics(history, range)
  return { totalMs, groups }
}

export function getFocusBucketIndex(date: Date, period: StatisticsPeriod): number {
  switch (period) {
    case 'day': return Math.floor(date.getHours() / 6)
    case 'week': return (date.getDay() + 6) % 7
    case 'month': return Math.floor((date.getDate() - 1) / 7)
    case 'year': return date.getMonth()
  }
}

export function getFocusStatistics(history: readonly Session[], range: PeriodRange, period?: StatisticsPeriod) {
  const start = range.start.getTime()
  const end = range.end.getTime()
  const lastDay = new Date(end - 1).getDate()
  const bucketCounts = { day: 4, week: 7, month: Math.ceil(lastDay / 7), year: 12 }
  const buckets = Array<number>(period ? bucketCounts[period] : 0).fill(0)
  const totals = new Map<string | undefined, number>()
  let totalMs = 0
  let count = 0

  for (const session of history) {
    if (session.outcome !== 'completed' || session.endedAt < start || session.endedAt >= end) continue
    const durationMs = session.endedAt - session.startedAt
    if (durationMs <= 0) continue
    totals.set(session.tag, (totals.get(session.tag) ?? 0) + durationMs)
    totalMs += durationMs
    count++
    if (period) buckets[getFocusBucketIndex(new Date(session.endedAt), period)] += durationMs
  }

  const groups = Array.from(totals, ([tag, durationMs]) => ({
    tag,
    durationMs,
    share: durationMs / totalMs,
  })).sort((a, b) => b.durationMs - a.durationMs)

  return { totalMs, groups, count, buckets }
}
