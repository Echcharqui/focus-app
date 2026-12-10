import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, AppState, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { Garden } from './src/Garden'
import { Statistics } from './src/Statistics'
import { TagPicker } from './src/TagPicker'
import {
  cancelReminder, reminderId, restoreReminders, scheduleReminder, subscribeToReminderTaps,
} from './src/reminders'
import { readSessions, saveSessions } from './src/storage'
import {
  findTag, formatTime, isSameSession, renameSessionTag, resolveSession, setActiveSessionTag, setSessionTag,
  startSession, stopwatchMinimumMs,
} from './src/sessions'
import type { Session, SessionMode, SessionState } from './src/sessions'

const durations = [1, 15, 25, 45]
const maxTimerMinutes = 120

function parseTimerMinutes(input: string): number | undefined {
  const value = input.trim()
  if (!/^\d+$/.test(value)) return undefined

  const minutes = Number(value)
  return minutes >= 1 && minutes <= maxTimerMinutes ? minutes : undefined
}
const tabs = [
  { id: 'focus', label: 'Focus' },
  { id: 'garden', label: 'Garden' },
  { id: 'history', label: 'History' },
  { id: 'statistics', label: 'Statistics' },
] as const
const plantArt = {
  growing: require('./assets/plants/growing.png'),
  completed: require('./assets/plants/completed.png'),
  'given-up': require('./assets/plants/withered.png'),
}

export default function App() {
  return (
    <SafeAreaProvider>
      <FocusApp />
    </SafeAreaProvider>
  )
}

