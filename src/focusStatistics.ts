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
  const start = range.start.getTime()
  const end = range.end.getTime()
  const totals = new Map<string | undefined, number>()
  let totalMs = 0

  for (const session of history) {
    if (session.outcome !== 'completed' || session.endedAt < start || session.endedAt >= end) continue
    const durationMs = session.endedAt - session.startedAt
    if (durationMs <= 0) continue
    totals.set(session.tag, (totals.get(session.tag) ?? 0) + durationMs)
    totalMs += durationMs
  }

  const groups = Array.from(totals, ([tag, durationMs]) => ({
    tag,
    durationMs,
    share: durationMs / totalMs,
  })).sort((a, b) => b.durationMs - a.durationMs)

  return { totalMs, groups }
}
