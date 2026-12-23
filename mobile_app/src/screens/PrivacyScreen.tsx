import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { focusTheme as theme } from '@/components/focusTheme'

const sections = [
  {
    title: 'Your sessions',
    body: 'Sprout Focus stores your session times, tags, notes, and settings in its private storage on this device. You can use the app without an account. The app does not send these records to us or share them with third parties.',
  },
  {
    title: 'Deep Focus',
    body: 'When you open the Deep Focus app picker, Sprout Focus reads the names and icons of launchable apps. It saves only the apps you choose to block. During a Deep Focus session, Usage Access identifies the active app so Sprout Focus can show a return prompt over a blocked app. App activity is processed in memory and is not stored or sent off the device.',
  },
  {
    title: 'Notifications and permissions',
    body: 'Android schedules timer reminders locally and shows a notification during Deep Focus if you allow notifications. You can revoke Usage Access, Display over other apps, and notification permission in Android Settings.',
  },
  {
    title: 'Keeping and deleting data',
    body: 'Your sessions and settings stay in the app until you clear its storage in Android Settings or uninstall it. Android cloud backup is disabled for Sprout Focus.',
  },
  {
    title: 'Privacy questions',
    body: 'Use the developer contact on the Sprout Focus listing in Google Play for privacy questions.',
  },
]

export function PrivacyScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      {sections.map(({ title, body }) => (
        <View key={title} style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
        </View>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: { gap: theme.space.page, padding: theme.space.page },
  section: { gap: theme.space.small },
  heading: { color: theme.color.primary, fontSize: 18, fontWeight: '700' },
  body: { color: theme.color.text, fontSize: 16, lineHeight: 24 },
})
