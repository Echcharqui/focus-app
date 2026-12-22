import { Pressable, StyleSheet, Text, View } from 'react-native'
import { focusTheme as theme } from '@/components/focusTheme'

export function FocusOption({ label, value, detail, disabled, onPress }: {
  label: string
  value: string
  detail?: string
  disabled: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={`${label}, ${value}${detail ? `, ${detail}` : ''}`}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
        <Text style={styles.chevron} accessible={false}>›</Text>
      </View>
      {!!detail && <Text numberOfLines={3} style={styles.detail}>{detail}</Text>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  option: {
    minHeight: theme.target, paddingHorizontal: theme.space.large, paddingVertical: 12,
    justifyContent: 'center', backgroundColor: theme.color.surface,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.space.small },
  label: { color: theme.color.text, fontSize: 15, fontWeight: '700', flexGrow: 1, flexShrink: 1 },
  value: { color: theme.color.muted, fontSize: 14, flexShrink: 1 },
  chevron: { color: theme.color.primary, fontSize: 20, lineHeight: 24 },
  detail: { color: theme.color.muted, fontSize: 14, marginTop: 4 },
  pressed: { backgroundColor: theme.color.selected },
  disabled: { opacity: 0.55 },
})
