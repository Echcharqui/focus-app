import { useState } from 'react'
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native'
import { findTag } from './sessions'

type Props = {
  tags: readonly string[]
  selected: string | undefined
  busy: boolean
  onSelect: (tag: string | undefined) => void | Promise<boolean>
  onCreate?: (name: string) => Promise<boolean>
  onRename?: (from: string, name: string) => Promise<boolean>
  onClose: () => void
}

export function TagPicker({ tags, selected, busy, onSelect, onCreate, onRename, onClose }: Props) {
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const name = draft.trim()
  const disabled = busy || !name

  function editTag(tag: string | null) {
    setEditing(tag)
    setDraft(tag ?? '')
    setMessage('')
  }

  async function saveTag() {
    if (disabled) return
    setMessage('')
    if (editing === null) {
      if (onCreate && !await onCreate(name)) setMessage('Could not save the tag. Try again.')
      return
    }

    const matching = findTag(tags, name)
    if (matching !== undefined && matching !== editing) {
      setMessage('A tag with that name already exists.')
      return
    }
    if (onRename && await onRename(editing, name)) editTag(null)
    else setMessage('Could not save the tag. Try again.')
  }

  async function chooseTag(tag: string | undefined) {
    setMessage('')
    if (await onSelect(tag) === false) setMessage('Could not save the tag. Try again.')
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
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
                  <Text style={styles.label}>{tag ?? 'No tag'}</Text>
                </Pressable>
                {onRename && tag !== undefined && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Rename ${tag}`}
                    disabled={busy}
                    onPress={() => editTag(tag)}
                    style={styles.rename}
                  >
                    <Text style={styles.link}>Rename</Text>
                  </Pressable>
                )}
              </View>
            ))}
          </ScrollView>
          {editing !== null && (
            <View style={styles.header}>
              <Text style={[styles.label, styles.editLabel]}>Rename {editing}</Text>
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
              <Pressable
                accessibilityRole="button"
                disabled={disabled}
                onPress={() => void saveTag()}
                style={[styles.create, disabled && styles.disabled]}
              >
                <Text style={styles.createText}>{editing === null ? 'Create tag' : 'Save name'}</Text>
              </Pressable>
            </>
          )}
          {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
        </View>
      </KeyboardAvoidingView>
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
  option: { flex: 1, padding: 12, borderRadius: 10, minHeight: 44, justifyContent: 'center' },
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
