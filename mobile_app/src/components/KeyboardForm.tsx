import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TurboModuleRegistry, View,
} from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'

// Older development builds can still load the JavaScript bundle during the native rebuild.
const controller = Platform.OS !== 'web' && TurboModuleRegistry.get('KeyboardController')
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- Load only on builds that include the native module.
  ? require('react-native-keyboard-controller') as typeof import('react-native-keyboard-controller')
  : undefined

export function AppKeyboardProvider({ children }: { children: ReactNode }) {
  const Provider = controller?.KeyboardProvider
  return Provider ? <Provider>{children}</Provider> : <>{children}</>
}

export function KeyboardListForm({ children }: { children: ReactNode }) {
  const AvoidingView = controller?.KeyboardAvoidingView
  return AvoidingView ? (
    <AvoidingView automaticOffset style={styles.fill} behavior="padding">{children}</AvoidingView>
  ) : (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.select({ ios: 'padding', android: 'height' })}>
      {children}
    </KeyboardAvoidingView>
  )
}

export function KeyboardForm({ children, footer, style, contentStyle, footerStyle }: {
  children: ReactNode
  footer?: ReactNode
  style?: StyleProp<ViewStyle>
  contentStyle?: StyleProp<ViewStyle>
  footerStyle?: StyleProp<ViewStyle>
}) {
  const [footerHeight, setFooterHeight] = useState(0)

  if (!controller) {
    return (
      <KeyboardAvoidingView
        style={[styles.fill, style]}
        behavior={Platform.select({ ios: 'padding', android: 'height' })}
      >
        <ScrollView style={styles.fill} contentContainerStyle={contentStyle} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        {footer && <View style={footerStyle}>{footer}</View>}
      </KeyboardAvoidingView>
    )
  }

  const { KeyboardAwareScrollView, KeyboardStickyView } = controller
  return (
    <View style={[styles.fill, style]}>
      <KeyboardAwareScrollView
        style={styles.fill}
        contentContainerStyle={contentStyle}
        keyboardShouldPersistTaps="handled"
        bottomOffset={footerHeight + 12}
        extraKeyboardSpace={footerHeight}
        disableScrollOnKeyboardHide
      >
        {children}
        {footerHeight > 0 && <View style={{ height: footerHeight }} />}
      </KeyboardAwareScrollView>
      {footer && (
        <KeyboardStickyView
          style={[styles.footer, footerStyle]}
          onLayout={({ nativeEvent }) => setFooterHeight(nativeEvent.layout.height)}
        >
          {footer}
        </KeyboardStickyView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  footer: { position: 'absolute', right: 0, bottom: 0, left: 0 },
})
