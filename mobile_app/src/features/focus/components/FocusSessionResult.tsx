import { Image, StyleSheet, Text, View } from 'react-native'
import { Action, FocusActionRow } from '@/components/Action'
import { focusTheme as theme } from '@/components/focusTheme'
import { formatTime } from '../model/sessions'
import type { Session } from '../model/sessions'
import { plantArt } from '../plantArt'
import { FocusOption } from './FocusOption'

type FocusSessionResultProps = {
  session: Session
  busy: boolean
  onEditTag: () => void
  onEditNote: () => void
  onNewSession: () => void
  onViewHistory: () => void
  onViewGarden: () => void
}

export function FocusSessionResult({
  session, busy, onEditTag, onEditNote, onNewSession, onViewHistory, onViewGarden,
}: FocusSessionResultProps) {
  const completed = session.outcome === 'completed'
  const elapsed = session.endedAt - session.startedAt
  const stopwatch = session.mode === 'stopwatch'
  const reachedLimit = stopwatch && completed && session.endedAt >= session.deadline
  const duration = stopwatch
    ? formatStopwatchDuration(elapsed)
    : elapsed > 0 && elapsed % 60_000 === 0 ? `${elapsed / 60_000} min` : formatTime(elapsed)

  return (
    <>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>
          {completed ? 'Session complete' : 'Session ended early'}
        </Text>
        <Text style={styles.detail}>{duration} focused</Text>
        {reachedLimit && <Text style={styles.limit}>Limit reached</Text>}
        <View style={styles.art} accessible={false}>
          <View style={styles.light} />
          <Image source={plantArt[session.outcome]} style={styles.plant} resizeMode="contain" accessible={false} />
        </View>
        <Text style={styles.caption}>
          {completed ? 'Plant added to your garden.' : 'Your focus time is saved in History.'}
        </Text>
      </View>
      <View style={styles.options}>
        <FocusOption label="Tag" value={session.tag ?? 'Choose'} onPress={onEditTag} disabled={busy} />
        {completed && (
          <>
            <View style={styles.separator} />
            <FocusOption label="Session note" value={session.note ? 'Edit note' : 'Add note'} detail={session.note} onPress={onEditNote} disabled={busy} />
          </>
        )}
      </View>
      {completed && <Action title="View garden" onPress={onViewGarden} appearance="focus" />}
      <FocusActionRow actions={[
        { title: 'View history', onPress: onViewHistory, secondary: true },
        { title: 'New session', onPress: onNewSession, secondary: completed },
      ]} />
    </>
  )
}

function formatStopwatchDuration(elapsed: number) {
  const seconds = Math.max(0, Math.floor(elapsed / 1000))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  const remaining = seconds % 60

  return [
    hours > 0 && `${hours} ${hours === 1 ? 'hour' : 'hours'}`,
    minutes > 0 && `${minutes} min`,
    remaining > 0 && `${remaining} sec`,
  ].filter(Boolean).join(' ') || '0 sec'
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center', padding: theme.space.page, gap: theme.space.small,
    borderRadius: theme.radius.dialog, backgroundColor: theme.color.apricot,
  },
  title: { color: theme.color.primary, fontSize: 32, fontFamily: theme.displayFont, textAlign: 'center' },
  detail: { color: theme.color.muted, fontSize: 16, textAlign: 'center' },
  limit: {
    color: theme.color.primary, backgroundColor: theme.color.surface, paddingVertical: 4,
    paddingHorizontal: theme.space.small, borderRadius: theme.radius.control, fontSize: 13, fontWeight: '700',
  },
  caption: { color: theme.color.primary, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  art: { width: '90%', maxWidth: 240, height: 182, alignItems: 'center', justifyContent: 'center' },
  light: { position: 'absolute', width: 158, height: 158, borderRadius: 79, backgroundColor: theme.color.light },
  plant: { width: '82%', height: '100%' },
  options: { borderWidth: 1, borderColor: theme.color.border, borderRadius: theme.radius.card, overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, marginHorizontal: theme.space.large, backgroundColor: theme.color.border },
})
