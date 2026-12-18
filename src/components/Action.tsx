import { Pressable, StyleSheet, Text } from 'react-native'
import { screenStyles } from './screenStyles'

export function Action({ title, onPress, disabled, secondary }: {
  title: string
  onPress: () => void
  disabled?: boolean
  secondary?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.action, secondary && styles.secondary, disabled && styles.disabled]}
    >
      <Text style={secondary ? screenStyles.label : styles.actionText}>{title}</Text>
    </Pressable>
  )
}


const styles = StyleSheet.create({
  action: { alignItems: 'center', padding: 16, borderRadius: 12, backgroundColor: '#91EDA7' },
  secondary: { backgroundColor: '#26332A' },
  disabled: { opacity: 0.55 },
  actionText: { color: '#0B100D', fontSize: 16, fontWeight: '700' },
})
