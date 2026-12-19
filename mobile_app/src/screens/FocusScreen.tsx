import { useEffect, useState } from 'react'
import { Alert, AppState, Keyboard, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { Action } from '@/components/Action'
import { screenStyles } from '@/components/screenStyles'
import { focusGuard, reportGuardError } from '@/features/focus/services/deepFocus'
import { DeepFocusSettings } from '@/features/focus/components/DeepFocusSettings'
import { FocusSessionClock } from '@/features/focus/components/FocusSessionClock'
import { FocusSessionResult } from '@/features/focus/components/FocusSessionResult'
import { TimerDurationInput } from '@/features/focus/components/TimerDurationInput'
import { SessionNoteEditor } from '@/features/focus/components/SessionNoteEditor'
import { parseTimerMinutes } from '@/features/focus/model/timerDuration'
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

  const stopwatch = active ? active.mode === 'stopwatch' : mode === 'stopwatch'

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
        />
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
          <FocusSessionClock active={active} stopwatch={stopwatch} minutes={minutes} now={now} />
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
                <TimerDurationInput value={durationInput} minutes={minutes} onChange={setDurationInput} />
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
  modes: { flexDirection: 'row', gap: 8 },
})
