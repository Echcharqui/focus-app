import { Image, StyleSheet, Text, View } from 'react-native'
import { screenStyles } from '@/components/screenStyles'
import { plantArt } from '@/features/focus/plantArt'
import { formatTime } from '@/features/focus/model/sessions'

import type { Session } from '@/features/focus/model/sessions'

export function HistoryScreen({ history }: { history: readonly Session[] }) {
  return (
    <>
      <Text accessibilityRole="header" style={screenStyles.heading}>Session history</Text>
      {history.length === 0 && <Text style={screenStyles.muted}>Your sessions will appear here.</Text>}
      {history.map((session, index) => (
        <View key={`${session.startedAt}-${index}`} style={styles.historyItem}>
          <Image source={plantArt[session.outcome]} style={styles.historyPlant} resizeMode="contain" accessible={false} />
          <View style={styles.historyText}>
            <Text style={screenStyles.label}>
              {session.outcome === 'completed' ? 'Completed' : 'Given up'}
            </Text>
            <Text style={screenStyles.muted}>{formatTime(session.endedAt - session.startedAt)} focused</Text>
            <Text style={screenStyles.muted}>{new Date(session.startedAt).toLocaleString()}</Text>
          </View>
        </View>
      ))}
    </>
  )
}

const styles = StyleSheet.create({
  historyItem: {
    flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12, borderRadius: 14,
    backgroundColor: '#151F19',
  },
  historyPlant: { width: 64, height: 64 },
  historyText: { flex: 1, gap: 4 },
})
