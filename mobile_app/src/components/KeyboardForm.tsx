import type { ReactNode } from 'react'
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TurboModuleRegistry, View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { focusTheme as theme } from './focusTheme'

// Older development builds can still load the JavaScript bundle during the native rebuild.
const controller = Platform.OS !== 'web' && TurboModuleRegistry.get('KeyboardController')
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- Load only on builds that include the native module.
  ? require('react-native-keyboard-controller') as typeof import('react-native-keyboard-controller')
  : undefined

export function AppKeyboardProvider({ children }: { children: ReactNode }) {
  const Provider = controller?.KeyboardProvider
  return Provider ? <Provider>{children}</Provider> : <>{children}</>
}

function KeyboardViewport({ children }: { children: ReactNode }) {
  const AvoidingView = controller?.KeyboardAvoidingView
  return AvoidingView ? (
    <AvoidingView automaticOffset style={styles.fill} behavior="padding">{children}</AvoidingView>
  ) : (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.select({ ios: 'padding', android: 'height' })}>
      {children}
    </KeyboardAvoidingView>
  )
}

export function KeyboardListForm({ children }: { children: ReactNode }) {
  return <KeyboardViewport>{children}</KeyboardViewport>
}

export function KeyboardDialog({ title, children, actions }: {
  title: string
  children: ReactNode
  actions: ReactNode
}) {
  return (
    <SafeAreaView style={styles.backdrop} accessibilityViewIsModal>
      <KeyboardViewport>
        <View style={styles.dialogArea}>
          <View style={styles.card}>
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll} contentContainerStyle={styles.content}>
              <Text accessibilityRole="header" style={styles.title}>{title}</Text>
              {children}
            </ScrollView>
            <View style={styles.actions}>{actions}</View>
          </View>
        </View>
      </KeyboardViewport>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: '#30252266' },
  dialogArea: { flex: 1, justifyContent: 'center', padding: theme.space.large },
  card: {
    alignSelf: 'center', width: '100%', maxWidth: 420, flexShrink: 1,
    backgroundColor: theme.color.surface, borderColor: theme.color.border, borderWidth: 1,
    borderRadius: theme.radius.dialog, overflow: 'hidden',
  },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: theme.space.medium, padding: theme.space.large },
  title: { color: theme.color.primary, fontSize: 28, fontFamily: theme.displayFont },
  actions: { borderTopWidth: 1, borderColor: theme.color.border, padding: theme.space.large, paddingTop: theme.space.medium },
})