function FocusApp() {
  const [state, setState] = useState<SessionState | null>(null)
  const [durationInput, setDurationInput] = useState('25')
  const minutes = parseTimerMinutes(durationInput)
  const [mode, setMode] = useState<SessionMode>('timer')
  const [selectedTag, setSelectedTag] = useState<string>()
  const [choosingTag, setChoosingTag] = useState(false)
  const [screen, setScreen] = useState<(typeof tabs)[number]['id']>('focus')
  const [result, setResult] = useState<Session | null>(null)
  const [editingSession, setEditingSession] = useState<Session | null>(null)
  const [choosingActiveTag, setChoosingActiveTag] = useState(false)
  const [tappedReminder, setTappedReminder] = useState<string | null>(null)
  const [now, setNow] = useState(Date.now)
  const [error, setError] = useState('')
  const current = useRef<SessionState | null>(null)
  const writing = useRef(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setError('')
    try {
      const saved = await readSessions()
      const restored = resolveSession(saved, Date.now())
      if (restored !== saved) {
        await saveSessions(restored)
        setResult(restored.history[0])
      }
      await restoreReminders(restored).catch(reportReminderError)
      current.current = restored
      setNow(Date.now())
      setState(restored)
    } catch {
      setError('Could not load your sessions.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => subscribeToReminderTaps(setTappedReminder), [])

  useEffect(() => {
    if (!tappedReminder || !state) return
    setTappedReminder(null)
    setScreen('focus')
    if (state.active) return
    const session = state.history.find((entry) =>
      entry.outcome === 'completed' && reminderId(entry) === tappedReminder,
    )
    if (session) setResult(session)
  }, [tappedReminder, state])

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
      setNow(Date.now())
      setState(next)
      if (previous.active && !next.active) {
        const finished = next.history[0]
        setChoosingActiveTag(false)
        setResult(finished)
        setScreen('focus')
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
  }, [])

  const active = state?.active ?? null
  const tick = useCallback(() => {
    const time = Date.now()
    setNow(time)
    const session = current.current?.active
    if (!error && session && time >= session.deadline) {
      void change((previous) => resolveSession(previous, time))
    }
  }, [change, error])

  useEffect(() => {
    if (!active) return

    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') tick()
    })
    const timer = setInterval(tick, 250)
    tick()
    return () => {
      clearInterval(timer)
      subscription.remove()
    }
  }, [active, tick])

  function selectTag(tag: string | undefined) {
    setSelectedTag(tag)
    setChoosingTag(false)
  }

  async function createTag(name: string): Promise<boolean> {
    const tag = name.trim()
    if (!tag || !current.current || writing.current) return false

    const tags = current.current.tags ?? []
    const existing = findTag(tags, tag)
    if (existing) {
      selectTag(existing)
      return true
    }

    const saved = await change((previous) => ({ ...previous, tags: [...tags, tag] }))
    if (saved) selectTag(tag)
    return saved
  }

  async function renameTag(from: string, name: string): Promise<boolean> {
    if (!current.current || writing.current) return false
    const next = renameSessionTag(current.current, from, name)
    if (!next || !await change(() => next)) return false

    setSelectedTag((selected) => selected === from ? name.trim() : selected)
    return true
  }

  async function saveSessionTag(session: Session, tag: string | undefined): Promise<boolean> {
    if (!current.current || writing.current) return false
    const updated = setSessionTag(current.current, session, tag)
    if (!updated || !await change(() => updated)) return false

    setResult((previous) => previous && isSameSession(previous, session)
      ? { ...previous, tag }
      : previous)
    return true
  }

  async function saveResultTag(tag: string | undefined): Promise<boolean> {
    if (!editingSession || !await saveSessionTag(editingSession, tag)) return false
    setEditingSession(null)
    return true
  }

  async function saveActiveTag(tag: string | undefined): Promise<boolean> {
    const previous = current.current
    if (!active || previous?.active !== active || writing.current) return false

    const updated = setActiveSessionTag(previous, tag)
    if (!updated || !await change(() => updated)) return false
    setChoosingActiveTag(false)
    return true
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

  function startFocus() {
    if (mode === 'timer' && minutes === undefined) return
    Keyboard.dismiss()
    void change((previous) => startSession(previous, minutes ?? 0, Date.now(), selectedTag, mode))
  }

  const progress = active
    ? Math.min(1, Math.max(0, (now - active.startedAt) / (active.deadline - active.startedAt)))
    : 0
  const stopwatch = active ? active.mode === 'stopwatch' : mode === 'stopwatch'
  const elapsed = active ? Math.min(now, active.deadline) - active.startedAt : 0
  const clock = stopwatch
    ? formatTime(Math.floor(elapsed / 1000) * 1000)
    : active
      ? formatTime(active.deadline - now)
      : minutes === undefined ? '—:—' : formatTime(minutes * 60_000)

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <View style={styles.tabs}>
        {tabs.map(({ id, label }) => (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: screen === id }}
            onPress={() => setScreen(id)}
            style={[styles.tab, screen === id && styles.selectedTab]}
          >
            <Text style={[styles.tabLabel, screen === id && styles.accent]}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {!state ? (
          error ? <Action title="Retry" onPress={() => void load()} /> : (
            <Text style={styles.muted}>Loading sessions…</Text>
          )
        ) : screen === 'garden' ? (
          <Garden
            history={state.history}
            plant={plantArt.completed}
            tags={state.tags ?? []}
            busy={busy}
            onSaveTag={saveSessionTag}
          />
        ) : screen === 'statistics' ? (
          <Statistics history={state.history} />
        ) : screen === 'history' ? (
          <>
            <Text accessibilityRole="header" style={styles.heading}>Session history</Text>
            {state.history.length === 0 && <Text style={styles.muted}>Your sessions will appear here.</Text>}
            {state.history.map((session, index) => (
              <View key={`${session.startedAt}-${index}`} style={styles.historyItem}>
                <Image source={plantArt[session.outcome]} style={styles.historyPlant} resizeMode="contain" accessible={false} />
                <View style={styles.historyText}>
                  <Text style={styles.label}>
                    {session.outcome === 'completed' ? 'Completed' : 'Given up'}
                  </Text>
                  <Text style={styles.muted}>{formatTime(session.endedAt - session.startedAt)} focused</Text>
                  <Text style={styles.muted}>{new Date(session.startedAt).toLocaleString()}</Text>
                </View>
              </View>
            ))}
          </>
        ) : result ? (
          <>
            <View style={styles.resultCard}>
              <Image source={plantArt[result.outcome]} style={styles.resultPlant} resizeMode="contain" accessible={false} />
              <Text accessibilityRole="header" style={styles.heading}>
                {result.outcome === 'completed' ? 'Session complete' : 'Session ended early'}
              </Text>
              <Text style={styles.muted}>
                {formatTime(result.endedAt - result.startedAt)} focused
              </Text>
            </View>
            <Action
              title={result.tag ? `Tag: ${result.tag}` : 'Choose tag'}
              onPress={() => setEditingSession(result)}
              disabled={busy}
              secondary
            />
            <Action title="New session" onPress={() => setResult(null)} />
            <Action title="View history" secondary onPress={() => {
              setResult(null)
              setScreen('history')
            }} />
          </>
        ) : (
          <>
            <Text accessibilityRole="header" style={styles.heading}>
              {active ? (stopwatch ? 'Focus stopwatch' : 'Focus session') : 'Set a focus session'}
            </Text>
            {!active && (
              <View style={styles.modes}>
                {(['timer', 'stopwatch'] as const).map((option) => (
                  <Pressable
                    key={option}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: mode === option }}
                    style={[styles.tab, mode === option && styles.selectedTab]}
                    onPress={() => setMode(option)}
                  >
                    <Text style={[styles.label, mode === option && styles.accent]}>
                      {option === 'timer' ? 'Timer' : 'Stopwatch'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
            <View style={styles.clock}>
              {active && (
                <Image source={plantArt.growing} style={styles.timerPlant} resizeMode="contain" accessible={false} />
              )}
              <Text style={[styles.countdown, active && styles.accent]}>{clock}</Text>
              {active && !stopwatch && (
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
                </View>
              )}
            </View>
            {active ? (
              error && now >= active.deadline ? (
                <Action title="Retry saving" onPress={() => void change(
                  (previous) => resolveSession(previous, Date.now()),
                )} disabled={busy} />
              ) : (
                <>
                  <Action
                    title={active.tag ? `Tag: ${active.tag}` : 'Choose tag'}
                    onPress={() => setChoosingActiveTag(true)}
                    disabled={busy}
                    secondary
                  />
                  <Action title={stopwatch ? 'Stop focus' : 'Give up'} onPress={stopFocus} disabled={busy} secondary />
                </>
              )
            ) : (
              <>
                {stopwatch ? (
                  <Text style={styles.muted}>Focus for at least 10 minutes to grow your plant. The stopwatch stops at 120 minutes.</Text>
                ) : (
                  <View style={styles.durationSettings}>
                    <View style={styles.durationField}>
                      <Text style={styles.label}>Minutes</Text>
                      <TextInput
                        accessibilityLabel="Timer duration in minutes"
                        keyboardType="number-pad"
                        value={durationInput}
                        onChangeText={setDurationInput}
                        returnKeyType="done"
                        selectTextOnFocus
                        style={styles.durationInput}
                      />
                    </View>
                    <Text style={minutes === undefined ? styles.error : styles.muted}>
                      {minutes === undefined ? 'Enter a whole number from 1 to 120.' : '1 to 120 minutes'}
                    </Text>
                    <View style={styles.durations}>
                      {durations.map((duration) => (
                        <Pressable
                          key={duration}
                          accessibilityRole="button"
                          accessibilityState={{ selected: minutes === duration }}
                          style={[styles.duration, minutes === duration && styles.selectedTab]}
                          onPress={() => setDurationInput(String(duration))}
                        >
                          <Text style={[styles.label, minutes === duration && styles.accent]}>{duration} min</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}
                <Action
                  title={selectedTag ? `Tag: ${selectedTag}` : 'Choose tag'}
                  onPress={() => setChoosingTag(true)}
                  disabled={busy}
                  secondary
                />
                {choosingTag && (
                  <TagPicker
                    tags={state.tags ?? []}
                    selected={selectedTag}
                    busy={busy}
                    onSelect={selectTag}
                    onCreate={createTag}
                    onRename={renameTag}
                    onClose={() => setChoosingTag(false)}
                  />
                )}
                <Action
                  title="Start focus"
                  disabled={busy || (mode === 'timer' && minutes === undefined)}
                  onPress={startFocus}
                />
              </>
            )}
          </>
        )}
      </ScrollView>
      {choosingActiveTag && active && state && (
        <TagPicker
          tags={state.tags ?? []}
          selected={active.tag}
          busy={busy}
          onSelect={saveActiveTag}
          onClose={() => setChoosingActiveTag(false)}
        />
      )}
      {editingSession && state && (
        <TagPicker
          tags={state.tags ?? []}
          selected={editingSession.tag}
          busy={busy}
          onSelect={saveResultTag}
          onClose={() => setEditingSession(null)}
        />
      )}
    </SafeAreaView>
  )
}

function reportReminderError(error: unknown) {
  console.warn('Could not update the focus session reminder.', error)
}

function Action({ title, onPress, disabled, secondary }: {
  title: string
  onPress: () => void
  disabled?: boolean
  secondary?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.action, secondary && styles.secondary, disabled && styles.disabled]}
    >
      <Text style={secondary ? styles.label : styles.actionText}>{title}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0B100D' },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 12 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 3, borderRadius: 10 },
  tabLabel: { color: '#F4F8F4', textAlign: 'center', fontSize: 14, fontWeight: '600' },
  selectedTab: { backgroundColor: '#203528' },
  body: { padding: 20, paddingTop: 28, gap: 20 },
  heading: { color: '#F4F8F4', fontSize: 26, fontWeight: '700' },
  label: { color: '#F4F8F4', fontSize: 16, fontWeight: '600' },
  accent: { color: '#91EDA7' },
  muted: { color: '#BBC9BF', fontSize: 15 },
  error: { color: '#FFB3AE', fontSize: 15 },
  clock: {
    alignItems: 'center', borderRadius: 24, paddingVertical: 24, paddingHorizontal: 24,
    backgroundColor: '#151F19', borderWidth: 1, borderColor: '#2D4233', gap: 14,
  },
  timerPlant: { width: '68%', maxWidth: 170, height: 170 },
  resultPlant: { width: '85%', maxWidth: 235, height: 235 },
  resultCard: {
    alignItems: 'center', padding: 24, gap: 8, borderRadius: 24, backgroundColor: '#151F19',
    borderWidth: 1, borderColor: '#2D4233',
  },
  countdown: { color: '#F4F8F4', fontSize: 58, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { width: '100%', height: 8, borderRadius: 4, backgroundColor: '#304436', overflow: 'hidden' },
  fill: { height: 8, backgroundColor: '#91EDA7' },
  modes: { flexDirection: 'row', gap: 8 },
  durationSettings: { gap: 10 },
  durationField: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  durationInput: {
    width: 100, minHeight: 44, textAlign: 'center', color: '#F4F8F4', fontSize: 17,
    backgroundColor: '#151F19', borderWidth: 1, borderColor: '#42634C', borderRadius: 10,
  },
  durations: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  duration: { paddingHorizontal: 12, paddingVertical: 12, borderRadius: 10, backgroundColor: '#151F19' },
  action: { alignItems: 'center', padding: 16, borderRadius: 12, backgroundColor: '#91EDA7' },
  secondary: { backgroundColor: '#26332A' },
  disabled: { opacity: 0.55 },
  actionText: { color: '#0B100D', fontSize: 16, fontWeight: '700' },
  historyItem: {
    flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12, borderRadius: 14,
    backgroundColor: '#151F19',
  },
  historyPlant: { width: 64, height: 64 },
  historyText: { flex: 1, gap: 4 },
})
