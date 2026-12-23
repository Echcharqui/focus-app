import { useState } from 'react'
import { Keyboard, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { FocusActionRow } from '@/components/Action'
import { focusTheme as theme } from '@/components/focusTheme'
import { KeyboardDialog } from '@/components/KeyboardForm'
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
        <Modal transparent visible animationType="fade" onRequestClose={closeCustom}>
          <KeyboardDialog title="Custom duration" actions={(
            <FocusActionRow actions={[
              { title: 'Cancel', onPress: closeCustom, secondary: true },
              { title: 'Start focus', onPress: startCustom, disabled: busy || parsed === undefined },
            ]} />
          )}>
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
          </KeyboardDialog>
        </Modal>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  settings: { gap: theme.space.small },
  heading: { color: theme.color.text, fontSize: 15, fontWeight: '700' },
  label: { color: theme.color.primary, fontSize: 13, textAlign: 'center' },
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
