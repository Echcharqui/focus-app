export type SessionMode = 'timer' | 'stopwatch'

export const stopwatchMinimumMs = 10 * 60_000
const stopwatchLimitMs = 120 * 60_000

export type ActiveSession = {
  startedAt: number
  deadline: number
  mode?: SessionMode
  tag?: string
}

export type Session = ActiveSession & {
  endedAt: number
  outcome: 'completed' | 'given-up'
}

export type SessionState = {
  active: ActiveSession | null
  history: Session[]
  tags?: string[]
}

export const emptyState: SessionState = { active: null, history: [] }

export function startSession(
  state: SessionState,
  minutes: number,
  now: number,
  tag?: string,
  mode: SessionMode = 'timer',
): SessionState {
  if (state.active) return state
  const duration = mode === 'stopwatch' ? stopwatchLimitMs : minutes * 60_000
  return {
    ...state,
    active: {
      startedAt: now,
      deadline: now + duration,
      mode,
      ...(tag ? { tag } : {}),
    },
  }
}

export function resolveSession(
  state: SessionState,
  now: number,
  stopRequested = false,
): SessionState {
  const active = state.active
  if (!active || (now < active.deadline && !stopRequested)) return state

  const endedAt = Math.min(active.deadline, Math.max(now, active.startedAt))
  const completed = active.mode === 'stopwatch'
    ? endedAt - active.startedAt >= stopwatchMinimumMs
    : now >= active.deadline
  return {
    ...state,
    active: null,
    history: [
      {
        ...active,
        endedAt,
        outcome: completed ? 'completed' : 'given-up',
      },
      ...state.history,
    ],
  }
}

export function findTag(tags: readonly string[], name: string): string | undefined {
  return tags.find((tag) => tag.toLowerCase() === name.toLowerCase())
}

export function renameSessionTag(
  state: SessionState,
  from: string,
  name: string,
): SessionState | null {
  const to = name.trim()
  const tags = state.tags ?? []
  const matching = findTag(tags, to)
  if (!to || !tags.includes(from) || (matching !== undefined && matching !== from)) return null
  if (from === to) return state

  return {
    ...state,
    tags: tags.map((tag) => tag === from ? to : tag),
    active: state.active?.tag === from ? { ...state.active, tag: to } : state.active,
    history: state.history.map((session) => session.tag === from ? { ...session, tag: to } : session),
  }
}

export function isSameSession(first: Session, second: Session): boolean {
  return first.startedAt === second.startedAt
    && first.deadline === second.deadline
    && first.endedAt === second.endedAt
}

export function setActiveSessionTag(
  state: SessionState,
  tag: string | undefined,
): SessionState | null {
  const active = state.active
  if (!active || (tag !== undefined && !state.tags?.includes(tag))) return null
  if (active.tag === tag) return state

  return { ...state, active: { ...active, tag } }
}

export function setSessionTag(
  state: SessionState,
  target: Session,
  tag: string | undefined,
): SessionState | null {
  const index = state.history.findIndex((session) => isSameSession(session, target))
  if (index < 0 || (tag !== undefined && !state.tags?.includes(tag))) return null
  const session = state.history[index]
  if (session.tag === tag) return state

  const history = [...state.history]
  history[index] = { ...session, tag }
  return { ...state, history }
}

export function formatTime(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return [Math.floor(seconds / 60), seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}
