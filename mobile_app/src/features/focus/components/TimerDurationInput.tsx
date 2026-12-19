import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { colors, screenStyles } from '@/components/screenStyles'
import { maxTimerMinutes } from '../model/timerDuration'

const presets = [1, 15, 25, 45]

type TimerDurationInputProps = {
  value: string
  minutes: number | undefined
  onChange: (value: string) => void
}

export function TimerDurationInput({ value, minutes, onChange }: TimerDurationInputProps) {
  return (
    <View style={styles.settings}>
      <View style={styles.field}>
        <Text style={screenStyles.label}>Minutes</Text>
        <TextInput
          accessibilityLabel="Timer duration in minutes"
          keyboardType="number-pad"
          value={value}
          onChangeText={onChange}
          returnKeyType="done"
          selectTextOnFocus
          style={styles.input}
        />
      </View>
      <Text style={minutes === undefined ? screenStyles.error : screenStyles.muted}>
        {minutes === undefined
          ? `Enter a whole number from 1 to ${maxTimerMinutes}.`
          : `1 to ${maxTimerMinutes} minutes`}
      </Text>
      <View style={styles.presets}>
        {presets.map((duration) => (
          <Pressable
            key={duration}
            accessibilityRole="button"
            accessibilityState={{ selected: minutes === duration }}
            style={[styles.preset, minutes === duration && styles.selected]}
            onPress={() => onChange(String(duration))}
          >
            <Text style={[screenStyles.label, minutes === duration && screenStyles.accent]}>{duration} min</Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  settings: { gap: 10 },
  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  input: {
    width: 100, minHeight: 44, textAlign: 'center', color: '#F4F8F4', fontSize: 17,
    backgroundColor: '#151F19', borderWidth: 1, borderColor: '#42634C', borderRadius: 10,
  },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  preset: { paddingHorizontal: 12, paddingVertical: 12, borderRadius: 10, backgroundColor: '#151F19' },
  selected: { backgroundColor: colors.selected },
})
