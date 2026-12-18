import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, AppState } from 'react-native'
import { reportGuardError, syncDeepFocus } from './services/deepFocus'
import {
  cancelReminder, reminderId, restoreReminders, scheduleReminder, subscribeToReminderTaps,
} from './services/reminders'
import { readSessions, saveSessions } from './services/storage'
import {
  findTag, isSameSession, renameSessionTag, resolveSession, setActiveSessionTag, setSessionNote, setSessionTag,
  startSession, stopwatchMinimumMs,
} from './model/sessions'
import type { DeepFocusSettings, Session, SessionMode, SessionState } from './model/sessions'
import type { TagColor } from './model/tagColors'

export function useSessions(onShowFocus: () => void) {
  const [state, setState] = useState<SessionState | null>(null)
  const [result, setResult] = useState<Session | null>(null)
  const pendingReminder = useRef<string | null>(null)
  const [error, setError] = useState('')
  const current = useRef<SessionState | null>(null)
  const writing = useRef(false)
  const [busy, setBusy] = useState(false)

  const openPendingReminder = useCallback(() => {
    const tappedReminder = pendingReminder.current
    const saved = current.current
    if (!tappedReminder || !saved) return

    pendingReminder.current = null
    onShowFocus()
    if (saved.active) return
    const session = saved.history.find((entry) =>
      entry.outcome === 'completed' && reminderId(entry) === tappedReminder,
    )
    if (session) setResult(session)
  }, [onShowFocus])

  const load = useCallback(() => readSessions().then(async (saved) => {
    const restored = resolveSession(saved, Date.now())
    if (restored !== saved) {
      await saveSessions(restored)
      setResult(restored.history[0])
    }
    await Promise.all([
      restoreReminders(restored).catch(reportReminderError),
      syncDeepFocus(restored.active).catch(reportGuardError),
    ])
    current.current = restored
    setState(restored)
    openPendingReminder()
  }).catch(() => {
    setError('Could not load your sessions.')
  }), [openPendingReminder])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => subscribeToReminderTaps((id) => {
    pendingReminder.current = id
    openPendingReminder()
  }), [openPendingReminder])

  const change = useCallback(async (update: (previous: SessionState) => SessionState) => {
    if (writing.current || !current.current) return false

    const previous = current.current
    const next = update(previous)
    if (next === previous) return true

    writing.current = true
    setBusy(true)
    setError('')
    try {
      await saveSessions(next)
      current.current = next
      setState(next)
      if (Boolean(previous.active) !== Boolean(next.active)) {
        await syncDeepFocus(next.active).catch((error: unknown) => {
          reportGuardError(error)
          if (next.active?.deepFocusBlockedApps) {
            Alert.alert('Deep Focus could not start', 'Your timer is running. End the session and try again.')
          }
        })
      }
      if (previous.active && !next.active) {
        const finished = next.history[0]
        setResult(finished)
        onShowFocus()
        if (finished.endedAt < previous.active.deadline) {
          await cancelReminder(previous.active).catch(reportReminderError)
        }
      } else if (next.active && !previous.active) {
        await scheduleReminder(next.active).catch(reportReminderError)
      }
      return true
    } catch {
      setError('Could not save your session. Try again.')
      return false
    } finally {
      writing.current = false
      setBusy(false)
    }
  }, [onShowFocus])

  const active = state?.active ?? null
  const retryCompletion = useCallback(() => change(
    (previous) => resolveSession(previous, Date.now()),
  ), [change])

  useEffect(() => {
    if (!active || error || busy) return

    const checkDeadline = () => {
      if (Date.now() >= active.deadline) void retryCompletion()
    }
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') checkDeadline()
    })
    const timer = setTimeout(checkDeadline, Math.max(0, active.deadline - Date.now()))
    return () => {
      clearTimeout(timer)
      subscription.remove()
    }
  }, [active, busy, error, retryCompletion])

  async function createTag(name: string, color: TagColor): Promise<string | undefined> {
    const tag = name.trim()
    if (!tag || !current.current || writing.current) return undefined

    const tags = current.current.tags ?? []
    const existing = findTag(tags, tag)
    if (existing) return existing

    const saved = await change((previous) => ({
      ...previous,
      tags: [...tags, tag],
      tagColors: [...(previous.tagColors ?? []), { tag, color }],
    }))
    return saved ? tag : undefined
  }

  async function renameTag(from: string, name: string, color: TagColor): Promise<boolean> {
    if (!current.current || writing.current) return false
    const next = renameSessionTag(current.current, from, name, color)
    return next ? change(() => next) : false
  }

  async function saveSessionDetails(
    session: Session,
    update: (state: SessionState) => SessionState | null,
  ): Promise<boolean> {
    if (!current.current || writing.current) return false
    const updated = update(current.current)
    if (!updated || !await change(() => updated)) return false

    const refreshed = updated.history.find((entry) => isSameSession(entry, session))
    setResult((previous) => previous && refreshed && isSameSession(previous, session) ? refreshed : previous)
    return true
  }

  function saveSessionTag(session: Session, tag: string | undefined): Promise<boolean> {
    return saveSessionDetails(session, (previous) => setSessionTag(previous, session, tag))
  }

  function saveSessionNote(session: Session, note: string): Promise<boolean> {
    return saveSessionDetails(session, (previous) => setSessionNote(previous, session, note))
  }

  async function saveActiveTag(tag: string | undefined): Promise<boolean> {
    const previous = current.current
    if (!active || previous?.active !== active || writing.current) return false

    const updated = setActiveSessionTag(previous, tag)
    return updated ? change(() => updated) : false
  }

  function stopFocus() {
    if (!active) return

    const stop = () => void change((previous) =>
      previous.active === active ? resolveSession(previous, Date.now(), true) : previous,
    )
    const stopwatch = active.mode === 'stopwatch'
    if (stopwatch && Date.now() - active.startedAt >= stopwatchMinimumMs) {
      stop()
      return
    }

    Alert.alert(
      'End this session?',
      stopwatch ? 'Stopping before 10 minutes leaves a withered plant.' : 'Your session will be marked as given up.',
      [
        { text: 'Keep focusing', style: 'cancel' },
        { text: stopwatch ? 'Stop focus' : 'Give up', style: 'destructive', onPress: stop },
      ],
    )
  }

  function beginFocus(minutes: number, tag: string | undefined, mode: SessionMode, useDeepFocus: boolean) {
    return change((previous) => startSession(previous, minutes, Date.now(), tag, mode, useDeepFocus))
  }

  function saveDeepFocus(deepFocus: DeepFocusSettings) {
    return change((previous) => ({ ...previous, deepFocus }))
  }

  function retryLoad() {
    setError('')
    return load()
  }

  return {
    state, active, result, clearResult: () => setResult(null), error, busy, retryLoad, retryCompletion,
    beginFocus, stopFocus, createTag, renameTag, saveActiveTag, saveSessionNote, saveSessionTag, saveDeepFocus,
  }
}

function reportReminderError(error: unknown) {
  console.warn('Could not update the focus session reminder.', error)
}
