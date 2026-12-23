import { useState } from 'react'
import { StyleSheet, Text, TextInput } from 'react-native'
import { FocusActionRow } from '@/components/Action'
import { focusTheme as theme } from '@/components/focusTheme'
import { KeyboardDialog } from '@/components/KeyboardForm'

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
    <KeyboardDialog title="Session note" actions={(
      <FocusActionRow actions={[
        { title: 'Cancel', onPress: onClose, disabled: busy, secondary: true },
        { title: busy ? 'Saving note…' : saveFailed ? 'Try again' : 'Save note', onPress: () => void save(), disabled: busy },
      ]} />
    )}>
      <Text style={styles.prompt}>What did you focus on?</Text>
      <TextInput
        accessibilityLabel="Session note"
        multiline
        editable={!busy}
        value={draft}
        onChangeText={setDraft}
        placeholder="Add a note…"
        placeholderTextColor={theme.color.muted}
        style={styles.input}
      />
      {saveFailed && (
        <Text accessibilityRole="alert" style={styles.error}>Could not save your note. Your draft is still here.</Text>
      )}
    </KeyboardDialog>
  )
}

const styles = StyleSheet.create({
  prompt: { color: theme.color.muted, fontSize: 15 },
  input: {
    minHeight: 112, textAlignVertical: 'top', padding: theme.space.medium, borderRadius: theme.radius.control,
    borderWidth: 1, borderColor: theme.color.border, color: theme.color.text, backgroundColor: theme.color.background, fontSize: 16,
  },
  error: { color: theme.color.error, fontSize: 15 },
})
