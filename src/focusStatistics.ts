import type { Session } from './sessions'

export function getTagDistribution(history: readonly Session[]) {
  const totals = new Map<string | undefined, number>()
  let totalMs = 0

  for (const session of history) {
    if (session.outcome !== 'completed') continue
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
