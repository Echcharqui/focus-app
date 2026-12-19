import { useState } from 'react'
import {
  KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native'

type Props = {
  note?: string
  busy: boolean
  onSave: (note: string) => Promise<boolean>
  onClose: () => void
}

export function SessionNoteEditor({ note, busy, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(note ?? '')
  const [saveFailed, setSaveFailed] = useState(false)

  async function save() {
    setSaveFailed(false)
    if (!await onSave(draft)) setSaveFailed(true)
  }

  return (
    <KeyboardAvoidingView
      style={styles.backdrop}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.card} accessibilityViewIsModal>
        <Text accessibilityRole="header" style={styles.heading}>Session note</Text>
        <TextInput
          accessibilityLabel="Session note"
          multiline
          editable={!busy}
          value={draft}
          onChangeText={setDraft}
          placeholder="What did you focus on?"
          placeholderTextColor="#BBC9BF"
          style={styles.input}
        />
        {saveFailed && (
          <Text accessibilityRole="alert" style={styles.error}>Could not save your note. Try again.</Text>
        )}
        <View style={styles.buttons}>
          <Pressable accessibilityRole="button" onPress={onClose} disabled={busy} style={styles.cancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => void save()}
            disabled={busy}
            style={[styles.save, busy && styles.disabled]}
          >
            <Text style={styles.saveText}>Save note</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#000A' },
  card: {
    width: '100%', maxWidth: 400, alignSelf: 'center', gap: 12, padding: 20,
    borderRadius: 24, backgroundColor: '#151F19', borderWidth: 1, borderColor: '#2D4233',
  },
  heading: { color: '#F4F8F4', fontSize: 22, fontWeight: '700' },
  input: {
    height: 108, textAlignVertical: 'top', padding: 12, borderRadius: 10,
    borderWidth: 1, borderColor: '#42634C', color: '#F4F8F4', fontSize: 16,
  },
  buttons: { flexDirection: 'row', gap: 8 },
  cancel: { flex: 1, alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#26332A' },
  cancelText: { color: '#F4F8F4', fontSize: 16, fontWeight: '600' },
  save: { flex: 1, alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#91EDA7' },
  saveText: { color: '#0B100D', fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.55 },
  error: { color: '#FFB3AE', fontSize: 15 },
})
