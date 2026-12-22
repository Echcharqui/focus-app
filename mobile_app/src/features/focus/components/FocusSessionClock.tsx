import { Image, StyleSheet, Text, View } from 'react-native'
import { focusTheme as theme } from '@/components/focusTheme'
import { formatTime, stopwatchMinimumMs } from '../model/sessions'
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
  const total = active ? active.deadline - active.startedAt : 0
  const clock = stopwatch
    ? formatTime(Math.floor(elapsed / 1000) * 1000)
    : active
      ? formatTime(active.deadline - now)
      : minutes === undefined ? '—:—' : formatTime(minutes * 60_000)
  const goal = stopwatch ? stopwatchMinimumMs : total
  const progress = goal > 0 ? Math.min(1, elapsed / goal) : 0
  const percent = Math.round(progress * 100)
  const earnedPlant = stopwatch && elapsed >= stopwatchMinimumMs
  const clockLabel = stopwatch
    ? active ? 'Time focused' : 'Elapsed time'
    : active ? 'Time remaining' : 'Your next session'

  return (
    <>
      {active && (
        <View style={styles.status}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>{stopwatch ? 'Stopwatch running' : 'Session in progress'}</Text>
        </View>
      )}
      <View style={styles.clock}>
        <Text style={styles.caption}>{clockLabel}</Text>
        <Text style={styles.countdown}>{clock}</Text>
        <View style={styles.art} accessible={false}>
          <View style={styles.light} />
          <View style={styles.ground} />
          <Image source={earnedPlant ? plantArt.completed : plantArt.growing} style={styles.plant} resizeMode="contain" accessible={false} />
        </View>
        <Text style={styles.hint}>
          {active
            ? earnedPlant ? 'Your plant has grown.' : 'Your plant is growing.'
            : stopwatch ? 'Focus for 10 min to grow a plant.' : 'Finish this session to grow your garden.'}
        </Text>
      </View>
      {active && (earnedPlant ? (
        <View style={styles.goal}>
          <Text style={styles.goalMark} accessible={false}>✓</Text>
          <View style={styles.goalCopy}>
            <Text style={styles.goalTitle} accessibilityLiveRegion="polite">Plant goal reached</Text>
            <Text style={styles.progressText}>Keep going or stop to save your plant.</Text>
          </View>
        </View>
      ) : (
        <View style={styles.progress}>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={stopwatch ? 'Progress toward earning a plant' : 'Session progress'}
            accessibilityValue={{ min: 0, max: 100, now: percent }}
            style={styles.track}
          >
            <View style={[styles.fill, { width: `${percent}%` }]} />
          </View>
          <View style={styles.progressLabels}>
            <Text style={styles.progressText}>
              {stopwatch ? `${formatTime(goal - elapsed)} to earn a plant` : `${formatTime(elapsed)} elapsed`}
            </Text>
            <Text style={styles.progressText}>{Math.round(goal / 60_000)} min {stopwatch ? 'goal' : 'total'}</Text>
          </View>
        </View>
      ))}
    </>
  )
}

const styles = StyleSheet.create({
  status: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: theme.radius.control, backgroundColor: theme.color.selected,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.color.primary },
  statusText: { color: theme.color.primary, fontSize: 13, fontWeight: '700', flexShrink: 1 },
  clock: {
    borderRadius: theme.radius.dialog, paddingHorizontal: theme.space.page, paddingVertical: 18,
    backgroundColor: theme.color.apricot,
  },
  caption: { color: theme.color.primary, fontSize: 15, fontWeight: '700', includeFontPadding: false },
  countdown: {
    color: theme.color.primary, fontSize: 58, fontFamily: theme.displayFont, fontVariant: ['tabular-nums'],
    includeFontPadding: false,
  },
  art: { alignSelf: 'flex-end', width: '78%', maxWidth: 218, height: 135, position: 'relative', alignItems: 'center', justifyContent: 'flex-end' },
  light: { position: 'absolute', top: 0, right: 8, width: 128, height: 128, borderRadius: 64, backgroundColor: theme.color.light },
  ground: { position: 'absolute', bottom: -32, width: '93%', height: 84, borderRadius: 100, transform: [{ scaleY: 0.2 }], backgroundColor: theme.color.ground },
  plant: { width: '85%', height: 148 },
  hint: { color: theme.color.primary, fontSize: 14, textAlign: 'center', marginTop: theme.space.small, includeFontPadding: false },
  progress: { gap: 4 },
  track: { height: 6, borderRadius: 3, backgroundColor: theme.color.border, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.color.primary },
  progressLabels: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: theme.space.small },
  progressText: { color: theme.color.muted, fontSize: 13 },
  goal: {
    flexDirection: 'row', alignItems: 'center', gap: theme.space.small, padding: theme.space.medium,
    borderRadius: theme.radius.control, backgroundColor: theme.color.successSurface,
  },
  goalMark: {
    width: 26, height: 26, borderRadius: 13, textAlign: 'center', textAlignVertical: 'center',
    color: theme.color.surface, backgroundColor: theme.color.success, fontWeight: '700', includeFontPadding: false,
  },
  goalCopy: { flex: 1, gap: 3 },
  goalTitle: { color: theme.color.text, fontWeight: '700', fontSize: 15 },
})
