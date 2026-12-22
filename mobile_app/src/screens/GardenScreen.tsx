import { useState } from 'react'
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Action } from '@/components/Action'
import { focusTheme as theme } from '@/components/focusTheme'
import { FocusOption } from '@/features/focus/components/FocusOption'
import { SessionNoteEditor } from '@/features/focus/components/SessionNoteEditor'
import { TagPicker } from '@/features/focus/components/TagPicker'
import { formatTime, isSameSession } from '@/features/focus/model/sessions'
import type { Session } from '@/features/focus/model/sessions'
import type { TagColorSetting } from '@/features/focus/model/tagColors'
import { plantArt } from '@/features/focus/plantArt'

type GardenScreenProps = {
  isFocused: boolean
  history: readonly Session[]
  tags: readonly string[]
  tagColors: readonly TagColorSetting[]
  busy: boolean
  onStartFocus: () => void
  onSaveTag: (session: Session, tag: string | undefined) => Promise<boolean>
  onSaveNote: (session: Session, note: string) => Promise<boolean>
}

const fullDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
const shortMonth = new Intl.DateTimeFormat(undefined, { month: 'short' })
const dayOfMonth = new Intl.DateTimeFormat(undefined, { day: 'numeric' })

function focusedDuration(session: Session) {
  const elapsed = session.endedAt - session.startedAt
  return elapsed > 0 && elapsed % 60_000 === 0 ? `${elapsed / 60_000} min` : formatTime(elapsed)
}

function GardenPlant() {
  return (
    <View style={styles.art} accessible={false}>
      <View style={styles.light} />
      <View style={styles.ground} />
      <Image source={plantArt.completed} style={styles.plant} resizeMode="contain" accessible={false} />
    </View>
  )
}

