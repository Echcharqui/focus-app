import { Image, StyleSheet, Text, View } from 'react-native'
import { Action } from '@/components/Action'
import { screenStyles } from '@/components/screenStyles'
import { formatTime } from '../model/sessions'
import type { Session } from '../model/sessions'
import { plantArt } from '../plantArt'

type FocusSessionResultProps = {
  session: Session
  busy: boolean
  onEditTag: () => void
  onEditNote: () => void
  onNewSession: () => void
  onViewHistory: () => void
}

export function FocusSessionResult({
  session, busy, onEditTag, onEditNote, onNewSession, onViewHistory,
}: FocusSessionResultProps) {
  const completed = session.outcome === 'completed'

  return (
    <>
      <View style={styles.card}>
        <Image source={plantArt[session.outcome]} style={styles.plant} resizeMode="contain" accessible={false} />
        <Text accessibilityRole="header" style={screenStyles.heading}>
          {completed ? 'Session complete' : 'Session ended early'}
        </Text>
        <Text style={screenStyles.muted}>
          {formatTime(session.endedAt - session.startedAt)} focused
        </Text>
      </View>
      <Action title={session.tag ? `Tag: ${session.tag}` : 'Choose tag'} onPress={onEditTag} disabled={busy} secondary />
      {completed && (
        <>
          {session.note && <Text numberOfLines={3} style={screenStyles.muted}>{session.note}</Text>}
          <Action title={session.note ? 'Edit note' : 'Add note'} onPress={onEditNote} disabled={busy} secondary />
        </>
      )}
      <Action title="New session" onPress={onNewSession} />
      <Action title="View history" onPress={onViewHistory} secondary />
    </>
  )
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center', padding: 24, gap: 8, borderRadius: 24, backgroundColor: '#151F19',
    borderWidth: 1, borderColor: '#2D4233',
  },
  plant: { width: '85%', maxWidth: 235, height: 235 },
})
