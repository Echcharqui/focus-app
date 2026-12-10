import { useState } from 'react'
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native'

type Props = {
  tags: readonly string[]
  selected: string | undefined
  busy: boolean
  onSelect: (tag: string | undefined) => void
  onCreate: (name: string) => Promise<boolean>
  onClose: () => void
}

export function TagPicker({ tags, selected, busy, onSelect, onCreate, onClose }: Props) {
  const [draft, setDraft] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)

  async function createTag() {
    if (busy || !draft.trim()) return
    setSaveFailed(false)
    if (!await onCreate(draft)) setSaveFailed(true)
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
              <Pressable
                key={tag === undefined ? 'untagged' : `tag:${tag}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected === tag, disabled: busy }}
                disabled={busy}
                onPress={() => onSelect(tag)}
                style={[styles.option, selected === tag && styles.selected]}
              >
                <Text style={styles.label}>{tag ?? 'No tag'}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <TextInput
            accessibilityLabel="New tag name"
            value={draft}
            editable={!busy}
            onChangeText={setDraft}
            onSubmitEditing={() => void createTag()}
            returnKeyType="done"
            placeholder="New tag name"
            placeholderTextColor="#BBC9BF"
            style={styles.input}
          />
          {saveFailed && <Text accessibilityRole="alert" style={styles.error}>Could not save the tag. Try again.</Text>}
          <Pressable
            accessibilityRole="button"
            disabled={busy || !draft.trim()}
            onPress={() => void createTag()}
            style={[styles.create, (busy || !draft.trim()) && styles.disabled]}
          >
            <Text style={styles.createText}>Create tag</Text>
          </Pressable>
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
  option: { padding: 12, borderRadius: 10, minHeight: 44, justifyContent: 'center' },
  selected: { backgroundColor: '#203528' },
  label: { color: '#F4F8F4', fontSize: 16 },
  input: {
    borderWidth: 1, borderColor: '#42634C', borderRadius: 10, padding: 12,
    color: '#F4F8F4', fontSize: 16,
  },
  create: { padding: 13, borderRadius: 12, alignItems: 'center', backgroundColor: '#91EDA7' },
  createText: { color: '#0B100D', fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.55 },
  error: { color: '#FFB3AE', fontSize: 15 },
})
