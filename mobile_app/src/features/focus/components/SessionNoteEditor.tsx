import { useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { FocusActionRow } from '@/components/Action'
import { focusTheme as theme } from '@/components/focusTheme'
import { KeyboardForm } from '@/components/KeyboardForm'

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
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.backdrop} accessibilityViewIsModal>
      <KeyboardForm contentStyle={styles.content} footerStyle={styles.footer} footer={(
        <FocusActionRow actions={[
          { title: 'Cancel', onPress: onClose, disabled: busy, secondary: true },
          { title: busy ? 'Saving note…' : saveFailed ? 'Try again' : 'Save note', onPress: () => void save(), disabled: busy },
        ]} />
      )}>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>Session note</Text>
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
        </View>
      </KeyboardForm>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#30252266' },
  content: { flexGrow: 1, justifyContent: 'center', padding: theme.space.page },
  card: {
    width: '100%', maxWidth: 400, alignSelf: 'center', gap: theme.space.medium, padding: theme.space.large,
    borderRadius: theme.radius.dialog, backgroundColor: theme.color.surface, borderWidth: 1, borderColor: theme.color.border,
  },
  heading: { color: theme.color.text, fontSize: 31, fontFamily: theme.displayFont },
  prompt: { color: theme.color.muted, fontSize: 15 },
  input: {
    minHeight: 112, textAlignVertical: 'top', padding: theme.space.medium, borderRadius: theme.radius.control,
    borderWidth: 1, borderColor: theme.color.border, color: theme.color.text, backgroundColor: theme.color.background, fontSize: 16,
  },
  footer: { backgroundColor: theme.color.surface, padding: theme.space.medium },
  error: { color: theme.color.error, fontSize: 15 },
})
