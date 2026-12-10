export type ActiveSession = {
  startedAt: number
  deadline: number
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
): SessionState {
  if (state.active) return state
  return {
    ...state,
    active: {
      startedAt: now,
      deadline: now + minutes * 60_000,
      ...(tag ? { tag } : {}),
    },
  }
}

export function resolveSession(
  state: SessionState,
  now: number,
  giveUp = false,
): SessionState {
  const active = state.active
  if (!active || (now < active.deadline && !giveUp)) return state

  const completed = now >= active.deadline
  return {
    ...state,
    active: null,
    history: [
      {
        ...active,
        endedAt: completed ? active.deadline : Math.max(now, active.startedAt),
        outcome: completed ? 'completed' : 'given-up',
      },
      ...state.history,
    ],
  }
}

export function formatTime(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return [Math.floor(seconds / 60), seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}
