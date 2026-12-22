import { useEffect, useState } from 'react'
import { Alert, AppState, Keyboard, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Action, FocusActionRow } from '@/components/Action'
import { focusTheme as theme } from '@/components/focusTheme'
import { FocusOption } from '@/features/focus/components/FocusOption'
import { focusGuard, reportGuardError } from '@/features/focus/services/deepFocus'
import { DeepFocusSettings } from '@/features/focus/components/DeepFocusSettings'
import { FocusSessionClock } from '@/features/focus/components/FocusSessionClock'
import { FocusSessionResult } from '@/features/focus/components/FocusSessionResult'
import { TimerDurationInput } from '@/features/focus/components/TimerDurationInput'
import { SessionNoteEditor } from '@/features/focus/components/SessionNoteEditor'
import { parseTimerMinutes } from '@/features/focus/model/timerDuration'
import { stopwatchLimitMs, stopwatchMinimumMs } from '@/features/focus/model/sessions'
import type { ActiveSession, DeepFocusSettings as DeepFocusConfig, Session, SessionMode } from '@/features/focus/model/sessions'
import { TagPicker } from '@/features/focus/components/TagPicker'
import type { TagColor, TagColorSetting } from '@/features/focus/model/tagColors'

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
  onViewGarden: () => void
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
  isFocused, active, result, tags, tagColors, deepFocus, error, busy, clearResult, onViewHistory, onViewGarden,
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
  const [endingSession, setEndingSession] = useState<number | null>(null)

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

  async function startFocus(duration = minutes) {
    if (mode === 'timer' && duration === undefined) return
    Keyboard.dismiss()
    const start = (useDeepFocus: boolean) => {
      void beginFocus(duration ?? 0, selectedTag, mode, useDeepFocus)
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

  const stopwatch = active ? active.mode === 'stopwatch' : mode === 'stopwatch'
  const stopwatchLimit = stopwatchLimitMs / 60_000
  const pastPlantGoal = active && now - active.startedAt >= stopwatchMinimumMs

  function requestStop() {
    if (!active) return
    if (stopwatch && Date.now() - active.startedAt >= stopwatchMinimumMs) {
      stopFocus()
    } else {
      setEndingSession(active.startedAt)
    }
  }


  return (
    <>
      {result ? (
        <FocusSessionResult
          session={result}
          busy={busy}
          onEditTag={() => setEditingSession(result)}
          onEditNote={() => setEditingNote(result)}
          onNewSession={clearResult}
          onViewHistory={() => {
            clearResult()
            onViewHistory()
          }}
          onViewGarden={() => {
            clearResult()
            onViewGarden()
          }}
        />
      ) : (
        <>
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
                  <Text style={[styles.tabLabel, mode === option && styles.selectedTabLabel]}>
                    {option === 'timer' ? 'Timer' : 'Stopwatch'}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          <FocusSessionClock active={active} stopwatch={stopwatch} minutes={minutes} now={now} />
          {active ? (
            error && now >= active.deadline ? (
              <Action title="Retry saving" onPress={() => void retryCompletion()} disabled={busy} appearance="focus" />
            ) : (
              <>
                <View style={styles.options}>
                  <FocusOption label="Tag" value={active.tag ?? 'Choose'} onPress={() => setEditingActiveStartedAt(active.startedAt)} disabled={busy} />
                </View>
                <Text style={styles.hint}>
                  {stopwatch
                    ? pastPlantGoal ? `Stops automatically at ${stopwatchLimit} min.` : 'Stopping now leaves a withered plant.'
                    : 'Ending early won’t add a plant to your garden.'}
                </Text>
                <Action title={stopwatch ? 'Stop focus' : 'End session'} onPress={requestStop} disabled={busy} secondary appearance="focus" />
              </>
            )
          ) : (
            <>
              {stopwatch ? (
                <View style={styles.stopwatchGuidance}>
                  <Text style={styles.guidanceTitle}>Stop when you’re ready.</Text>
                  <Text style={styles.hint}>The stopwatch stops after {stopwatchLimit} min.</Text>
                </View>
              ) : (
                <TimerDurationInput
                  value={durationInput}
                  minutes={minutes}
                  busy={busy}
                  onChange={setDurationInput}
                  onStartCustom={(value, duration) => {
                    setDurationInput(value)
                    void startFocus(duration)
                  }}
                />
              )}
              <View style={styles.options}>
                <FocusOption label="Tag" value={selectedTag ?? 'Choose'} onPress={() => setChoosingTag(true)} disabled={busy} />
                {focusGuard && (
                  <>
                    <View style={styles.separator} />
                    <FocusOption
                      label="Deep Focus"
                      value={deepFocus?.enabled && guardPermission ? 'On' : 'Off'}
                      onPress={() => setConfiguringDeepFocus(true)}
                      disabled={busy}
                    />
                  </>
                )}
              </View>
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
              <Action
                title="Start focus"
                disabled={busy || (mode === 'timer' && minutes === undefined)}
                onPress={() => void startFocus()}
                appearance="focus"
              />
            </>
          )}
        </>
      )}
      {active && endingSession === active.startedAt && (
        <Modal transparent visible={isFocused} animationType="fade" onRequestClose={() => setEndingSession(null)}>
          <View style={styles.scrim}>
            <View style={styles.dialog} accessibilityViewIsModal>
              <Text accessibilityRole="header" style={styles.dialogTitle}>End this session?</Text>
              <Text style={styles.dialogBody}>
                {stopwatch
                  ? 'Stopping before 10 minutes leaves a withered plant.'
                  : 'Your time is saved in History. This session won’t grow a plant.'}
              </Text>
              <FocusActionRow actions={[
                { title: 'Keep focusing', onPress: () => setEndingSession(null) },
                {
                  title: stopwatch ? 'Stop focus' : 'End session',
                  onPress: () => {
                    setEndingSession(null)
                    stopFocus()
                  },
                  disabled: busy,
                  secondary: true,
                },
              ]} />
            </View>
          </View>
        </Modal>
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
          <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.noteSafeArea}>
            <SessionNoteEditor
              note={editingNote.note}
              busy={busy}
              onSave={saveResultNote}
              onClose={() => setEditingNote(null)}
            />
          </SafeAreaView>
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
  tab: {
    flex: 1, minHeight: theme.target, alignItems: 'center', justifyContent: 'center',
    paddingVertical: theme.space.small, paddingHorizontal: 3, borderRadius: theme.radius.control,
  },
  tabLabel: { color: theme.color.muted, fontSize: 15, textAlign: 'center' },
  selectedTabLabel: { color: theme.color.primary, fontWeight: '700' },
  selectedTab: { backgroundColor: theme.color.selected },
  modes: {
    flexDirection: 'row', gap: 4, padding: 4, borderWidth: 1, borderColor: theme.color.border,
    borderRadius: theme.radius.card, backgroundColor: theme.color.surface,
  },
  options: { borderWidth: 1, borderColor: theme.color.border, borderRadius: theme.radius.card, overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, marginHorizontal: theme.space.large, backgroundColor: theme.color.border },
  hint: { color: theme.color.muted, fontSize: 14 },
  stopwatchGuidance: { gap: 4 },
  guidanceTitle: { color: theme.color.text, fontSize: 15, fontWeight: '700' },
  noteSafeArea: { flex: 1, backgroundColor: '#30252266' },
  scrim: { flex: 1, justifyContent: 'center', backgroundColor: '#30252255', padding: theme.space.page },
  dialog: {
    width: '100%', maxWidth: 420, alignSelf: 'center', backgroundColor: theme.color.surface,
    borderRadius: theme.radius.dialog, padding: theme.space.large, gap: theme.space.medium,
  },
  dialogTitle: { color: theme.color.text, fontSize: 23, fontWeight: '700' },
  dialogBody: { color: theme.color.muted, fontSize: 15 },
})
