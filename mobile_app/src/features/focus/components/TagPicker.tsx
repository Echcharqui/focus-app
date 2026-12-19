import { useState } from 'react'
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native'
import { findTag } from '../model/sessions'
import { defaultTagColor, getTagColor, tagPalette } from '../model/tagColors'
import type { TagColor, TagColorSetting } from '../model/tagColors'

type Props = {
  tags: readonly string[]
  tagColors: readonly TagColorSetting[]
  selected: string | undefined
  busy: boolean
  onSelect: (tag: string | undefined) => void | Promise<boolean>
  onCreate?: (name: string, color: TagColor) => Promise<boolean>
  onRename?: (from: string, name: string, color: TagColor) => Promise<boolean>
  onClose: () => void
  embedded?: boolean
  visible?: boolean
}

export function TagPicker({ tags, tagColors, selected, busy, onSelect, onCreate, onRename, onClose, embedded = false, visible = true }: Props) {
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [draftColor, setDraftColor] = useState<TagColor | undefined>()
  const [message, setMessage] = useState('')
  const name = draft.trim()
  const disabled = busy || !name
  const color = draftColor ?? defaultTagColor(tags.length)

  function editTag(tag: string | null) {
    setEditing(tag)
    setDraft(tag ?? '')
    const savedColor = tag === null ? undefined : getTagColor(tag, tags, tagColors)
    setDraftColor(tagPalette.find((item) => item.hex === savedColor)?.hex)
    setMessage('')
  }

  async function saveTag() {
    if (disabled) return
    setMessage('')
    if (editing === null) {
      if (onCreate && !await onCreate(name, color)) setMessage('Could not save the tag. Try again.')
      return
    }

    const matching = findTag(tags, name)
    if (matching !== undefined && matching !== editing) {
      setMessage('A tag with that name already exists.')
      return
    }
    if (onRename && await onRename(editing, name, color)) editTag(null)
    else setMessage('Could not save the tag. Try again.')
  }

  async function chooseTag(tag: string | undefined) {
    setMessage('')
    if (await onSelect(tag) === false) setMessage('Could not save the tag. Try again.')
  }

  const content = (
    <KeyboardAvoidingView
      style={styles.backdrop}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.card} accessibilityViewIsModal>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.heading}>Session tag</Text>
          <Pressable onPress={onClose} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.link}>Close</Text>
          </Pressable>
        </View>
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {[undefined, ...tags].map((tag) => (
            <View key={tag === undefined ? 'untagged' : `tag:${tag}`} style={styles.row}>
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ checked: selected === tag, disabled: busy }}
                disabled={busy}
                onPress={() => void chooseTag(tag)}
                style={[styles.option, selected === tag && styles.selected]}
              >
                <View style={[styles.dot, { backgroundColor: getTagColor(tag, tags, tagColors) }]} />
                <Text style={[styles.label, styles.editLabel]}>{tag ?? 'No tag'}</Text>
              </Pressable>
              {onRename && tag !== undefined && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${tag}`}
                  disabled={busy}
                  onPress={() => editTag(tag)}
                  style={styles.rename}
                >
                  <Text style={styles.link}>Edit</Text>
                </Pressable>
              )}
            </View>
          ))}
        </ScrollView>
        {editing !== null && (
          <View style={styles.header}>
            <Text style={[styles.label, styles.editLabel]}>Edit {editing}</Text>
            <Pressable
              onPress={() => editTag(null)}
              accessibilityRole="button"
              disabled={busy}
              hitSlop={8}
            >
              <Text style={styles.link}>Cancel</Text>
            </Pressable>
          </View>
        )}
        {(onCreate || editing !== null) && (
          <>
            <TextInput
              accessibilityLabel={editing === null ? 'New tag name' : 'Rename tag'}
              value={draft}
              editable={!busy}
              onChangeText={(text) => {
                setDraft(text)
                setMessage('')
              }}
              onSubmitEditing={() => void saveTag()}
              returnKeyType="done"
              placeholder="New tag name"
              placeholderTextColor="#BBC9BF"
              style={styles.input}
            />
            <View style={styles.palette}>
              {tagPalette.map(({ name: colorName, hex }) => (
                <Pressable
                  key={hex}
                  accessibilityRole="radio"
                  accessibilityLabel={colorName}
                  accessibilityState={{ checked: color === hex, disabled: busy }}
                  disabled={busy}
                  onPress={() => setDraftColor(hex)}
                  style={[styles.swatch, { backgroundColor: hex }]}
                >
                  {color === hex && <Text style={styles.check}>✓</Text>}
                </Pressable>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={disabled}
              onPress={() => void saveTag()}
              style={[styles.create, disabled && styles.disabled]}
            >
              <Text style={styles.createText}>{editing === null ? 'Create tag' : 'Save changes'}</Text>
            </Pressable>
          </>
        )}
        {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
      </View>
    </KeyboardAvoidingView>
  )

  if (embedded) return content
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {content}
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#000A' },
  card: {
    width: '100%', maxWidth: 400, maxHeight: '85%', alignSelf: 'center', gap: 12,
    padding: 20, borderRadius: 24, backgroundColor: '#151F19', borderWidth: 1, borderColor: '#2D4233',
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  heading: { color: '#F4F8F4', fontSize: 22, fontWeight: '700', flexShrink: 1 },
  link: { color: '#91EDA7', fontSize: 16 },
  list: { maxHeight: 220, flexGrow: 0, flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rename: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  option: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 10, minHeight: 44 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  check: { color: '#0B100D', fontSize: 18, fontWeight: '700' },
  selected: { backgroundColor: '#203528' },
  label: { color: '#F4F8F4', fontSize: 16 },
  editLabel: { flexShrink: 1 },
  input: {
    borderWidth: 1, borderColor: '#42634C', borderRadius: 10, padding: 12,
    color: '#F4F8F4', fontSize: 16,
  },
  create: { padding: 13, borderRadius: 12, alignItems: 'center', backgroundColor: '#91EDA7' },
  createText: { color: '#0B100D', fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.55 },
  error: { color: '#FFB3AE', fontSize: 15 },
})
