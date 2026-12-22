import { useState } from 'react'
import { Keyboard, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Action } from '@/components/Action'
import { focusTheme as theme } from '@/components/focusTheme'
import { KeyboardForm } from '@/components/KeyboardForm'
import { maxTimerMinutes, parseTimerMinutes } from '../model/timerDuration'

const presets = [1, 15, 25, 45]

type TimerDurationInputProps = {
  value: string
  minutes: number | undefined
  busy: boolean
  onChange: (value: string) => void
  onStartCustom: (value: string, minutes: number) => void
}

export function TimerDurationInput({ value, minutes, busy, onChange, onStartCustom }: TimerDurationInputProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const custom = draft !== null
  const parsed = draft === null ? undefined : parseTimerMinutes(draft)

  function closeCustom() {
    Keyboard.dismiss()
    setDraft(null)
  }

  function startCustom() {
    if (busy || parsed === undefined || draft === null) return
    closeCustom()
    onStartCustom(draft, parsed)
  }

  return (
    <View style={styles.settings}>
      <Text style={styles.heading}>Duration</Text>
      <View style={styles.presets}>
        {presets.map((duration) => (
          <Pressable
            key={duration}
            accessibilityRole="button"
            accessibilityState={{ selected: minutes === duration }}
            style={[styles.preset, minutes === duration && styles.selected]}
            onPress={() => onChange(String(duration))}
          >
            <Text style={styles.label}>{duration} min</Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: custom }}
          style={[styles.preset, (custom || !presets.includes(minutes ?? 0)) && styles.selected]}
          onPress={() => setDraft(value)}
        >
          <Text style={styles.label}>Custom</Text>
        </Pressable>
      </View>
      {draft !== null && (
        <Modal visible animationType="fade" onRequestClose={closeCustom}>
          <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={styles.screen}>
            <KeyboardForm
              contentStyle={styles.customContent}
              footerStyle={styles.footer}
              footer={<Action title="Start focus" disabled={busy || parsed === undefined} onPress={startCustom} appearance="focus" />}
            >
              <View style={styles.header}>
                <Text accessibilityRole="header" style={styles.title}>Custom duration</Text>
                <Action title="Back" onPress={closeCustom} secondary appearance="focus" />
              </View>
              <View style={styles.editor}>
                <Text style={styles.heading}>Minutes</Text>
                <TextInput
                  autoFocus
                  accessibilityLabel="Timer duration in minutes"
                  keyboardType="number-pad"
                  returnKeyType="done"
                  value={draft}
                  onChangeText={setDraft}
                  selectTextOnFocus
                  style={[styles.input, parsed === undefined && styles.inputError]}
                />
                <Text accessibilityLiveRegion="polite" style={parsed === undefined ? styles.error : styles.hint}>
                  {parsed === undefined ? `Enter a whole number from 1 to ${maxTimerMinutes}.` : `1 to ${maxTimerMinutes} minutes`}
                </Text>
              </View>
            </KeyboardForm>
          </SafeAreaView>
        </Modal>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  settings: { gap: theme.space.small },
  screen: { flex: 1, backgroundColor: theme.color.background },
  customContent: { flexGrow: 1, padding: theme.space.page, gap: theme.space.large },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.space.small, flexWrap: 'wrap' },
  title: { color: theme.color.text, fontSize: 27, fontFamily: theme.displayFont, flexShrink: 1 },
  footer: { backgroundColor: theme.color.background, paddingHorizontal: theme.space.page, paddingVertical: theme.space.small },
  heading: { color: theme.color.text, fontSize: 15, fontWeight: '700' },
  label: { color: theme.color.primary, fontSize: 13, textAlign: 'center' },
  editor: { marginTop: 'auto', gap: theme.space.small, padding: theme.space.medium, borderRadius: theme.radius.card, backgroundColor: theme.color.surface },
  input: {
    minHeight: theme.target, paddingHorizontal: theme.space.medium, color: theme.color.text, fontSize: 18,
    borderWidth: 1, borderColor: theme.color.primary, borderRadius: theme.radius.control,
  },
  inputError: { borderColor: theme.color.error },
  error: { color: theme.color.error, fontSize: 14 },
  hint: { color: theme.color.muted, fontSize: 14 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  preset: {
    flexGrow: 1, minWidth: theme.target, minHeight: theme.target, justifyContent: 'center',
    paddingHorizontal: 5, paddingVertical: 8, borderRadius: theme.radius.control,
    backgroundColor: theme.color.surface, borderWidth: 1, borderColor: theme.color.border,
  },
  selected: { backgroundColor: theme.color.selected, borderColor: theme.color.primary },
})
