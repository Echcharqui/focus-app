import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { focusTheme } from './focusTheme'
import { screenStyles } from './screenStyles'

type ActionProps = {
  title: string
  onPress: () => void
  disabled?: boolean
  secondary?: boolean
  appearance?: 'focus'
  style?: StyleProp<ViewStyle>
}

export function Action({ title, onPress, disabled, secondary, appearance, style }: ActionProps) {
  const focus = appearance === 'focus'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action, secondary && styles.secondary,
        focus && styles.focus, focus && secondary && styles.focusSecondary,
        focus && pressed && (secondary ? styles.focusSecondaryPressed : styles.focusPressed),
        disabled && (focus ? styles.focusDisabled : styles.disabled),
        style,
      ]}
    >
      <Text style={[
        secondary ? screenStyles.label : styles.actionText,
        focus && styles.focusText,
        focus && secondary && styles.focusSecondaryText,
        focus && disabled && styles.focusDisabledText,
      ]}>{title}</Text>
    </Pressable>
  )
}

export function FocusActionRow({ actions }: { actions: readonly Omit<ActionProps, 'appearance' | 'style'>[] }) {
  return (
    <View style={styles.row}>
      {actions.map((action) => <Action key={action.title} {...action} appearance="focus" style={styles.rowAction} />)}
    </View>
  )
}


const styles = StyleSheet.create({
  action: { alignItems: 'center', padding: 16, borderRadius: 12, backgroundColor: '#91EDA7' },
  secondary: { backgroundColor: '#26332A' },
  disabled: { opacity: 0.55 },
  actionText: { color: '#0B100D', fontSize: 16, fontWeight: '700' },
  focus: {
    minHeight: focusTheme.target, justifyContent: 'center', paddingVertical: 12,
    borderWidth: 1, borderColor: focusTheme.color.primary, borderRadius: focusTheme.radius.control,
    backgroundColor: focusTheme.color.primary,
  },
  focusSecondary: { backgroundColor: focusTheme.color.surface, borderColor: focusTheme.color.border },
  focusPressed: { backgroundColor: focusTheme.color.text, borderColor: focusTheme.color.text },
  focusSecondaryPressed: { backgroundColor: focusTheme.color.selected },
  focusDisabled: { backgroundColor: focusTheme.color.selected, borderColor: focusTheme.color.border },
  focusText: { color: focusTheme.color.surface, textAlign: 'center', fontWeight: '700' },
  focusSecondaryText: { color: focusTheme.color.primary },
  focusDisabledText: { color: focusTheme.color.muted },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: focusTheme.space.small },
  rowAction: { flexGrow: 1, flexBasis: 122, paddingHorizontal: focusTheme.space.small },
})
