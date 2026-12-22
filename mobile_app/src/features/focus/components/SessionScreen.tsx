import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { Action } from '@/components/Action'
import { focusTheme } from '@/components/focusTheme'
import { screenStyles } from '@/components/screenStyles'

export function SessionScreen({ children, loading, error, onRetry, appearance }: {
  children: ReactNode
  loading: boolean
  error: string
  onRetry: () => void
  appearance?: 'focus'
}) {
  const focus = appearance === 'focus'
  return (
    <ScrollView contentContainerStyle={[styles.body, focus && styles.focusBody]} keyboardShouldPersistTaps="handled">
      {!!error && <Text accessibilityRole="alert" style={[screenStyles.error, focus && styles.focusError]}>{error}</Text>}
      {!loading ? children : error ? (
        <Action title="Retry" onPress={onRetry} appearance={appearance} />
      ) : (
        <Text style={[screenStyles.muted, focus && styles.focusMuted]}>Loading sessions…</Text>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  body: { padding: 20, paddingTop: 28, gap: 20 },
  focusBody: { padding: focusTheme.space.page, paddingTop: focusTheme.space.large, gap: 14 },
  focusError: { color: focusTheme.color.error },
  focusMuted: { color: focusTheme.color.muted },
})
