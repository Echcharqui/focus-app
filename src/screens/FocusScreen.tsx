import { useEffect, useState } from 'react'
import { Alert, AppState, Image, Keyboard, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { Action } from '@/components/Action'
import { screenStyles } from '@/components/screenStyles'
import { focusGuard, reportGuardError } from '@/features/focus/services/deepFocus'
import { DeepFocusSettings } from '@/features/focus/components/DeepFocusSettings'
import { plantArt } from '@/features/focus/plantArt'
import { SessionNoteEditor } from '@/features/focus/components/SessionNoteEditor'
import { formatTime } from '@/features/focus/model/sessions'
import type { ActiveSession, DeepFocusSettings as DeepFocusConfig, Session, SessionMode } from '@/features/focus/model/sessions'
import { TagPicker } from '@/features/focus/components/TagPicker'
import type { TagColor, TagColorSetting } from '@/features/focus/model/tagColors'

const durations = [1, 15, 25, 45]
const maxTimerMinutes = 120

function parseTimerMinutes(input: string): number | undefined {
  const value = input.trim()
  if (!/^\d+$/.test(value)) return undefined

  const minutes = Number(value)
  return minutes >= 1 && minutes <= maxTimerMinutes ? minutes : undefined
}

type FocusScreenProps = {
  isFocused: boolean
  active: ActiveSession | null
  result: Session | null
  tags: readonly string[]
  tagColors: readonly TagColorSetting[]
  deepFocus?: DeepFocusConfig
  error: string
  busy: boolean
  clearResult: () => void
  onViewHistory: () => void
  retryCompletion: () => Promise<boolean>
  beginFocus: (minutes: number, tag: string | undefined, mode: SessionMode, useDeepFocus: boolean) => Promise<boolean>
  stopFocus: () => void
  createTag: (name: string, color: TagColor) => Promise<string | undefined>
  renameTag: (from: string, name: string, color: TagColor) => Promise<boolean>
  saveActiveTag: (tag: string | undefined) => Promise<boolean>
  saveSessionNote: (session: Session, note: string) => Promise<boolean>
  saveSessionTag: (session: Session, tag: string | undefined) => Promise<boolean>
  saveDeepFocus: (settings: DeepFocusConfig) => Promise<boolean>
}

export function FocusScreen({
  isFocused, active, result, tags, tagColors, deepFocus, error, busy, clearResult, onViewHistory,
  retryCompletion, beginFocus, stopFocus, createTag, renameTag, saveActiveTag, saveSessionNote, saveSessionTag, saveDeepFocus,
}: FocusScreenProps) {
  const [durationInput, setDurationInput] = useState('25')
  const minutes = parseTimerMinutes(durationInput)
  const [mode, setMode] = useState<SessionMode>('timer')
  const [selectedTag, setSelectedTag] = useState<string>()
  const [choosingTag, setChoosingTag] = useState(false)
  const [editingSession, setEditingSession] = useState<Session | null>(null)
  const [editingNote, setEditingNote] = useState<Session | null>(null)
  const [configuringDeepFocus, setConfiguringDeepFocus] = useState(false)
  const [guardPermission, setGuardPermission] = useState(false)
  const [editingActiveStartedAt, setEditingActiveStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (!isFocused || !active) return

    const updateClock = () => setNow(Date.now())
    updateClock()
    const timer = setInterval(updateClock, 250)
    return () => clearInterval(timer)
  }, [isFocused, active])

  useEffect(() => {
    const guard = focusGuard
    if (!guard) return
    const check = () => {
      void guard.isEnabled().then(setGuardPermission, reportGuardError)
    }
    check()
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') check()
    })
    return () => subscription.remove()
  }, [])

  function selectTag(tag: string | undefined) {
    setSelectedTag(tag)
    setChoosingTag(false)
  }

  async function createAndSelectTag(name: string, color: TagColor) {
    const tag = await createTag(name, color)
    if (!tag) return false
    selectTag(tag)
    return true
  }

  async function renameSelectedTag(from: string, name: string, color: TagColor) {
    if (!await renameTag(from, name, color)) return false
    setSelectedTag((selected) => selected === from ? name.trim() : selected)
    return true
  }

  async function saveResultNote(note: string): Promise<boolean> {
    if (!editingNote || !await saveSessionNote(editingNote, note)) return false
    setEditingNote(null)
    return true
  }

  async function saveResultTag(tag: string | undefined): Promise<boolean> {
    if (!editingSession || !await saveSessionTag(editingSession, tag)) return false
    setEditingSession(null)
    return true
  }

  async function startFocus() {
    if (mode === 'timer' && minutes === undefined) return
    Keyboard.dismiss()
    const start = (useDeepFocus: boolean) => {
      void beginFocus(minutes ?? 0, selectedTag, mode, useDeepFocus)
    }
    const settings = deepFocus
    if (focusGuard && settings?.enabled && settings.blockedApps.length > 0) {
      const ready = await focusGuard.isEnabled().catch((error: unknown) => {
        reportGuardError(error)
        return false
      })
      setGuardPermission(ready)
      if (!ready) {
        Alert.alert('Deep Focus needs Android access', 'Enable Usage Access and display over other apps to block your selected apps.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Start without Deep Focus', onPress: () => start(false) },
          { text: 'Open setup', onPress: () => setConfiguringDeepFocus(true) },
        ])
        return
      }
      start(true)
    } else {
      start(false)
    }
  }

  const progress = active
    ? Math.min(1, Math.max(0, (now - active.startedAt) / (active.deadline - active.startedAt)))
    : 0
  const stopwatch = active ? active.mode === 'stopwatch' : mode === 'stopwatch'
  const elapsed = active ? Math.max(0, Math.min(now, active.deadline) - active.startedAt) : 0
  const clock = stopwatch
    ? formatTime(Math.floor(elapsed / 1000) * 1000)
    : active
      ? formatTime(active.deadline - now)
      : minutes === undefined ? '—:—' : formatTime(minutes * 60_000)

  return (
    <>
      {result ? (
        <>
          <View style={styles.resultCard}>
            <Image source={plantArt[result.outcome]} style={styles.resultPlant} resizeMode="contain" accessible={false} />
            <Text accessibilityRole="header" style={screenStyles.heading}>
              {result.outcome === 'completed' ? 'Session complete' : 'Session ended early'}
            </Text>
            <Text style={screenStyles.muted}>
              {formatTime(result.endedAt - result.startedAt)} focused
            </Text>
          </View>
          <Action
            title={result.tag ? `Tag: ${result.tag}` : 'Choose tag'}
            onPress={() => setEditingSession(result)}
            disabled={busy}
            secondary
          />
          {result.outcome === 'completed' && (
            <>
              {result.note && <Text numberOfLines={3} style={screenStyles.muted}>{result.note}</Text>}
              <Action
                title={result.note ? 'Edit note' : 'Add note'}
                onPress={() => setEditingNote(result)}
                disabled={busy}
                secondary
              />
            </>
          )}
          <Action title="New session" onPress={clearResult} />
          <Action title="View history" secondary onPress={() => {
            clearResult()
            onViewHistory()
          }} />
        </>
      ) : (
        <>
          <Text accessibilityRole="header" style={screenStyles.heading}>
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
                  <Text style={[screenStyles.label, mode === option && screenStyles.accent]}>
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
            <Text style={[styles.countdown, active && screenStyles.accent]}>{clock}</Text>
            {active && !stopwatch && (
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
            )}
          </View>
          {active ? (
            error && now >= active.deadline ? (
              <Action title="Retry saving" onPress={() => void retryCompletion()} disabled={busy} />
            ) : (
              <>
                <Action
                  title={active.tag ? `Tag: ${active.tag}` : 'Choose tag'}
                  onPress={() => setEditingActiveStartedAt(active.startedAt)}
                  disabled={busy}
                  secondary
                />
                <Action title={stopwatch ? 'Stop focus' : 'Give up'} onPress={stopFocus} disabled={busy} secondary />
              </>
            )
          ) : (
            <>
              {stopwatch ? (
                <Text style={screenStyles.muted}>Focus for at least 10 minutes to grow your plant. The stopwatch stops at 120 minutes.</Text>
              ) : (
                <View style={styles.durationSettings}>
                  <View style={styles.durationField}>
                    <Text style={screenStyles.label}>Minutes</Text>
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
                  <Text style={minutes === undefined ? screenStyles.error : screenStyles.muted}>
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
                        <Text style={[screenStyles.label, minutes === duration && screenStyles.accent]}>{duration} min</Text>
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
                  visible={isFocused}
                  tags={tags}
                  tagColors={tagColors}
                  selected={selectedTag}
                  busy={busy}
                  onSelect={selectTag}
                  onCreate={createAndSelectTag}
                  onRename={renameSelectedTag}
                  onClose={() => setChoosingTag(false)}
                />
              )}
              {focusGuard && (
                <Action
                  title={deepFocus?.enabled && guardPermission ? 'Deep Focus: On' : 'Deep Focus: Off'}
                  onPress={() => setConfiguringDeepFocus(true)}
                  disabled={busy}
                  secondary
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
      {configuringDeepFocus && (
        <DeepFocusSettings
          visible={isFocused}
          settings={deepFocus ?? { enabled: false, blockedApps: [] }}
          busy={busy}
          onChange={(settings) => void saveDeepFocus(settings)}
          onClose={() => setConfiguringDeepFocus(false)}
        />
      )}
      {editingNote && (
        <Modal
          transparent
          visible={isFocused}
          animationType="fade"
          onRequestClose={() => {
            if (!busy) setEditingNote(null)
          }}
        >
          <SessionNoteEditor
            note={editingNote.note}
            busy={busy}
            onSave={saveResultNote}
            onClose={() => setEditingNote(null)}
          />
        </Modal>
      )}
      {active && editingActiveStartedAt === active.startedAt && (
        <TagPicker
          visible={isFocused}
          tags={tags}
          tagColors={tagColors}
          selected={active.tag}
          busy={busy}
          onSelect={async (tag) => {
            if (!await saveActiveTag(tag)) return false
            setEditingActiveStartedAt(null)
            return true
          }}
          onClose={() => setEditingActiveStartedAt(null)}
        />
      )}
      {editingSession && (
        <TagPicker
          visible={isFocused}
          tags={tags}
          tagColors={tagColors}
          selected={editingSession.tag}
          busy={busy}
          onSelect={saveResultTag}
          onClose={() => setEditingSession(null)}
        />
      )}
    </>
  )
}

const styles = StyleSheet.create({
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 3, borderRadius: 10 },
  selectedTab: { backgroundColor: '#203528' },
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
})
