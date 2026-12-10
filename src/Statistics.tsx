import { StyleSheet, Text, View } from 'react-native'
import { getTagDistribution } from './focusStatistics'
import type { Session } from './sessions'

const colors = ['#91EDA7', '#F1D994', '#81BDF3', '#D6B3F3', '#F5A996', '#80D5CB']

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60) return `${seconds} sec`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  return minutes % 60 ? `${hours} hr ${minutes % 60} min` : `${hours} hr`
}

function formatShare(share: number): string {
  if (share < 0.01) return '<1%'
  if (share > 0.99 && share < 1) return '>99%'
  return `${Math.round(share * 100)}%`
}

export function Statistics({ history }: { history: readonly Session[] }) {
  const { totalMs, groups } = getTagDistribution(history)
  const items = groups.map((group, index) => ({
    ...group,
    color: group.tag === undefined ? '#84948A' : colors[index % colors.length],
    key: group.tag === undefined ? 'untagged' : `tag:${group.tag}`,
  }))

  return (
    <View style={styles.page}>
      <Text accessibilityRole="header" style={styles.heading}>Statistics</Text>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>Tag distribution</Text>
        {items.length === 0 ? (
          <Text style={styles.muted}>Complete a focus session to see how you spent your time.</Text>
        ) : (
          <>
            <Text style={styles.muted}>{formatDuration(totalMs)} of completed focus</Text>
            <View style={styles.bar} accessible={false}>
              {items.map(({ key, color, share }) => (
                <View key={key} style={{ flex: share, backgroundColor: color }} />
              ))}
            </View>
            {items.map(({ key, tag, durationMs, share, color }) => (
              <View key={key} style={styles.row}>
                <View style={[styles.dot, { backgroundColor: color }]} />
                <View style={styles.tag}>
                  <Text style={styles.label}>{tag ?? 'No tag'}</Text>
                  <Text style={styles.muted}>{formatDuration(durationMs)}</Text>
                </View>
                <Text style={styles.percent}>{formatShare(share)}</Text>
              </View>
            ))}
          </>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { gap: 16 },
  heading: { color: '#F4F8F4', fontSize: 26, fontWeight: '700' },
  card: {
    gap: 12, padding: 18, borderRadius: 18, backgroundColor: '#151F19',
    borderWidth: 1, borderColor: '#2D4233',
  },
  title: { color: '#F4F8F4', fontSize: 20, fontWeight: '700' },
  muted: { color: '#BBC9BF', fontSize: 15 },
  bar: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', marginVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  tag: { flex: 1, gap: 3 },
  label: { color: '#F4F8F4', fontSize: 16, fontWeight: '600' },
  percent: { color: '#F4F8F4', fontSize: 16, fontVariant: ['tabular-nums'] },
})
