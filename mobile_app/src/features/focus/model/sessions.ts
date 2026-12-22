import type { TagColor, TagColorSetting } from './tagColors'

export type DeepFocusSettings = { enabled: boolean; blockedApps: string[] }

export type SessionMode = 'timer' | 'stopwatch'

export const stopwatchMinimumMs = 10 * 60_000
export const stopwatchLimitMs = 120 * 60_000

export type ActiveSession = {
  startedAt: number
  deadline: number
  mode?: SessionMode
  deepFocusBlockedApps?: string[]
  tag?: string
}

export type Session = Omit<ActiveSession, 'deepFocusBlockedApps'> & {
  endedAt: number
  note?: string
  outcome: 'completed' | 'given-up'
}

export type SessionState = {
  active: ActiveSession | null
  history: Session[]
  tags?: string[]
  deepFocus?: DeepFocusSettings
  tagColors?: TagColorSetting[]
}

export const emptyState: SessionState = { active: null, history: [] }

export function startSession(
  state: SessionState,
  minutes: number,
  now: number,
  tag?: string,
  mode: SessionMode = 'timer',
  useDeepFocus = false,
): SessionState {
  if (state.active) return state
  const duration = mode === 'stopwatch' ? stopwatchLimitMs : minutes * 60_000
  const blockedApps = useDeepFocus && state.deepFocus?.enabled ? state.deepFocus.blockedApps : []
  return {
    ...state,
    active: {
      startedAt: now,
      deadline: now + duration,
      mode,
      ...(blockedApps.length > 0 ? { deepFocusBlockedApps: [...blockedApps] } : {}),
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
  const { deepFocusBlockedApps: _blockedApps, ...session } = active
  return {
    ...state,
    active: null,
    history: [
      {
        ...session,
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
  color?: TagColor,
): SessionState | null {
  const to = name.trim()
  const tags = state.tags ?? []
  const matching = findTag(tags, to)
  if (!to || !tags.includes(from) || (matching !== undefined && matching !== from)) return null
  const settings = state.tagColors ?? []
  const previousColor = settings.find((item) => item.tag === from)?.color
  if (from === to && (color === undefined || color === previousColor)) return state

  const nextColor = color ?? previousColor
  const tagColors = nextColor === undefined ? settings : [
    ...settings.filter((item) => item.tag !== from),
    { tag: to, color: nextColor },
  ]
  if (from === to) return { ...state, tagColors }

  return {
    ...state,
    tagColors,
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
  if (tag !== undefined && !state.tags?.includes(tag)) return null
  return updateSession(state, target, (session) => session.tag === tag ? session : { ...session, tag })
}

export function setSessionNote(state: SessionState, target: Session, text: string): SessionState | null {
  const note = text.trim() || undefined
  return updateSession(state, target, (session) => session.note === note ? session : { ...session, note })
}

function updateSession(
  state: SessionState,
  target: Session,
  update: (session: Session) => Session,
): SessionState | null {
  const index = state.history.findIndex((session) => isSameSession(session, target))
  if (index < 0) return null
  const session = state.history[index]
  const updated = update(session)
  if (updated === session) return state

  const history = [...state.history]
  history[index] = updated
  return { ...state, history }
}

export function formatTime(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return [Math.floor(seconds / 60), seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}
