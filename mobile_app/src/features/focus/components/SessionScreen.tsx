import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { Action } from '@/components/Action'
import { screenStyles } from '@/components/screenStyles'

export function SessionScreen({ children, loading, error, onRetry }: {
  children: ReactNode
  loading: boolean
  error: string
  onRetry: () => void
}) {
  return (
    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      {!!error && <Text accessibilityRole="alert" style={screenStyles.error}>{error}</Text>}
      {!loading ? children : error ? (
        <Action title="Retry" onPress={onRetry} />
      ) : (
        <Text style={screenStyles.muted}>Loading sessions…</Text>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  body: { padding: 20, paddingTop: 28, gap: 20 },
})
