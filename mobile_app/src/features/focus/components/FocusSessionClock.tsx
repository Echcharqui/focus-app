import { Image, StyleSheet, Text, View } from 'react-native'
import { screenStyles } from '@/components/screenStyles'
import { formatTime } from '../model/sessions'
import type { ActiveSession } from '../model/sessions'
import { plantArt } from '../plantArt'

type FocusSessionClockProps = {
  active: ActiveSession | null
  stopwatch: boolean
  minutes: number | undefined
  now: number
}

export function FocusSessionClock({ active, stopwatch, minutes, now }: FocusSessionClockProps) {
  const elapsed = active ? Math.max(0, Math.min(now, active.deadline) - active.startedAt) : 0
  const clock = stopwatch
    ? formatTime(Math.floor(elapsed / 1000) * 1000)
    : active
      ? formatTime(active.deadline - now)
      : minutes === undefined ? '—:—' : formatTime(minutes * 60_000)
  const progress = active
    ? Math.min(1, Math.max(0, (now - active.startedAt) / (active.deadline - active.startedAt)))
    : 0

  return (
    <View style={styles.clock}>
      {active && (
        <Image source={plantArt.growing} style={styles.plant} resizeMode="contain" accessible={false} />
      )}
      <Text style={[styles.countdown, active && screenStyles.accent]}>{clock}</Text>
      {active && !stopwatch && (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  clock: {
    alignItems: 'center', borderRadius: 24, paddingVertical: 24, paddingHorizontal: 24,
    backgroundColor: '#151F19', borderWidth: 1, borderColor: '#2D4233', gap: 14,
  },
  plant: { width: '68%', maxWidth: 170, height: 170 },
  countdown: { color: '#F4F8F4', fontSize: 58, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { width: '100%', height: 8, borderRadius: 4, backgroundColor: '#304436', overflow: 'hidden' },
  fill: { height: 8, backgroundColor: '#91EDA7' },
})
