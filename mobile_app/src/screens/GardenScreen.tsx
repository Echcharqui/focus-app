import { useState } from 'react'
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { plantArt } from '@/features/focus/plantArt'
import { SessionNoteEditor } from '@/features/focus/components/SessionNoteEditor'
import { TagPicker } from '@/features/focus/components/TagPicker'
import type { TagColorSetting } from '@/features/focus/model/tagColors'
import { formatTime, isSameSession } from '@/features/focus/model/sessions'
import type { Session } from '@/features/focus/model/sessions'

type GardenScreenProps = {
  isFocused: boolean
  history: Session[]
  tags: readonly string[]
  tagColors: readonly TagColorSetting[]
  busy: boolean
  onSaveTag: (session: Session, tag: string | undefined) => Promise<boolean>
  onSaveNote: (session: Session, note: string) => Promise<boolean>
}

export function GardenScreen({ isFocused, history, tags, tagColors, busy, onSaveTag, onSaveNote }: GardenScreenProps) {
  const [opened, setOpened] = useState<Session | null>(null)
  const [editing, setEditing] = useState<'tag' | 'note' | null>(null)
  const completed = history.filter((session) => session.outcome === 'completed')
  const selected = opened && completed.find((session) => isSameSession(session, opened))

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
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>Garden</Text>
        <Text style={styles.count}>
          {completed.length === 1 ? '1 plant' : `${completed.length} plants`}
        </Text>
      </View>

      {completed.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.muted}>Complete a focus session to grow your first plant.</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {completed.map((session, index) => {
            const duration = formatTime(session.endedAt - session.startedAt)
            return (
              <View key={`${session.startedAt}-${index}`} style={styles.cell}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Plant grown on ${new Date(session.endedAt).toLocaleString()}, ${duration} focused`}
                  accessibilityHint="Opens session details"
                  onPress={() => setOpened(session)}
                  style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
                >
                  <View style={styles.plantFrame}>
                    <Image source={plantArt.completed} style={styles.plant} resizeMode="contain" accessible={false} />
                  </View>
                  <Text style={styles.duration}>{duration}</Text>
                </Pressable>
              </View>
            )
          })}
        </View>
      )}

      {selected && (
        <Modal
          animationType="fade"
          transparent
          visible={isFocused}
          onRequestClose={closeDetails}
        >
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
          ) : editing === 'note' ? (
            <SessionNoteEditor
              note={selected.note}
              busy={busy}
              onSave={saveNote}
              onClose={closeDetails}
            />
          ) : (
            <View style={styles.backdrop}>
              <View style={styles.detail} accessibilityViewIsModal>
                <Image source={plantArt.completed} style={styles.detailPlant} resizeMode="contain" accessible={false} />
                <Text accessibilityRole="header" style={styles.detailTitle}>Session complete</Text>
                <Text style={styles.muted}>
                  {formatTime(selected.endedAt - selected.startedAt)} focused
                </Text>
                <Text style={styles.muted}>{new Date(selected.endedAt).toLocaleString()}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityHint="Change the tag for this session"
                  style={({ pressed }) => [styles.tagButton, pressed && styles.pressed]}
                  onPress={() => setEditing('tag')}
                  disabled={busy}
                >
                  <Text style={styles.tagLabel}>{selected.tag ? `Tag: ${selected.tag}` : 'Choose tag'}</Text>
                </Pressable>
                {selected.note && <Text numberOfLines={3} style={styles.muted}>{selected.note}</Text>}
                <Pressable
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.tagButton, pressed && styles.pressed]}
                  onPress={() => setEditing('note')}
                  disabled={busy}
                >
                  <Text style={styles.tagLabel}>{selected.note ? 'Edit note' : 'Add note'}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.close, pressed && styles.pressed]}
                  onPress={closeDetails}
                >
                  <Text style={styles.closeText}>Done</Text>
                </Pressable>
              </View>
            </View>
          )}
        </Modal>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  garden: { gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  title: { color: '#F4F8F4', fontSize: 26, fontWeight: '700' },
  count: { color: '#91EDA7', fontSize: 15, fontWeight: '600' },
  muted: { color: '#BBC9BF', fontSize: 15 },
  empty: { borderRadius: 18, padding: 20, backgroundColor: '#151F19' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  cell: { width: '33.33%', padding: 4 },
  tile: {
    alignItems: 'center', gap: 8, padding: 8, borderRadius: 14,
    backgroundColor: '#151F19', borderWidth: 1, borderColor: '#2D4233',
  },
  pressed: { opacity: 0.75 },
  plantFrame: { width: '100%', aspectRatio: 1, maxWidth: 132 },
  plant: { width: '100%', height: '100%' },
  duration: { color: '#E2EDE4', fontSize: 14, fontVariant: ['tabular-nums'] },
  backdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#000A' },
  detail: {
    width: '100%', maxWidth: 380, alignSelf: 'center', alignItems: 'center', gap: 8,
    padding: 20, borderRadius: 24, backgroundColor: '#151F19',
    borderWidth: 1, borderColor: '#2D4233',
  },
  detailPlant: { width: '70%', height: 170 },
  detailTitle: { color: '#F4F8F4', fontSize: 22, fontWeight: '700' },
  tagButton: {
    alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', minHeight: 44,
    padding: 10, marginTop: 8, borderRadius: 12, backgroundColor: '#203528',
  },
  tagLabel: { color: '#91EDA7', fontSize: 16, textAlign: 'center' },
  close: {
    alignSelf: 'stretch', alignItems: 'center', marginTop: 12,
    padding: 14, borderRadius: 12, backgroundColor: '#91EDA7',
  },
  closeText: { color: '#0B100D', fontSize: 16, fontWeight: '700' },
})