export function GardenScreen({ isFocused, history, tags, tagColors, busy, onStartFocus, onSaveTag, onSaveNote }: GardenScreenProps) {
  const [opened, setOpened] = useState<Session | null>(null)
  const [editing, setEditing] = useState<'tag' | 'note' | null>(null)
  const completed = history.filter((session) => session.outcome === 'completed')
  completed.sort((first, second) => second.endedAt - first.endedAt || second.startedAt - first.startedAt)
  const [latest, ...earlier] = completed
  const selected = opened && completed.find((session) => isSameSession(session, opened))
  const latestDate = latest ? new Date(latest.endedAt) : undefined

  function closeDetails() {
    if (editing === 'note' && busy) return
    if (editing) setEditing(null)
    else setOpened(null)
  }

  async function saveTag(tag: string | undefined): Promise<boolean> {
    if (!selected || !await onSaveTag(selected, tag)) return false
    setEditing(null)
    return true
  }

  async function saveNote(note: string): Promise<boolean> {
    if (!selected || !await onSaveNote(selected, note)) return false
    setEditing(null)
    return true
  }

  return (
    <View style={styles.garden}>
      {!latest || !latestDate ? (
        <>
          <View style={styles.empty}>
            <View style={styles.seedArt} accessible={false}>
              <View style={styles.seedLight} />
              <View style={styles.soil} />
              <View style={styles.seed} />
            </View>
            <Text accessibilityRole="header" style={styles.emptyTitle}>Grow your first plant</Text>
            <Text style={styles.emptyHint}>Finish a focus session to add a plant to your garden.</Text>
          </View>
          <Action title="Start focus" onPress={onStartFocus} appearance="focus" />
        </>
      ) : (
        <>
          <View style={styles.intro}>
            <Text accessibilityRole="header" style={styles.title}>
              {completed.length === 1 ? '1 plant grown' : `${completed.length} plants grown`}
            </Text>
            <Text style={styles.muted}>One for each focus session you finish.</Text>
          </View>
          <View style={styles.feature}>
            <View style={styles.featureRow}>
              <View style={styles.featureCopy}>
                <Text accessibilityRole="header" style={styles.featureLabel}>Latest plant</Text>
                <Text style={styles.featureDuration}>{focusedDuration(latest)}</Text>
                <Text style={styles.muted}>focused</Text>
                <Text style={styles.featureDate}>
                  {latestDate.toDateString() === new Date().toDateString() ? 'Today' : fullDate.format(latestDate)}
                </Text>
              </View>
              <GardenPlant />
            </View>
            <Action title="View session" onPress={() => setOpened(latest)} secondary appearance="focus" />
          </View>
          {earlier.length > 0 && (
            <View style={styles.earlier}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Earlier plants</Text>
              <View style={styles.panel}>
                {earlier.map((session, index) => {
                  const date = new Date(session.endedAt)
                  const duration = focusedDuration(session)
                  return (
                    <Pressable
                      key={`${session.startedAt}-${session.endedAt}`}
                      accessibilityRole="button"
                      accessibilityLabel={`${fullDate.format(date)}, ${session.tag ?? 'No tag'}, ${duration} focused`}
                      accessibilityHint="Opens plant details"
                      onPress={() => setOpened(session)}
                      style={({ pressed }) => [styles.entry, index > 0 && styles.divider, pressed && styles.pressed]}
                    >
                      <View style={styles.dateBadge}>
                        <Text style={styles.day}>{dayOfMonth.format(date)}</Text>
                        <Text style={styles.month}>{shortMonth.format(date)}</Text>
                      </View>
                      <View style={styles.entryCopy}>
                        <Text style={styles.entryLabel}>{session.tag ?? 'No tag'}</Text>
                        <Text style={styles.muted}>{duration} focused</Text>
                      </View>
                      <Text style={styles.chevron} accessible={false}>›</Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>
          )}
        </>
      )}

      {selected && (
        <Modal animationType="fade" visible={isFocused} onRequestClose={closeDetails}>
          <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.detailScreen}>
            <ScrollView
              importantForAccessibility={editing ? 'no-hide-descendants' : 'auto'}
              contentContainerStyle={styles.detailBody}
            >
              <View style={styles.detailHeader}>
                <Text accessibilityRole="header" style={styles.detailTitle}>Plant details</Text>
                <Action title="Done" onPress={closeDetails} secondary appearance="focus" />
              </View>
              <View style={styles.detailCard}>
                <GardenPlant />
                <Text style={styles.detailDuration}>{focusedDuration(selected)} focused</Text>
                <Text style={styles.detailDate}>{fullDate.format(selected.endedAt)}</Text>
              </View>
              <View style={styles.panel}>
                <FocusOption label="Tag" value={selected.tag ?? 'Choose'} onPress={() => setEditing('tag')} disabled={busy} />
                <View style={styles.divider} />
                <FocusOption
                  label="Session note" value={selected.note ? 'Edit note' : 'Add note'} detail={selected.note}
                  onPress={() => setEditing('note')} disabled={busy}
                />
              </View>
            </ScrollView>
            {editing && (
              <View style={StyleSheet.absoluteFill}>
                {editing === 'tag' ? (
                  <TagPicker
                    embedded
                    tags={tags}
                    tagColors={tagColors}
                    selected={selected.tag}
                    busy={busy}
                    onSelect={saveTag}
                    onClose={closeDetails}
                  />
                ) : (
                  <SessionNoteEditor note={selected.note} busy={busy} onSave={saveNote} onClose={closeDetails} />
                )}
              </View>
            )}
          </SafeAreaView>
        </Modal>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  garden: { gap: theme.space.large },
  intro: { gap: 4 },
  title: { color: theme.color.text, fontSize: 31, fontFamily: theme.displayFont },
  muted: { color: theme.color.muted, fontSize: 14 },
  empty: {
    borderRadius: theme.radius.dialog, borderWidth: 1, borderColor: theme.color.border,
    backgroundColor: theme.color.surface, padding: theme.space.page, gap: theme.space.medium, alignItems: 'center',
  },
  seedArt: { width: 130, height: 124, alignItems: 'center', justifyContent: 'center' },
  seedLight: { position: 'absolute', width: 112, height: 112, borderRadius: 56, backgroundColor: theme.color.light },
  soil: { position: 'absolute', width: 92, height: 54, transform: [{ scaleY: 0.55 }], borderRadius: 48, top: 56, backgroundColor: theme.color.ground },
  seed: { width: 17, height: 9, borderRadius: 10, transform: [{ rotate: '-25deg' }], backgroundColor: theme.color.primary },
  emptyTitle: { color: theme.color.primary, fontSize: 30, fontFamily: theme.displayFont, textAlign: 'center' },
  emptyHint: { color: theme.color.muted, fontSize: 15, textAlign: 'center' },
  feature: { backgroundColor: theme.color.apricot, borderRadius: theme.radius.dialog, padding: theme.space.large, gap: theme.space.medium },
  featureRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  featureCopy: { flexGrow: 1, flexBasis: 110, gap: 2 },
  featureLabel: { color: theme.color.primary, fontSize: 14, fontWeight: '700' },
  featureDuration: { color: theme.color.primary, fontSize: 33, fontFamily: theme.displayFont },
  featureDate: { color: theme.color.muted, fontSize: 14, marginTop: theme.space.medium },
  art: { width: 154, maxWidth: '100%', height: 158, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  light: { position: 'absolute', width: 126, height: 126, borderRadius: 63, backgroundColor: theme.color.light },
  ground: { position: 'absolute', width: 134, height: 64, bottom: -22, transform: [{ scaleY: 0.2 }], borderRadius: 65, backgroundColor: theme.color.ground },
  plant: { width: '100%', height: '100%' },
  earlier: { gap: theme.space.small },
  sectionTitle: { color: theme.color.text, fontSize: 26, fontFamily: theme.displayFont },
  panel: { borderRadius: theme.radius.card, borderWidth: 1, borderColor: theme.color.border, backgroundColor: theme.color.surface, overflow: 'hidden' },
  entry: { flexDirection: 'row', alignItems: 'center', minHeight: theme.target, padding: theme.space.medium, gap: theme.space.medium },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.color.border },
  pressed: { backgroundColor: theme.color.selected },
  dateBadge: { minWidth: 44, minHeight: 44, padding: 5, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.color.successSurface },
  day: { color: theme.color.text, fontSize: 17, fontWeight: '700' },
  month: { color: theme.color.muted, fontSize: 12 },
  entryCopy: { flex: 1, gap: 3 },
  entryLabel: { color: theme.color.text, fontWeight: '700', fontSize: 15 },
  chevron: { color: theme.color.primary, fontSize: 22 },
  detailScreen: { flex: 1, backgroundColor: theme.color.background },
  detailBody: { padding: theme.space.page, gap: theme.space.large },
  detailHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: theme.space.small },
  detailTitle: { color: theme.color.text, fontSize: 31, fontFamily: theme.displayFont, flexShrink: 1 },
  detailCard: { alignItems: 'center', gap: theme.space.small, padding: theme.space.page, borderRadius: theme.radius.dialog, backgroundColor: theme.color.apricot },
  detailDuration: { color: theme.color.primary, fontSize: 30, fontFamily: theme.displayFont, textAlign: 'center' },
  detailDate: { color: theme.color.muted, fontSize: 15, textAlign: 'center' },
})
